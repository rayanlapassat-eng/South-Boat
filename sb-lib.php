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

// Une réservation porte-t-elle déjà ce numéro de paiement ? true, false, ou null si Cal ne répond pas.
function sb_deja_reserve($id, $b) {
    $t = strtotime($b["start"]);
    list($code, $rep) = cal_request("GET", "/bookings?" . http_build_query([
        "attendeeEmail" => $b["email"],
        "afterStart"    => gmdate("Y-m-d\TH:i:s\Z", $t - 86400),
        "beforeEnd"     => gmdate("Y-m-d\TH:i:s\Z", $t + 2 * 86400),
        "take"          => 100,
    ]), null, "2024-08-13");
    $json = json_decode($rep, true);
    if ($code !== 200 || !isset($json["data"]) || !is_array($json["data"])) return null;
    foreach ($json["data"] as $resa) {
        if (isset($resa["metadata"]["paiement"]) && $resa["metadata"]["paiement"] === $id
            && !in_array(isset($resa["status"]) ? $resa["status"] : "", ["cancelled", "rejected"], true)) return true;
    }
    return false;
}

// ---------- Réservations en attente de paiement ----------
// Un fichier par paiement, hors de public_html si possible. Il contient des
// données personnelles : elles sont effacées dès que la réservation est faite et
// l'e-mail parti, ou que le paiement est abandonné.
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

// Contenu d'une fiche ouverte et verrouillée, ou null si elle est vide, abîmée ou incomplète.
function sb_lire($fh) {
    $r = json_decode(stream_get_contents($fh), true);
    if (!is_array($r) || !isset($r["etat"])) return null;
    if ($r["etat"] !== "pending") return isset($r["mail_ok"]) ? $r : null;
    if (!isset($r["booking"]["event"], $r["booking"]["start"], $r["booking"]["name"], $r["booking"]["email"], $r["mail"]["subject"], $r["mail"]["message"])) return null;
    return $r;
}

// Ménage, au plus une fois par heure, déclenché par les visites. Rattrape ce que les
// rappels de Mollie (environ 26 h) n'ont pas pu finir : paiement jamais vérifié,
// créneau à réserver, e-mail bloqué. Efface les fiches terminées de plus de 30 jours.
function sb_purger($dossier) {
    $repere = $dossier . "/menage";
    if ((int) @filemtime($repere) > time() - 3600) return;
    $seul = @fopen($repere, "c");
    if (!$seul || !flock($seul, LOCK_EX | LOCK_NB)) return; // une autre visite s'en occupe
    touch($repere);
    foreach (glob($dossier . "/*.json") ?: [] as $f) {
        $age = time() - (int) @filemtime($f);
        $id  = basename($f, ".json");
        if (strpos($id, "tr_") !== 0) { // paiement jamais créé chez Mollie
            if ($age > 86400) @unlink($f);
            continue;
        }
        $fh = @fopen($f, "r+");
        if (!$fh) continue;
        $r = flock($fh, LOCK_EX) ? sb_lire($fh) : null;
        if ($r) sb_envoyer($fh, $r);
        fclose($fh);
        $fini = $r && $r["etat"] !== "pending" && empty($r["envoi"]);
        if (!$fini && $age > 3600 && defined("MOLLIE_API_KEY")) {
            $bilan = sb_finaliser($id);
            $fini  = isset($bilan["erreur"]) ? $bilan["erreur"] === 404 : $bilan["fini"];
        }
        if ($fini && $age > 30 * 86400) @unlink($f); // jamais un paiement ou une alerte en suspens
    }
}

// Verrou commun : une seule vérification de créneau à la fois, sinon deux clients
// pourraient passer le contrôle ensemble et payer la même date. Se libère à la fin du script.
function sb_verrou($dossier) {
    $v = fopen($dossier . "/verrou", "c");
    return $v && flock($v, LOCK_EX) ? $v : null;
}

// Un autre client est-il en train de payer ce créneau (ou l'a-t-il payé sans que
// Cal le sache encore) ? true, false, ou null si Mollie ne répond pas.
// La journée complète bloque les deux demi-journées. Le paiement abandonné expire
// tout seul chez Mollie : c'est son statut qui libère le créneau.
// $precedent : numéro du dernier paiement ouvert par CE navigateur. Lui seul le connaît
// (une adresse e-mail ne prouverait rien). S'il est encore ouvert, il ne bloque pas son
// propre client et il est rendu dans $sien : [fichier, fiche, paiement].
function sb_creneau_tenu($dossier, $event, $debut, $precedent, &$sien = null) {
    $jour = function ($d) { return (new DateTime("@" . strtotime($d)))->setTimezone(new DateTimeZone("Europe/Paris"))->format("Y-m-d"); };
    foreach (glob($dossier . "/tr_*.json") ?: [] as $f) {
        $fh = @fopen($f, "r");
        if (!$fh) continue;
        // Autre jour : inutile d'attendre qu'un autre client ait fini avec sa fiche.
        $r = sb_lire($fh);
        if ($r && isset($r["booking"]) && $jour($r["booking"]["start"]) !== $jour($debut)) { fclose($fh); continue; }
        flock($fh, LOCK_SH);
        rewind($fh);
        $r = sb_lire($fh);
        fclose($fh);
        if (!$r || $r["etat"] !== "pending") continue;
        $b = $r["booking"];
        if ($jour($b["start"]) !== $jour($debut)) continue;
        if ($b["event"] !== $event && $b["event"] !== "fullday" && $event !== "fullday") continue;
        list($code, $p) = mollie_request("GET", "/payments/" . basename($f, ".json"));
        if ($code === 404) continue; // paiement de test alors que la clé est passée en réel
        if ($code !== 200 || empty($p["status"])) return null;
        if ($p["status"] === "open" && basename($f, ".json") === $precedent) { $sien = [$f, $r, $p]; continue; }
        if (in_array($p["status"], ["open", "pending", "authorized", "paid"], true)) return true;
    }
    return false;
}
const SB_MSG_TENU = "Ce créneau est en cours de réservation. Choisissez une autre date ou réessayez dans une demi-heure, rien n'a été débité.";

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

// L'e-mail reste rangé dans la fiche (« envoi ») tant qu'il n'est pas parti.
// Une fois envoyé, il est effacé, et avec lui les coordonnées du client.
function sb_envoyer($fh, &$r) {
    if (empty($r["envoi"])) return;
    if (!sb_mail(...$r["envoi"])) { error_log("South Boat : e-mail de réservation non envoyé"); return; }
    unset($r["envoi"]);
    $r["mail_ok"] = true;
    sb_ecrire($fh, $r);
}

/**
 * Finalise un paiement : appelé par Mollie (webhook) ET par le navigateur au
 * retour. Le verrou garantit une seule réservation et un seul e-mail, même si
 * les deux arrivent en même temps ou si le client a fermé son onglet.
 *
 * Renvoie { status, paid, reservation, mailSent, fini } ; fini = false : il reste
 * un créneau à réserver ou un e-mail à envoyer. reservation vaut :
 *   "faite"    créneau réservé dans Cal
 *   "echec"    payé, mais créneau refusé par Cal : à traiter à la main
 *   "attente"  payé, Cal ne répond pas : Mollie rappellera, on réessaiera
 *   "inconnue" payé, mais fiche absente ou illisible : alerte à South Boat
 *   ""         pas (encore) payé
 */
function sb_finaliser($id) {
    ignore_user_abort(true);
    list($code, $p) = mollie_request("GET", "/payments/" . rawurlencode($id));
    if ($code !== 200 || empty($p["status"])) return ["erreur" => $code === 404 ? 404 : 502];

    $statut = $p["status"];
    $paye   = $statut === "paid";
    $bilan  = ["status" => $statut, "paid" => $paye, "reservation" => $paye ? "inconnue" : "", "mailSent" => false, "fini" => true];

    $dossier = sb_dossier();
    $fichier = $dossier ? $dossier . "/" . $id . ".json" : "";
    // Payé ce mois-ci par ce site : la fiche devrait exister. Sinon on en crée une
    // pour n'alerter qu'une fois. (Plus tard, son absence est normale : effacée après 30 jours.)
    $recent = $paye && isset($p["metadata"]["boat"]) && strtotime(isset($p["paidAt"]) ? $p["paidAt"] : "now") > time() - 29 * 86400;
    $fh = ($fichier !== "" && ($recent || is_file($fichier))) ? @fopen($fichier, "c+") : false;
    if (!$fh || !flock($fh, LOCK_EX)) return ["fini" => !$recent] + $bilan;
    $r = sb_lire($fh);
    if (!$r) {
        if (!$recent) { fclose($fh); return $bilan; }
        @chmod($fichier, 0600);
        $r = ["etat" => "inconnue", "mail_ok" => false, "envoi" => [
            ((isset($p["mode"]) && $p["mode"] === "test") ? "[TEST] " : "") . "[À TRAITER] Acompte payé, dossier introuvable",
            "ATTENTION : un acompte est payé mais le site a perdu la réservation qui va avec.\nRetrouver le client dans Mollie, puis créer la réservation dans Cal ou le rembourser.\n\nPaiement : " . $id
                . "\nMontant : " . $p["amount"]["value"] . " EUR\nBateau : " . $p["metadata"]["boat"] . "\nRéférence (nom, date) : " . (isset($p["metadata"]["reference"]) ? $p["metadata"]["reference"] : "-") . "\n", ""]];
        sb_ecrire($fh, $r);
    }

    if (!$paye) {
        // Abandonné : on ne garde pas les coordonnées du client.
        if (in_array($statut, ["failed", "canceled", "expired"], true)) @unlink($fichier);
        fclose($fh);
        return $bilan;
    }

    if ($r["etat"] === "pending") {
        $ids  = sb_config_cal();
        $b    = $r["booking"];
        $test = (isset($p["mode"]) && $p["mode"] === "test") ? "[TEST] " : "";
        $b["name"] = $test . $b["name"]; // visible dans Cal : aucun argent reçu
        $b["metadata"]["paiement"] = $id; // permet de retrouver la réservation (sb_deja_reserve)
        $definitif = false;
        if ($ids === null || !isset($ids[$b["event"]])) {
            list($code, $rep) = [502, "Configuration Cal absente sur le serveur"];
            $ok = false;
        } else {
            list($code, $rep) = sb_reserver_cal($ids[$b["event"]], $b);
            $ok = $code >= 200 && $code < 300;
            if (!$ok) {
                // Un essai précédent a pu réussir sans que sa réponse nous parvienne.
                $deja      = sb_deja_reserve($id, $b);
                $ok        = $deja === true;
                $definitif = $deja === false && in_array($code, [400, 404, 409, 422], true);
            }
        }
        $preuve = "\n\n--- PAIEMENT VÉRIFIÉ AUPRÈS DE MOLLIE ---\nAcompte reçu : " . $p["amount"]["value"] . " EUR\nPaiement : " . $id
                . "\nCréneau : " . $b["event"] . ", début " . $b["start"] . "\n";

        if ($ok) {
            $r = ["etat" => "faite", "mail_ok" => false, "envoi" => [$test . $r["mail"]["subject"], $r["mail"]["message"] . $preuve, $b["email"]]];
        } elseif ($definitif || empty($r["alerte"])) {
            $alerte = $definitif
                ? "ATTENTION : l'acompte est payé mais Cal a refusé le créneau (sans doute déjà pris).\nVérifier dans Cal, puis proposer une autre date au client ou le rembourser dans Mollie.\n"
                : "ATTENTION : l'acompte est payé mais Cal ne répond pas. Un nouvel essai se fait automatiquement.\nSans autre e-mail d'ici demain, créer la réservation à la main dans Cal.\n";
            $r["envoi"]   = ["[À TRAITER] Acompte payé, créneau non réservé - " . $b["name"],
                $alerte . "Réponse de Cal (" . $code . ") : " . mb_substr($rep, 0, 500) . "\n\n" . $r["mail"]["message"] . $preuve, $b["email"]];
            $r["alerte"]  = true;
            $r["mail_ok"] = false;
            if ($definitif) $r["etat"] = "echec"; // gardé 30 jours pour traitement à la main
        }
        sb_ecrire($fh, $r);
    }

    sb_envoyer($fh, $r);
    fclose($fh);

    $bilan["reservation"] = $r["etat"] === "pending" ? "attente" : $r["etat"];
    $bilan["mailSent"]    = !empty($r["mail_ok"]);
    $bilan["fini"]        = $r["etat"] !== "pending" && empty($r["envoi"]);
    return $bilan;
}
