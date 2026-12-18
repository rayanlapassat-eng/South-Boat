// mollie-api.js — Pont JS South Boat <-> proxy PHP Mollie
// Le proxy PHP (mollie-proxy.php) gère la clé API côté serveur.
// En local (sans PHP), un mode mock prend le relais pour que le tunnel reste testable :
//   createPayment renvoie { mock:true } (pas de redirection),
//   getStatus renvoie { paid:true } (paiement simulé réussi).
// Jamais de simulation sur le vrai site (voir SIMULATION_PERMISE).
(function () {
  var PROXY = "mollie-proxy.php"; // résolu via <base href> (cf. index.html)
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

  // Crée un paiement Mollie et renvoie l'URL de redirection (checkout).
  // opts : { method, boatName, boatId, returnUrl, reference, booking, mail }
  // (le montant de l'acompte est fixé par le serveur)
  function createPayment(opts) {
    return detectMock().then(function (useMock) {
      if (useMock) {
        console.warn("[mollie-api] mode mock : aucun paiement réel créé", opts);
        return { ok: true, mock: true };
      }
      return fetch(PROXY + "?action=create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opts),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          if (!r.ok || !body || !body.checkoutUrl) {
            var err = (body && body.error) || ("Erreur Mollie (" + r.status + ")");
            return { ok: false, error: err };
          }
          return { ok: true, paymentId: body.paymentId, checkoutUrl: body.checkoutUrl, status: body.status };
        });
      }).catch(function (e) {
        return { ok: false, error: String(e.message || e) };
      });
    }).catch(function (e) { return { ok: false, error: String(e.message || e) }; });
  }

  // Lit le statut d'un paiement. Le serveur en profite pour réserver le créneau
  // si le paiement est payé (voir sb_finaliser dans sb-lib.php).
  // ok:false = réponse inconnue (réseau, serveur), surtout PAS « paiement refusé ».
  function getStatus(paymentId) {
    return detectMock().then(function (useMock) {
      if (useMock) return { ok: true, mock: true, paid: true, status: "paid", reservation: "faite", mailSent: true };
      return fetch(PROXY + "?action=status&id=" + encodeURIComponent(paymentId)).then(function (r) {
        return r.json().then(function (body) {
          if (!r.ok || !body || !body.status) return { ok: false };
          return { ok: true, paid: !!body.paid, status: body.status, reservation: body.reservation, mailSent: !!body.mailSent };
        });
      });
    }).catch(function () { return { ok: false }; });
  }

  window.MollieAPI = {
    createPayment: createPayment,
    getStatus: getStatus,
  };
})();
