<?php
/**
 * sb-lib.php — Fonctions communes à cal-proxy.php et mollie-proxy.php.
 *
 * Contient : le chargement des configs, les appels Cal.eu et Mollie, le
 * rangement des réservations en attente de paiement, et surtout
 * sb_finaliser() : « ce paiement est-il payé ? si oui, réserver et prévenir ».
 * Ce fichier n'affiche rien et n'est pas servi en HTTP (voir .htaccess).
 */

// Acompte par bateau (id de app.jsx → euros). Le serveur ne croit jamais le
// montant envoyé par le navigateur. À tenir à jour avec « deposit » dans app.jsx.
const SB_ACOMPTES = [
    1 => 90.00, // Mochi
];
const SB_MAIL = "contact@south-boat.com";

// ---------- Configs (hors public_html en priorité) ----------
function sb_chemin_config($nom) {
    foreach ([__DIR__ . "/../", __DIR__ . "/../../", __DIR__ . "/"] as $dossier) {
        if (is_file($dossier . $nom)) return $dossier . $nom;
    }
    return null;
}

function sb_json($code, $donnees) {
    http_response_code($code);
    echo json_encode($donnees);
    exit;
}

// Renvoie les IDs d'événements Cal, ou null si la config est absente ou invalide.
function sb_config_cal() {
    static $ids = null;
    if ($ids !== null) return $ids;
    $chemin = sb_chemin_config("cal-config.php");
    if (!$chemin) return null;
    $EVENT_TYPE_IDS = null;
    require $chemin;
    if (!defined("CAL_API_KEY") || !is_array($EVENT_TYPE_IDS)) return null;
    return $ids = $EVENT_TYPE_IDS;
}

// ---------- Appels HTTP ----------
function sb_http($methode, $url, $entetes, $corps, $delai) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST  => $methode,
        CURLOPT_HTTPHEADER     => array_merge(["Content-Type: application/json"], $entetes),
        CURLOPT_TIMEOUT        => $delai,
    ]);
    if ($corps !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($corps));
    $rep  = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($rep === false) return [502, json_encode(["error" => "Service injoignable : " . curl_error($ch)])];
    return [$code ?: 502, $rep];
}

function cal_request($methode, $chemin, $corps = null, $version = "2024-09-04") {
    $base = defined("CAL_API_BASE") ? CAL_API_BASE : "https://api.cal.eu/v2";
    return sb_http($methode, $base . $chemin,
        ["Authorization: Bearer " . CAL_API_KEY, "cal-api-version: " . $version], $corps, 15);
}

function mollie_request($methode, $chemin, $corps = null) {
    $base = defined("MOLLIE_API_BASE") ? MOLLIE_API_BASE : "https://api.mollie.com/v2";
    list($code, $rep) = sb_http($methode, $base . $chemin, ["Authorization: Bearer " . MOLLIE_API_KEY], $corps, 20);
    $json = json_decode($rep, true);
    return [$code, is_array($json) ? $json : []];
}

// ---------- Cal : téléphone, disponibilité, réservation ----------
// Cal exige le format international (+33...) : un « 06... » brut serait rejeté.
function normalize_phone($brut) {
    $p = preg_replace('/[\s.\-()]/', '', (string) $brut);
    if ($p === "") return "";
    if (strpos($p, "00") === 0) $p = "+" . substr($p, 2);
    if ($p[0] === "+") return "+" . preg_replace('/\D/', "", substr($p, 1));
    if (preg_match('/^0\d{9}$/', $p)) return "+33" . substr($p, 1);
    return $p;
}

// true = libre, false = pris, null = Cal ne répond pas.
function sb_creneau_libre($eventId, $debut) {
    $t = strtotime($debut);
    $q = http_build_query([
        "eventTypeId" => $eventId,
        "start"       => gmdate("Y-m-d\TH:i:s\Z", $t - 12 * 3600),
        "end"         => gmdate("Y-m-d\TH:i:s\Z", $t + 12 * 3600),
        "timeZone"    => "Europe/Paris",
    ]);
    list($code, $rep) = cal_request("GET", "/slots?" . $q);
    $json = json_decode($rep, true);
    if ($code !== 200 || !isset($json["data"]) || !is_array($json["data"])) return null;
    foreach ($json["data"] as $jour) {
        foreach ((array) $jour as $c) {
            $debutCal = isset($c["start"]) ? $c["start"] : (isset($c["time"]) ? $c["time"] : "");
            if ($debutCal !== "" && strtotime($debutCal) === $t) return true;
        }
    }
    return false;
}

// $r : { event, start, name, email, phone, metadata }. Renvoie [code HTTP, JSON brut].
function sb_reserver_cal($eventId, $r) {
    // Cal exige des métadonnées dont TOUTES les valeurs sont des chaînes.
    $meta = [];
    foreach ((isset($r["metadata"]) && is_array($r["metadata"])) ? $r["metadata"] : [] as $k => $v) {
        $meta[$k] = is_bool($v) ? ($v ? "true" : "false") : (is_scalar($v) ? (string) $v : json_encode($v));
    }
    return cal_request("POST", "/bookings", [
        "eventTypeId" => $eventId,
        "start"       => $r["start"],
        "attendee"    => [
            "name"        => $r["name"],
            "email"       => $r["email"],
            "timeZone"    => "Europe/Paris",
            "language"    => "fr",
            "phoneNumber" => normalize_phone(isset($r["phone"]) ? $r["phone"] : ""),
        ],
        "metadata"    => $meta ?: new stdClass(),
    ], "2024-08-13");
}

// ---------- Réservations en attente de paiement ----------
// Un fichier par paiement, hors de public_html si possible. Il contient des
// données personnelles : elles sont effacées dès que la réservation est faite
// ou que le paiement est abandonné.
function sb_dossier() {
    foreach ([dirname(__DIR__) . "/sb-reservations", __DIR__ . "/sb-reservations"] as $d) {
        if (!is_dir($d)) @mkdir($d, 0700);
        if (is_dir($d) && is_writable($d)) {
            if (!is_file($d . "/.htaccess")) @file_put_contents($d . "/.htaccess", "Require all denied\n");
            return $d;
        }
    }
    return null;
}

function sb_purger($dossier) {
    foreach (glob($dossier . "/*.json") ?: [] as $f) {
        if (filemtime($f) < time() - 30 * 86400) @unlink($f);
    }
}

function sb_ecrire($fh, $donnees) {
    $json = json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    rewind($fh);
    ftruncate($fh, 0);
    fwrite($fh, $json);
    fflush($fh);
}

// ---------- E-mail à South Boat ----------
function sb_mail($sujet, $message, $repondreA) {
    $entetes = ["From: South Boat <" . SB_MAIL . ">", "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64"];
    if (filter_var($repondreA, FILTER_VALIDATE_EMAIL)) $entetes[] = "Reply-To: " . $repondreA;
    $sujet = preg_replace('/[\r\n]+/', " ", $sujet);
    return @mail(SB_MAIL, "=?UTF-8?B?" . base64_encode($sujet) . "?=", chunk_split(base64_encode($message)), implode("\r\n", $entetes));
}

/**
 * Finalise un paiement : appelé par Mollie (webhook) ET par le navigateur au
 * retour. Le verrou garantit une seule réservation et un seul e-mail, même si
 * les deux arrivent en même temps ou si le client a fermé son onglet.
 *
 * Renvoie { status, paid, reservation, mailSent } ; reservation vaut :
 *   "faite"    créneau réservé dans Cal
 *   "echec"    payé, mais créneau refusé par Cal : à traiter à la main
 *   "attente"  payé, Cal ne répond pas : Mollie rappellera, on réessaiera
 *   "inconnue" aucune réservation rangée pour ce paiement
 *   ""         pas (encore) payé
 */
function sb_finaliser($id) {
    ignore_user_abort(true);
    list($code, $p) = mollie_request("GET", "/payments/" . rawurlencode($id));
    if ($code !== 200 || empty($p["status"])) return ["erreur" => $code === 404 ? 404 : 502];

    $statut = $p["status"];
    $paye   = $statut === "paid";
    $bilan  = ["status" => $statut, "paid" => $paye, "reservation" => $paye ? "inconnue" : "", "mailSent" => false];

    $dossier = sb_dossier();
    $fichier = $dossier ? $dossier . "/" . $id . ".json" : "";
    $fh = ($fichier !== "" && is_file($fichier)) ? fopen($fichier, "r+") : false;
    if (!$fh) return $bilan;
    flock($fh, LOCK_EX);
    $r = json_decode(stream_get_contents($fh), true);
    if (!is_array($r)) { fclose($fh); return $bilan; }

    if (!$paye) {
        // Abandonné : on ne garde pas les coordonnées du client.
        if (in_array($statut, ["failed", "canceled", "expired"], true)) @unlink($fichier);
        fclose($fh);
        return $bilan;
    }

    if ($r["etat"] === "pending") {
        $ids = sb_config_cal();
        $b   = $r["booking"];
        if ($ids === null || !isset($ids[$b["event"]])) {
            list($code, $rep) = [502, "Configuration Cal absente sur le serveur"];
        } else {
            list($code, $rep) = sb_reserver_cal($ids[$b["event"]], $b);
        }
        $ok        = $code >= 200 && $code < 300;
        $definitif = in_array($code, [400, 404, 409, 422], true);
        $test      = (isset($p["mode"]) && $p["mode"] === "test") ? "[TEST] " : "";
        $preuve    = "\n\n--- PAIEMENT VÉRIFIÉ AUPRÈS DE MOLLIE ---\nAcompte reçu : " . $p["amount"]["value"] . " EUR\nPaiement : " . $id
                   . "\nCréneau : " . $b["event"] . ", début " . $b["start"] . "\n";

        if ($ok) {
            $envoye = sb_mail($test . $r["mail"]["subject"], $r["mail"]["message"] . $preuve, $b["email"]);
            // Réservation faite : les coordonnées sont dans l'e-mail et dans Cal, on les efface ici.
            $r = ["etat" => "faite", "mail_ok" => $envoye];
        } elseif ($definitif || empty($r["alerte"])) {
            $alerte = $definitif
                ? "ATTENTION : l'acompte est payé mais Cal a refusé le créneau (sans doute déjà pris).\nVérifier dans Cal, puis proposer une autre date au client ou le rembourser dans Mollie.\n"
                : "ATTENTION : l'acompte est payé mais Cal ne répond pas. Un nouvel essai se fait automatiquement.\nSans autre e-mail d'ici demain, créer la réservation à la main dans Cal.\n";
            $envoye = sb_mail($test . "[À TRAITER] Acompte payé, créneau non réservé - " . $b["name"],
                $alerte . "Réponse de Cal (" . $code . ") : " . mb_substr($rep, 0, 500) . "\n\n" . $r["mail"]["message"] . $preuve, $b["email"]);
            $r["alerte"]  = true;
            $r["mail_ok"] = $envoye;
            if ($definitif) $r["etat"] = "echec"; // gardé 30 jours pour traitement à la main
        }
        sb_ecrire($fh, $r);
    }
    fclose($fh);

    $bilan["reservation"] = $r["etat"] === "pending" ? "attente" : $r["etat"];
    $bilan["mailSent"]    = !empty($r["mail_ok"]);
    return $bilan;
}
