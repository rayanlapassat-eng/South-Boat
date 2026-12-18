<?php
/**
 * cal-proxy.php — Pont serveur South Boat ↔ Cal.com API v2
 *
 * Endpoints :
 *   GET  cal-proxy.php?action=ping
 *        → 200 { ok: true } (utilisé par cal-api.js pour détecter le mode prod)
 *
 *   GET  cal-proxy.php?action=slots&event=<key>&from=<ISO>&to=<ISO>
 *        → JSON brut Cal.com : { data: { 'YYYY-MM-DD': [{ time: 'ISO' }, ...] } }
 *
 *   POST cal-proxy.php?action=book
 *        body JSON : { event, start, name, email, phone, metadata }
 *        → JSON brut Cal.com (réservation créée)
 *
 * <key> : "halfday-am" | "halfday-pm" | "fullday"
 *
 * La clé API et les IDs d'event types vivent dans cal-config.php, placé
 * idéalement HORS du dossier public_html. Voir cal-config.example.php.
 */

header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");

require __DIR__ . "/sb-lib.php";
$EVENT_TYPE_IDS = sb_config_cal();
if ($EVENT_TYPE_IDS === null) {
    sb_json(500, ["error" => "Configuration manquante ou invalide : cal-config.php (voir cal-config.example.php)"]);
}

$action = isset($_GET["action"]) ? $_GET["action"] : "";
$method = $_SERVER["REQUEST_METHOD"];

// ---------- Ping (détection mode prod côté front) ----------
if ($action === "ping") {
    echo json_encode(["ok" => true]);
    exit;
}

// ---------- /slots ----------
if ($action === "slots" && $method === "GET") {
    $key  = isset($_GET["event"]) ? $_GET["event"] : "";
    $from = isset($_GET["from"])  ? $_GET["from"]  : "";
    $to   = isset($_GET["to"])    ? $_GET["to"]    : "";

    if (!isset($EVENT_TYPE_IDS[$key]) || $from === "" || $to === "") {
        http_response_code(400);
        echo json_encode(["error" => "Paramètres invalides"]);
        exit;
    }
    $q = http_build_query([
        "eventTypeId" => $EVENT_TYPE_IDS[$key],
        "start"       => $from,
        "end"         => $to,
        "timeZone"    => "Europe/Paris",
    ]);
    list($code, $resp) = cal_request("GET", "/slots?" . $q);
    http_response_code($code);
    echo $resp;
    exit;
}

// ---------- /book ----------
if ($action === "book" && $method === "POST") {
    $raw = file_get_contents("php://input");
    $input = json_decode($raw, true);
    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(["error" => "JSON invalide"]);
        exit;
    }
    $key = isset($input["event"]) ? $input["event"] : "";
    if (!isset($EVENT_TYPE_IDS[$key])) {
        http_response_code(400);
        echo json_encode(["error" => "Event type inconnu"]);
        exit;
    }
    if (empty($input["start"]) || empty($input["email"]) || empty($input["name"])) {
        http_response_code(400);
        echo json_encode(["error" => "Champs requis manquants (start, email, name)"]);
        exit;
    }

    list($code, $resp) = sb_reserver_cal($EVENT_TYPE_IDS[$key], $input);
    http_response_code($code);
    echo $resp;
    exit;
}

http_response_code(404);
echo json_encode(["error" => "Action inconnue"]);
