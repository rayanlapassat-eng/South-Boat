/* Avis clients affichés sur la page Location (bloc « Avis de nos clients »).
 *
 * VIDE EXPRÈS : on n'affiche que de vrais avis, recopiés depuis Google ou un
 * message client, avec l'accord du client. Tant que la liste est vide, le
 * bloc ne s'affiche pas du tout (pas de faux témoignages, pas de note inventée).
 *
 * Pour ajouter un avis, copier ce modèle dans la liste :
 *   {
 *     prenom: "Julie",                 // prénom + initiale, jamais le nom complet
 *     texte: "Journée parfaite…",      // texte exact du client, en français
 *     texte_en: "",                    // traduction facultative (sinon le français s'affiche)
 *     note: 5,                         // 1 à 5, la note donnée par le client
 *     date: "2026-07",                 // mois de la sortie (AAAA-MM)
 *     source: "Google"                 // Google, Instagram, e-mail…
 *   },
 *
 * Puis changer le ?v= de avis-clients.js dans index.html et relancer
 * `npm run deploy`.
 */
window.AVIS_CLIENTS = [];
