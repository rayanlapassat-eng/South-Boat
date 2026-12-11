/* ============================================================
   ENTRETIEN : PRESTATIONS ET TARIFS
   (univers « South Boat Services » : https://south-boat.com/entretien-bateau)
   ============================================================
   Fichier texte simple, comme articles.js : après modification,
   re-téléverser CE SEUL fichier. Aucune compilation nécessaire.

   AFFICHER UN PRIX « À PARTIR DE » :
   Dans le bloc concerné, remplacer      aPartirDe: null,
   par le montant, par exemple           aPartirDe: 150,
   et, si besoin, préciser l'unité       unite: "€ / m",
   (sans unité, le site affiche « € »).
   -> la carte affiche « À partir de 150 € / m » au-dessus du bouton « Devis ».
   Remettre  null  pour ne plus afficher de prix (la page de la prestation
   indique alors « Sur devis »).

   Les textes existent en français et en anglais (champs « _en »).

   CHAQUE PRESTATION A SA PROPRE PAGE :
   https://south-boat.com/entretien-bateau/<id>   (ex. /entretien-bateau/antifouling)
   Ne pas modifier les « id » : ils servent d'adresse aux pages (Google).
   - court   : libellé de la carte sur la page Services (« Entretien extérieur »)
   - titre   : titre complet, affiché en haut de la page de la prestation
   - icone   : goutte, brillance, carene, outil, cabine
   - photo   : null (icône) ou le chemin d'une photo, par exemple
               photo: "images/entretien/antifouling.jpg",
               -> la photo remplace l'icône sur la carte de la page Services
               et en haut de la page de la prestation.
               Prévoir aussi les versions « -400.jpg » et « -800.jpg » à côté
               (cf. DEPLOIEMENT.md, « Les tailles multiples des photos »).
   - photoAvant : null, ou la photo AVANT intervention. Avec « photo » (la
               photo APRÈS), les deux s'affichent côte à côte, étiquetées
               « Avant » / « Après ». Mêmes tailles -400 / -800 à prévoir.
   - surDemande : true -> la prestation n'a pas de grande carte sur la page
               Services : simple bouton « … (sur demande) » à la suite de
               l'entretien extérieur, et mention « Sur demande » à côté du
               titre de sa page.
   ============================================================ */

var ENTRETIEN = {

  // ---------- Prestations (cartes de la section « Nos prestations ») ----------
  // cote : "exterieur" ou "interieur"
  prestations: [
    {
      id: "nettoyage-exterieur",
      court: "Entretien extérieur",
      court_en: "Exterior care",
      icone: "goutte",
      photo: null,
      photoAvant: null,
      cote: "exterieur",
      titre: "Entretien & nettoyage extérieur",
      titre_en: "Exterior care & cleaning",
      intro: "Pont, coque, selleries : tout ce qui reste exposé au sel et au soleil, remis au propre après vos sorties.",
      intro_en: "Deck, hull, upholstery: everything exposed to salt and sun, cleaned up after your outings.",
      // Ordre : nettoyage général, surfaces et équipements, traces de sel, rinçage.
      points: [
        "Nettoyage complet du pont, du fly bridge et des espaces détente.",
        "Nettoyage des passavants.",
        "Nettoyage des francs-bords.",
        "Nettoyage des coffres extérieurs.",
        "Nettoyage des selleries extérieures.",
        "Nettoyage des pare-battages.",
        "Nettoyage tauds et protections.",
        "Nettoyage des inox et chromes.",
        "Élimination des traces de sel.",
        "Rinçage à l'eau douce après intervention."
      ],
      points_en: [
        "Full cleaning of the deck, flybridge and lounge areas.",
        "Cleaning of the side decks.",
        "Cleaning of the topsides.",
        "Cleaning of exterior lockers.",
        "Cleaning of exterior upholstery.",
        "Cleaning of fenders.",
        "Cleaning of covers and canvas.",
        "Cleaning of stainless steel and chrome.",
        "Salt residue removal.",
        "Fresh-water rinse after the work."
      ],
      aPartirDe: null,
      unite: ""
    },
    {
      id: "lustrage",
      court: "Lustrage & polish",
      court_en: "Polishing",
      icone: "lustrage",
      photo: null,
      photoAvant: null,
      // Vidéos (déc. 2026, muettes, format 4:5) :
      // videoCarte = clip en haut de la carte sur /entretien-bateau (lu au survol) ;
      // video = grande vidéo à côté du titre de la fiche, lancée au clic ;
      // videoDetail = vidéo dans sa propre section, après « Ce que comprend la prestation ».
      // *Label = description lue par les lecteurs d'écran ; videoNom / videoDescription = pour Google.
      videoCarte: "videos/entretien-lustrage-ligne-coque.mp4",
      videoCartePoster: "images/entretien/lustrage-ligne-coque-poster.jpg",
      videoCarteLabel: "L'avant du bateau au chantier, puis la ligne de la coque en gros plan",
      videoCarteLabel_en: "The bow of the boat in the boatyard, then a close-up of the hull line",
      video: "videos/entretien-lustrage-finition.mp4",
      videoPoster: "images/entretien/lustrage-finition-poster.jpg",
      videoDuree: "PT24S",
      videoLabel: "Finition de la coque : le ruban de masquage retiré le long de la ligne de flottaison",
      videoLabel_en: "Hull finish: masking tape peeled off along the waterline",
      videoNom: "Lustrage : finition de la coque",
      videoDescription: "Finition d'une coque de bateau après lustrage à Mandelieu-la-Napoule : retrait du ruban de masquage le long de la ligne de flottaison. South Boat Services.",
      videoDetail: {
        titre: "Reflets sur le flanc",
        titre_en: "Reflections along the side",
        src: "videos/entretien-lustrage-flanc.mp4",
        poster: "images/entretien/lustrage-flanc-poster.jpg",
        label: "L'arrière du bateau puis le flanc et ses reflets, au chantier",
        label_en: "The stern of the boat, then the side and its reflections, in the boatyard"
      },
      cote: "exterieur",
      titre: "Lustrage & rénovation esthétique",
      titre_en: "Polishing & cosmetic restoration",
      intro: "Pour redonner de l'éclat à la coque et aux surfaces extérieures. Trois niveaux au choix selon l'état de votre coque, et une protection en option.",
      intro_en: "To bring the shine back to the hull and exterior surfaces. Three levels to choose from depending on your hull's condition, plus an optional protection.",
      points: [
        "Décontamination des surfaces.",
        "Nettoyage approfondi du gelcoat.",
        "Suppression des rayures superficielles.",
        "Réparation du gelcoat (impacts superficiels).",
        "Rénovation des surfaces ternies.",
        "Rénovation des surfaces en polyester.",
        "Polissage du gelcoat.",
        "Lustrage du gelcoat.",
        "Traitement des inox.",
        "Protection des surfaces (céramique / Wax)."
      ],
      points_en: [
        "Surface decontamination.",
        "Deep gelcoat cleaning.",
        "Removal of light surface scratches.",
        "Gelcoat repair (minor surface impacts).",
        "Restoration of dull surfaces.",
        "Restoration of polyester surfaces.",
        "Gelcoat polishing.",
        "Gelcoat buffing.",
        "Stainless steel treatment.",
        "Surface protection (ceramic / wax)."
      ],
      aPartirDe: null,
      unite: ""
    },
    {
      id: "antifouling",
      court: "Antifouling",
      court_en: "Antifouling",
      icone: "carene",
      photo: null,
      photoAvant: null,
      // Vidéos (déc. 2026) : mêmes champs que pour le lustrage.
      // L'application du produit n'est pas filmée : on montre le bateau au chantier.
      videoCarte: "videos/entretien-antifouling-coque.mp4",
      videoCartePoster: "images/entretien/antifouling-coque-poster.jpg",
      videoCarteLabel: "Le bateau et sa coque au chantier, de profil puis de près",
      videoCarteLabel_en: "The boat and its hull in the boatyard, side view then close up",
      video: "videos/entretien-antifouling-trois-quarts.mp4",
      videoPoster: "images/entretien/antifouling-trois-quarts-poster.jpg",
      videoDuree: "PT5S",
      videoLegende: "Vue de la coque et de la carène au chantier",
      videoLegende_en: "The hull and its bottom, in the boatyard",
      videoLabel: "Le bateau vu de trois quarts sur ses supports au chantier : coque et carène",
      videoLabel_en: "Three-quarter view of the boat on its stands in the boatyard: hull and bottom",
      videoNom: "Antifouling : la coque et la carène au chantier",
      videoDescription: "Un bateau posé sur ses supports au chantier, à Mandelieu-la-Napoule, avant le traitement antifouling de sa carène. South Boat Services.",
      cote: "exterieur",
      titre: "Traitement antifouling",
      titre_en: "Antifouling treatment",
      intro: "Ponçage et peinture de la carène pour la protéger des salissures marines.",
      intro_en: "Sanding and painting of the hull bottom to protect it from marine fouling.",
      points: [
        "Nettoyage de la coque avec traitement, incluant le nettoyage des zones immergées.",
        "Élimination des anciennes salissures.",
        "Protection et masquage du bateau.",
        "Ponçage si nécessaire et autorisé.",
        "Préparation du support si nécessaire.",
        "Application de l'antifouling selon la nature de la coque.",
        "Entretien périodique."
      ],
      points_en: [
        "Hull cleaning with treatment, including the submerged areas.",
        "Removal of old fouling.",
        "Protection and masking of the boat.",
        "Sanding where needed and permitted.",
        "Surface preparation where needed.",
        "Antifouling application suited to the hull type.",
        "Periodic maintenance."
      ],
      note: "Sortie de l'eau et remise à l'eau possibles sur demande.",
      note_en: "Haul-out and relaunch available on request.",
      aPartirDe: null,
      unite: ""
    },
    {
      id: "nettoyage-interieur",
      court: "Entretien intérieur",
      court_en: "Interior care",
      icone: "cabine",
      photo: null,
      photoAvant: null,
      cote: "interieur",
      surDemande: true,
      titre: "Entretien & nettoyage intérieur",
      titre_en: "Interior care & cleaning",
      intro: "Un intérieur net et frais pour profiter pleinement de la vie à bord.",
      intro_en: "A clean, fresh interior to fully enjoy life on board.",
      points: [
        "Nettoyage des pièces de vie : cabines, séjour, cuisine.",
        "Nettoyage des vitres et des hublots.",
        "Nettoyage des rangements et des coffres.",
        "Aspiration complète du bateau."
      ],
      points_en: [
        "Cleaning of living areas: cabins, saloon, galley.",
        "Cleaning of windows and portholes.",
        "Cleaning of storage and lockers.",
        "Full vacuuming of the boat."
      ],
      note: "Pour les bateaux de plus de 10 m avec espace de nuit. Intervention à quai, ou en carénage sur demande.",
      note_en: "For boats over 10 m with sleeping quarters. Done at the dock, or in the boatyard on request.",
      aPartirDe: null,
      unite: ""
    }
  ],

  // ---------- Les niveaux de prestations (page Lustrage) ----------
  // lignes : une ligne par phrase affichée sur la carte du niveau.
  niveauxLustrage: [
    {
      niveau: 1,
      titre: "Lustrage",
      titre_en: "Polish",
      passes: "1 étape",
      passes_en: "1 step",
      lignes: [
        "Ravive la brillance et l'éclat des surfaces.",
        "Atténue les légères traces d'oxydation.",
        "Idéal pour les bateaux régulièrement entretenus."
      ],
      lignes_en: [
        "Revives the gloss and shine of the surfaces.",
        "Reduces light traces of oxidation.",
        "Ideal for regularly maintained boats."
      ],
      aPartirDe: null,
      unite: ""
    },
    {
      niveau: 2,
      titre: "Polissage et lustrage",
      titre_en: "Polishing & buffing",
      passes: "2 étapes",
      passes_en: "2 steps",
      lignes: [
        "Correction des micro-rayures et de l'oxydation superficielle.",
        "Polissage mécanique suivi d'un lustrage de finition.",
        "Restaure la brillance et la profondeur des couleurs."
      ],
      lignes_en: [
        "Corrects micro-scratches and surface oxidation.",
        "Machine polishing followed by a finishing buff.",
        "Restores the gloss and depth of the colours."
      ],
      aPartirDe: null,
      unite: ""
    },
    {
      niveau: 3,
      titre: "Rénovation complète",
      titre_en: "Full restoration",
      passes: "3 étapes",
      passes_en: "3 steps",
      lignes: [
        "Traitement des surfaces ternies, oxydées ou altérées.",
        "Ponçage technique, polissage mécanique et lustrage de finition.",
        "Restaure l'aspect et l'éclat du gelcoat."
      ],
      lignes_en: [
        "Treatment of dull, oxidised or damaged surfaces.",
        "Technical sanding, machine polishing and finishing buff.",
        "Restores the look and shine of the gelcoat."
      ],
      aPartirDe: null,
      unite: ""
    },
    {
      niveau: 4,
      titre: "Protection",
      titre_en: "Protection",
      passes: "En option",
      passes_en: "Optional",
      // etiquette : remplace « Niveau 4 » sur la carte.
      etiquette: "Finition",
      etiquette_en: "Finish",
      lignes: [
        "Application d'une cire protectrice ou d'un traitement céramique.",
        "Protection contre les UV, le sel et les agressions extérieures.",
        "Préserve durablement la brillance et facilite l'entretien."
      ],
      lignes_en: [
        "Application of a protective wax or a ceramic coating.",
        "Protection against UV, salt and outside wear.",
        "Keeps the shine lasting and makes upkeep easier."
      ],
      aPartirDe: null,
      unite: ""
    }
  ],

  // ---------- Produits & partenaires (logos + noms) ----------
  // logo : null (le nom s'affiche en toutes lettres à la place) ou le chemin
  //        du logo, par exemple  logo: "images/partenaires/hempel.png",
  //        (PNG ou SVG sur fond transparent, ~300 px de large suffisent).
  // precision : petite mention sous le nom (« Antifouling »), ou "".
  partenaires: [
    { nom: "Rupes Marine", precision: "", precision_en: "", logo: null },
    { nom: "International", precision: "Antifouling", precision_en: "Antifouling", logo: null },
    { nom: "3M", precision: "", precision_en: "", logo: null },
    { nom: "Nautic Clean", precision: "", precision_en: "", logo: null },
    { nom: "Hempel", precision: "Antifouling", precision_en: "Antifouling", logo: null },
    { nom: "Revival Marine Care", precision: "", precision_en: "", logo: null }
  ],

  // ---------- Forfaits d'entretien au mois ou à l'année ----------
  // Avec un montant, le bandeau « Forfaits » affiche « À partir de … ».
  forfait: {
    aPartirDe: null,
    unite: "€ / mois",
    unite_en: "€ / month"
  }
};

window.ENTRETIEN = ENTRETIEN;
