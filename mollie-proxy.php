<?php
/**
 * mollie-proxy.php — Pont serveur South Boat <-> API Mollie v2
 *
 * La clé API vit dans mollie-config.php (idéalement HORS public_html).
 * Voir mollie-config.example.php. Le travail commun est dans sb-lib.php.
 *
 * Endpoints :
 *   GET  ?action=ping            -> { ok: true }
 *
 *   POST ?action=create
 *        body JSON : { method, boatId, boatName, returnUrl, reference, booking, mail, previous }
 *          method  : "creditcard" | "applepay"
 *          booking : { event, start, name, email, phone, metadata } (réservation Cal)
 *          mail    : { subject, message } (e-mail interne envoyé une fois payé)
 *          previous : numéro du paiement déjà ouvert par ce navigateur, s'il y en a un
 *        Vérifie que le créneau est libre et que personne d'autre ne le paie, fixe le montant côté serveur
 *        (SB_ACOMPTES), range la réservation, puis crée le paiement.
 *        -> { ok, paymentId, checkoutUrl, status }
 *
 *   GET  ?action=status&id=tr_x  -> { ok, paymentId, status, paid, reservation, mailSent }
 *   POST ?action=webhook         (appelé par Mollie, corps « id=tr_x »)
 *        Les deux passent par sb_finaliser() : dès que le paiement est payé, le
 *        créneau est réservé et South Boat prévenu, même si le client a fermé
 *        la page. Si Cal ou Mollie ne répond pas, ou si l'e-mail à South Boat
 *        n'est pas parti, le webhook renvoie une erreur et Mollie rappelle.
 */

header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");
header("Cache-Control: no-store");

require __DIR__ . "/sb-lib.php";
$config = sb_chemin_config("mollie-config.php");
if ($config) require $config;
if (!defined("MOLLIE_API_KEY")) {
    sb_json(500, ["error" => "Configuration manquante : créez mollie-config.php (voir mollie-config.example.php)"]);
}

$action = isset($_GET["action"]) ? $_GET["action"] : "";
$method = $_SERVER["REQUEST_METHOD"];

if ($action === "ping") sb_json(200, ["ok" => true]);

// ---------- /create ----------
if ($action === "create" && $method === "POST") {
    $in = json_decode(file_get_contents("php://input"), true);
    if (!is_array($in)) sb_json(400, ["error" => "JSON invalide"]);
    $txt = function ($tab, $cle) { return isset($tab[$cle]) && is_scalar($tab[$cle]) ? trim((string) $tab[$cle]) : ""; };

    $payMethod = $txt($in, "method");
    if (!in_array($payMethod, ["creditcard", "applepay"], true)) {
        sb_json(400, ["error" => "Moyen de paiement non autorisé"]);
    }
    $boatId = (int) $txt($in, "boatId");
    if (!isset(SB_ACOMPTES[$boatId])) sb_json(400, ["error" => "Bateau inconnu"]);

    // Retour uniquement vers ce site.
    $host      = isset($_SERVER["HTTP_HOST"]) ? $_SERVER["HTTP_HOST"] : "";
    $returnUrl = $txt($in, "returnUrl");
    $u         = parse_url($returnUrl);
    $uHost     = ($u && isset($u["host"])) ? $u["host"] . (isset($u["port"]) ? ":" . $u["port"] : "") : "";
    if ($uHost === "" || strcasecmp($uHost, $host) !== 0 || !in_array($u["scheme"], ["http", "https"], true)) {
        sb_json(400, ["error" => "returnUrl invalide"]);
    }

    $b     = isset($in["booking"]) && is_array($in["booking"]) ? $in["booking"] : [];
    $mail  = isset($in["mail"]) && is_array($in["mail"]) ? $in["mail"] : [];
    $resa  = [
        "event" => $txt($b, "event"), "start" => $txt($b, "start"), "name" => $txt($b, "name"),
        "email" => $txt($b, "email"), "phone" => $txt($b, "phone"),
        "metadata" => isset($b["metadata"]) && is_array($b["metadata"]) ? $b["metadata"] : [],
    ];
    $sujet   = mb_substr($txt($mail, "subject"), 0, 200);
    $message = mb_substr($txt($mail, "message"), 0, 10000);
    if ($resa["name"] === "" || !filter_var($resa["email"], FILTER_VALIDATE_EMAIL) || strtotime($resa["start"]) === false || $sujet === "" || $message === "") {
        sb_json(400, ["error" => "Réservation incomplète : revenez à la première étape et choisissez de nouveau votre date."]);
    }

    // Pas de paiement sans créneau libre ni endroit où ranger la réservation.
    $ids = sb_config_cal();
    if ($ids === null || !isset($ids[$resa["event"]])) sb_json(500, ["error" => "Réservation indisponible pour le moment."]);
    $dossier = sb_dossier();
    if (!$dossier || !($verrou = sb_verrou($dossier))) {
        error_log("South Boat : dossier sb-reservations impossible à écrire");
        sb_json(500, ["error" => "Réservation indisponible pour le moment."]);
    }
    // D'abord les paiements en cours, ensuite Cal : dans l'autre ordre, une
    // réservation faite entre les deux passerait inaperçue.
    $sien = null;
    $tenu = sb_creneau_tenu($dossier, $resa["event"], $resa["start"], $txt($in, "previous"), $sien);
    if ($tenu === null) sb_json(503, ["error" => "Le paiement ne répond pas. Réessayez dans quelques minutes, rien n'a été débité."]);
    if ($tenu)          sb_json(409, ["error" => SB_MSG_TENU]);
    $libre = sb_creneau_libre($ids[$resa["event"]], $resa["start"]);
    if ($libre === null)  sb_json(503, ["error" => "Le calendrier ne répond pas. Réessayez dans quelques minutes, rien n'a été débité."]);
    if ($libre === false) sb_json(409, ["error" => "Ce créneau vient d'être réservé. Choisissez une autre date, rien n'a été débité."]);

    // Le client a déjà ouvert ce paiement (retour arrière) : on lui rend le même, avec
    // ses dernières informations, pour qu'il ne puisse pas payer deux fois.
    if ($sien) {
        list($f, $r, $p) = $sien;
        if ($r["method"] === $payMethod && $r["booking"]["event"] === $resa["event"] && strtotime($r["booking"]["start"]) === strtotime($resa["start"]) && !empty($p["_links"]["checkout"]["href"])) {
            $fh = @fopen($f, "r+");
            $r  = $fh && flock($fh, LOCK_EX) ? sb_lire($fh) : null;
            if (!$r || $r["etat"] !== "pending") sb_json(409, ["error" => SB_MSG_TENU]);
            sb_ecrire($fh, ["booking" => $resa, "mail" => ["subject" => $sujet, "message" => $message]] + $r);
            sb_json(200, ["ok" => true, "paymentId" => $p["id"], "checkoutUrl" => $p["_links"]["checkout"]["href"], "status" => $p["status"]]);
        }
    }

    $tmp     = $dossier . "/" . bin2hex(random_bytes(12)) . ".json";
    $fiche   = json_encode(["etat" => "pending", "method" => $payMethod, "booking" => $resa, "mail" => ["subject" => $sujet, "message" => $message]],
        JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if (file_put_contents($tmp, $fiche) === false) {
        error_log("South Boat : dossier sb-reservations impossible à écrire");
        sb_json(500, ["error" => "Réservation indisponible pour le moment."]);
    }
    @chmod($tmp, 0600);

    $boatName    = $txt($in, "boatName");
    $reference   = $txt($in, "reference");
    $description = "South Boat - acompte" . ($boatName !== "" ? " " . $boatName : "") . ($reference !== "" ? " (" . $reference . ")" : "");
    $corps = [
        "amount"      => ["currency" => "EUR", "value" => number_format(SB_ACOMPTES[$boatId], 2, ".", "")],
        "description" => mb_substr($description, 0, 100),
        "redirectUrl" => $returnUrl,
        "method"      => $payMethod,
        "metadata"    => ["boat" => mb_substr($boatName, 0, 80), "reference" => mb_substr($reference, 0, 80)],
    ];
    // Mollie refuse un webhook en localhost. Toujours en https ailleurs : une
    // redirection http -> https ferait perdre l'appel.
    if (!preg_match('/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i', $host)) {
        $corps["webhookUrl"] = "https://" . $host . rtrim(str_replace("\\", "/", dirname($_SERVER["SCRIPT_NAME"])), "/") . "/mollie-proxy.php?action=webhook";
    }

    list($code, $data) = mollie_request("POST", "/payments", $corps);
    $id       = isset($data["id"]) ? $data["id"] : "";
    $checkout = isset($data["_links"]["checkout"]["href"]) ? $data["_links"]["checkout"]["href"] : "";
    if ($code < 200 || $code >= 300 || $checkout === "" || !preg_match('/^tr_[A-Za-z0-9]+$/', $id)
        || !rename($tmp, $dossier . "/" . $id . ".json")) {
        @unlink($tmp);
        error_log("South Boat : création du paiement Mollie refusée (" . $code . ") " . (isset($data["detail"]) ? $data["detail"] : ""));
        sb_json(502, ["error" => "Le paiement n'a pas pu démarrer. Réessayez ou choisissez un autre moyen de paiement."]);
    }
    sb_json(200, ["ok" => true, "paymentId" => $id, "checkoutUrl" => $checkout, "status" => isset($data["status"]) ? $data["status"] : ""]);
}

// ---------- /status (retour du client) et /webhook (Mollie) ----------
if (($action === "status" && $method === "GET") || ($action === "webhook" && $method === "POST")) {
    $webhook = $action === "webhook";
    $id = $webhook ? (isset($_POST["id"]) ? $_POST["id"] : "") : (isset($_GET["id"]) ? $_GET["id"] : "");
    if (!is_string($id) || !preg_match('/^tr_[A-Za-z0-9]+$/', $id)) {
        sb_json($webhook ? 200 : 400, ["error" => "Identifiant de paiement invalide"]);
    }
    $bilan = sb_finaliser($id);
    if (isset($bilan["erreur"])) {
        sb_json($webhook && $bilan["erreur"] === 404 ? 200 : $bilan["erreur"], ["error" => "Paiement introuvable ou Mollie injoignable"]);
    }
    // Code d'erreur pour le webhook = Mollie rappellera automatiquement.
    if ($webhook) sb_json($bilan["fini"] ? 200 : 503, ["ok" => $bilan["fini"]]);
    sb_json(200, ["ok" => true, "paymentId" => $id] + $bilan);
}

sb_json(404, ["error" => "Action inconnue"]);
