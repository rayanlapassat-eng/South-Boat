// cal-api.js — Pont JS South Boat ↔ proxy PHP Cal.com
// Le proxy PHP (cal-proxy.php) gère la clé API côté serveur.
// En local (sans PHP), un mode mock prend le relais pour que le tunnel reste testable.
(function () {
  // Chemin relatif : résolu via <base href> (cf. index.html) → marche en racine et en sous-dossier.
  var PROXY = "cal-proxy.php";
  // Simulation autorisée UNIQUEMENT sur le poste de travail et la préprod.
  // Sur le vrai site, un serveur muet est une panne : on le dit, on ne simule rien.
  var SIMULATION_PERMISE = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.github\.io)$/.test(window.location.hostname);
  var mockMode = null;

  // Répond true (simulation) ou false (serveur présent) ; échoue si le vrai
  // site ne joint pas son serveur. L'échec n'est pas mémorisé : on peut réessayer.
  function detectMock() {
    if (mockMode !== null) return Promise.resolve(mockMode);
    return fetch(PROXY + "?action=ping")
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; }) // pas de PHP (source renvoyée en texte) ou réseau coupé
      .then(function (rep) {
        if (rep && rep.ok === true) return (mockMode = false);
        if (SIMULATION_PERMISE) return (mockMode = true);
        throw new Error("Service momentanément indisponible. Réessayez dans quelques minutes.");
      });
  }

  // Renvoie { 'YYYY-MM-DD': 'ISO start time' } pour le mois demandé
  function fetchAvailableSlots(eventKey, year, month) {
    var first = new Date(year, month, 1);
    var last = new Date(year, month + 1, 0, 23, 59, 59, 999);
    return detectMock().then(function (useMock) {
      if (useMock) {
        var out = {};
        var today = new Date(); today.setHours(0, 0, 0, 0);
        for (var d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
          if (d < today) continue;
          var dow = d.getDay();
          // Mock simple : indispo le mardi, dispo sinon
          if (dow === 2) continue;
          var iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
          var hour = eventKey === "halfday-pm" ? 14 : 9;
          var dt = new Date(d); dt.setHours(hour, 0, 0, 0);
          out[iso] = dt.toISOString();
        }
        return out;
      }
      var params = new URLSearchParams({
        action: "slots",
        event: eventKey,
        // Mois entier à l'heure de Paris, quel que soit le fuseau du visiteur.
        from: new Date(Date.UTC(year, month, 0)).toISOString(),
        to: new Date(Date.UTC(year, month + 1, 1)).toISOString(),
      });
      return fetch(PROXY + "?" + params.toString()).then(function (r) {
        if (!r.ok) throw new Error("Cal.com slots fetch failed (" + r.status + ")");
        return r.json();
      }).then(function (data) {
        // L'API Cal.com v2 (2024-09-04) renvoie { data: { 'YYYY-MM-DD': [{ start: 'ISO' }, ...] } }
        // (anciennes versions : champ 'time' — on garde un fallback).
        var slots = (data && data.data) || {};
        var out = {};
        var mois = year + "-" + String(month + 1).padStart(2, "0");
        Object.keys(slots).forEach(function (day) {
          if (day.indexOf(mois) !== 0) return;
          var arr = slots[day];
          if (Array.isArray(arr) && arr.length > 0) out[day] = arr[0].start || arr[0].time;
        });
        return out;
      });
    });
  }

  function createBooking(payload) {
    return detectMock().then(function (useMock) {
      if (useMock) {
        console.warn("[cal-api] mode mock : aucun booking créé côté Cal.com", payload);
        return { ok: true, mock: true };
      }
      return fetch(PROXY + "?action=book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          if (!r.ok) {
            var err = (body && (body.error || body.message)) || ("Erreur Cal.com (" + r.status + ")");
            return { ok: false, error: err, status: r.status, raw: body };
          }
          return { ok: true, data: body };
        });
      }).catch(function (e) {
        return { ok: false, error: String(e.message || e) };
      });
    }).catch(function (e) { return { ok: false, error: String(e.message || e) }; });
  }

  window.CalAPI = {
    fetchAvailableSlots: fetchAvailableSlots,
    createBooking: createBooking,
  };
})();
