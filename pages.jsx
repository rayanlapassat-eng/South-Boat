/* global React, BOATS, PORTS, fmtPrice, Star, Icon */
/* var : scripts classiques séparés partageant la portée globale (cf. app.jsx). */
var { useState, useEffect, useMemo, useRef } = React;

// ============ FAQ (SEO : résultats enrichis Google) ============
const FAQ_ITEMS = [
  {
    q_fr: "Faut-il le permis bateau pour louer chez South Boat ?",
    q_en: "Do I need a boating license to rent with South Boat?",
    a_fr: "Sans skipper, un permis bateau côtier en cours de validité est obligatoire : seul le titulaire du permis pourra conduire le bateau. Avec skipper, aucun permis n'est nécessaire, c'est notre capitaine qui pilote.",
    a_en: "Without a skipper, a valid coastal boating license is required: only the license holder may operate the boat. With a skipper, no license is needed: our captain handles the helm.",
  },
  {
    q_fr: "Quel est le prix d'une location de bateau à Mandelieu ?",
    q_en: "How much does a boat rental in Mandelieu cost?",
    a_fr: "Le Mochi (day cruiser, jusqu'à 8 personnes) est à partir de 435 € la journée complète et 320 € la demi-journée. Le skipper est en option (+150 € la demi-journée, +200 € la journée). Tarifs clairs, sans frais cachés.",
    a_en: "The Mochi (day cruiser, up to 8 people) starts at €435 for a full day and €320 for a half day. A skipper is optional (+€150 half day, +€200 full day). Clear pricing, no hidden fees.",
  },
  {
    q_fr: "D'où partent les locations de bateau ?",
    q_en: "Where do the boat rentals depart from?",
    a_fr: "Toutes nos sorties partent du quai visiteur du Port de Mandelieu, à Mandelieu-la-Napoule (06210). Notre équipe vous y accueille pour un briefing avant chaque départ.",
    a_en: "All our trips depart from the visitor dock of Port de Mandelieu, in Mandelieu-la-Napoule (06210). Our team welcomes you there for a briefing before each departure.",
  },
  {
    q_fr: "Quelles destinations peut-on rejoindre depuis Mandelieu ?",
    q_en: "Which destinations can I reach from Mandelieu?",
    a_fr: "Depuis Mandelieu, on rejoint facilement les calanques rouges du massif de l'Estérel, les îles de Lérins (Sainte-Marguerite et Saint-Honorat), le Cap d'Antibes et la baie de Cannes.",
    a_en: "From Mandelieu, you can easily reach the red coves of the Estérel massif, the Lérins Islands (Sainte-Marguerite and Saint-Honorat), Cap d'Antibes and the bay of Cannes.",
  },
  {
    q_fr: "Combien de personnes peuvent monter à bord ?",
    q_en: "How many people can come aboard?",
    a_fr: "Le Mochi accueille jusqu'à 8 personnes. Les enfants sont les bienvenus, sous la responsabilité des adultes accompagnants.",
    a_en: "The Mochi welcomes up to 8 people. Children are welcome, under the responsibility of accompanying adults.",
  },
  {
    q_fr: "Quelle est la politique d'annulation ?",
    q_en: "What is the cancellation policy?",
    a_fr: "L'annulation est gratuite jusqu'à 7 jours avant le départ. Entre 7 et 3 jours, 50 % de l'acompte est retenu ; à moins de 3 jours, l'acompte n'est pas remboursable.",
    a_en: "Cancellation is free up to 7 days before departure. Between 7 and 3 days, 50% of the deposit is retained; under 3 days, the deposit is non-refundable.",
  },
  {
    q_fr: "Le carburant est-il compris dans le prix ?",
    q_en: "Is fuel included in the price?",
    a_fr: "Non. Le bateau part avec le plein et le carburant consommé pendant la sortie reste à la charge du client, comme le prévoient nos conditions générales de vente.",
    a_en: "No. The boat leaves with a full tank, and the fuel used during the trip is paid by the client, as set out in our terms and conditions.",
  },
  {
    q_fr: "Y a-t-il une caution ?",
    q_en: "Is there a security deposit?",
    a_fr: "Sans skipper, oui : une empreinte bancaire de 1 500 € via notre partenaire Swikly. Aucun montant n'est débité, et l'empreinte est libérée après la location si aucun dommage n'est constaté. Avec skipper, aucune caution n'est demandée.",
    a_en: "Without a skipper, yes: a €1,500 card hold through our partner Swikly. Nothing is charged, and the hold is released after the rental if no damage is found. With a skipper, no deposit is required.",
  },
  {
    q_fr: "Que se passe-t-il s'il fait mauvais ?",
    q_en: "What happens if the weather is bad?",
    a_fr: "Si nous annulons la sortie avant le départ pour une raison de sécurité (vent fort, mer agitée, alerte météo), vous choisissez selon les disponibilités entre un report à une autre date, un avoir valable douze mois ou le remboursement des sommes versées.",
    a_en: "If we cancel before departure for safety reasons (strong wind, rough sea, weather warning), you choose, depending on availability, between moving to another date, a credit valid for twelve months, or a refund of what you paid.",
  },
];

// Tarifs du skipper (identiques au tunnel de réservation, voir BookingPage).
const SKIPPER_DEMI = 150;
const SKIPPER_JOUR = 200;

// Photos « À bord » de l'accueil Location : des photos du client, avec une
// légende qui décrit vraiment l'image (lue par Google et les lecteurs d'écran).
const PHOTOS_BORD = [
  { src: "images/mochi/interieur-bateau-mochi-location.jpg", fr: "Le Mochi à quai : banquette arrière, échelle de bain et moteur de 150 chevaux.", en: "The Mochi at the dock: rear bench, swim ladder and 150 hp engine." },
  { src: "images/mochi/cockpit-bateau-location-mandelieu.jpg", fr: "Le poste de pilotage, à l'ombre du bimini.", en: "The helm station, shaded by the bimini." },
  { src: "images/mochi/coucher-soleil-bateau-esterel.jpg", fr: "Fin de journée face au soleil couchant sur l'Estérel.", en: "End of the day, facing the sunset over the Estérel." },
  { src: "images/mochi/bateau-mer-cote-azur.jpg", fr: "Au mouillage au pied des collines boisées de la côte.", en: "At anchor below the wooded coastal hills." },
];

// ============ AVIS CLIENTS ============
// Bloc prêt à l'emploi, VIDE tant que window.AVIS_CLIENTS (avis-clients.js)
// ne contient aucun avis. On n'invente jamais d'avis : uniquement de vrais
// avis de clients (Google, messages), avec leur accord.
function AvisClients() {
  const t = window.useT();
  const avis = (window.AVIS_CLIENTS || []).filter((a) => a && a.texte && a.prenom);
  if (avis.length === 0) return null;
  return (
    <section className="section avis" aria-labelledby="avis-titre">
      <div className="section-head">
        <div>
          <p className="eyebrow">{t("Ils sont sortis avec nous", "They came out with us")}</p>
          <h2 id="avis-titre">{t("Avis de nos clients", "What our clients say")}</h2>
        </div>
      </div>
      <div className="avis-grille">
        {avis.map((a, i) => (
          <figure key={i} className="avis-carte">
            {a.note ? <p className="avis-note" aria-label={t(`Note : ${a.note} sur 5`, `Rating: ${a.note} out of 5`)}>{"★".repeat(a.note)}</p> : null}
            <blockquote><p>{t(a.texte, a.texte_en || a.texte)}</p></blockquote>
            <figcaption>
              <strong>{a.prenom}</strong>
              {a.date && <span>{a.date}</span>}
              {a.source && <span>{a.source}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

// ============ GUIDE DE LOCATION (accueil Location) ============
// Proposé par le relecteur du site (déc. 2026) pour étoffer /location-bateau.
// Tous les chiffres viennent des données du bateau (BOATS) et des CGV :
// horaires des créneaux, skipper, acompte, caution, carburant, annulation.
function GuideLocation({ boat }) {
  const t = window.useT();
  if (!boat) return null;
  const nav = (page) => lienInterne(page);
  const minuscule = (f) => (/^[A-Z]{2,}/.test(f) ? f : f.charAt(0).toLowerCase() + f.slice(1));
  return (
    <section className="section guide-loc" aria-labelledby="guide-loc-titre">
      <div className="section-head">
        <div>
          <p className="eyebrow">{t("Comment ça marche", "How it works")}</p>
          <h2 id="guide-loc-titre">{t("Louer un bateau à Mandelieu, mode d'emploi", "Renting a boat in Mandelieu, step by step")}</h2>
          <p className="lead guide-loc-intro">
            {t(`Vous choisissez la durée, avec ou sans skipper, puis vous réservez en ligne. Voici l'essentiel à savoir avant d'embarquer sur le ${boat.name}.`,
               `Pick the duration, with or without a skipper, then book online. Here is what to know before boarding the ${boat.name}.`)}
          </p>
        </div>
      </div>
      <div className="guide-loc-grille">
        <div className="guide-loc-texte">
          <h3>{t("Demi-journée ou journée complète", "Half day or full day")}</h3>
          <p>{t(`Le ${boat.name} se loue à la demi-journée, le matin de 9h à 13h ou l'après-midi de 14h à 18h, ou à la journée complète, de 9h à 18h. Une demi-journée suffit pour vous baigner dans les calanques de l'Estérel, à quinze minutes du port. La journée complète vous laisse le temps de rejoindre les îles de Lérins ou le Cap d'Antibes et de déjeuner au mouillage.`,
                `The ${boat.name} is available for a half day, in the morning from 9am to 1pm or in the afternoon from 2pm to 6pm, or for a full day from 9am to 6pm. A half day is enough for a swim in the Estérel calanques, fifteen minutes from the port. A full day gives you time to reach the Lérins Islands or Cap d'Antibes and have lunch at anchor.`)}</p>

          <h3>{t("Avec ou sans skipper", "With or without a skipper")}</h3>
          <p>{t(`Sans skipper, vous pilotez vous-même : il vous faut le permis bateau côtier en cours de validité, et seul son titulaire prend la barre. Une empreinte bancaire de ${fmtPrice(boat.preAuth)} sert de caution, sans rien débiter. Avec skipper, aucun permis ni caution : notre skipper s'occupe de la navigation et vous profitez de la sortie. Il coûte ${SKIPPER_DEMI} € la demi-journée et ${SKIPPER_JOUR} € la journée.`,
                `Without a skipper, you take the helm yourself: you need a valid coastal boating licence, and only the licence holder may drive. A card hold of €${boat.preAuth.toLocaleString("en-GB")} acts as the security deposit, with nothing charged. With a skipper, no licence and no deposit: our skipper handles the navigation while you enjoy the day. The skipper costs €${SKIPPER_DEMI} for a half day and €${SKIPPER_JOUR} for a full day.`)}</p>

          <h3>{t("Ce qu'il faut prévoir", "What to bring")}</h3>
          <p>{t(`Rendez-vous au quai visiteur du port de Mandelieu : l'équipe vous y accueille pour un briefing avant le départ. Le ${boat.name} embarque jusqu'à ${boat.capacity} personnes, enfants compris, sous la responsabilité des adultes. À bord, vous trouvez ${boat.features.map(minuscule).join(", ")}. Apportez maillots, serviettes, crème solaire et de quoi boire. Le carburant consommé n'est pas compris dans le prix de la location (voir les CGV).`,
                `Meet us at the visitor dock of Port de Mandelieu, where the team welcomes you for a briefing before departure. The ${boat.name} takes up to ${boat.capacity} people, children included, under adult supervision. On board you will find ${(boat.features_en || boat.features).map(minuscule).join(", ")}. Bring swimwear, towels, sunscreen and something to drink. Fuel used is not included in the rental price (see the terms and conditions).`)}</p>

          <h3>{t("Où aller depuis Mandelieu", "Where to go from Mandelieu")}</h3>
          <p>
            {t("Les ", "The ")}
            <a {...nav({ name: "itinerary", id: "esterel" })}>{t("calanques de roches rouges de l'Estérel", "red-rock calanques of the Estérel")}</a>
            {t(" sont à quinze minutes de navigation. Les ", " are fifteen minutes away. The ")}
            <a {...nav({ name: "itinerary", id: "lerins" })}>{t("îles de Lérins", "Lérins Islands")}</a>
            {t(", Sainte-Marguerite et Saint-Honorat, se prêtent à la baignade et au déjeuner en mer, à une demi-heure du port. Le ", ", Sainte-Marguerite and Saint-Honorat, suit a swim and lunch at sea, half an hour from the port. ")}
            <a {...nav({ name: "itinerary", id: "cap-antibes" })}>{t("Cap d'Antibes", "Cap d'Antibes")}</a>
            {t(" et la baie de Cannes complètent le programme sur une journée.", " and the bay of Cannes complete the options over a full day.")}
          </p>

          <h3>{t("Réservation et annulation", "Booking and cancellation")}</h3>
          <p>{t(`Vous réservez en ligne et versez un acompte de ${fmtPrice(boat.deposit)}. L'annulation est gratuite jusqu'à 7 jours avant le départ ; entre 7 et 3 jours, nous retenons la moitié de l'acompte ; à moins de 3 jours, l'acompte n'est pas remboursé. Une question ? L'équipe répond du lundi au dimanche, de 8h à 19h.`,
                `You book online and pay a deposit of €${boat.deposit}. Cancellation is free up to 7 days before departure; between 7 and 3 days, we keep half of the deposit; under 3 days, the deposit is non-refundable. Any questions? The team answers Monday to Sunday, 8am to 7pm.`)}</p>
        </div>

        <aside className="guide-loc-tarifs" aria-label={t(`Tarifs du ${boat.name}`, `${boat.name} rates`)}>
          <h3>{t(`Tarifs du ${boat.name}`, `${boat.name} rates`)}</h3>
          <dl className="guide-loc-table">
            <div><dt>{t("Demi-journée, matin", "Half day, morning")}<span>9h-13h</span></dt><dd>{fmtPrice(boat.priceHalfDay)}</dd></div>
            <div><dt>{t("Demi-journée, après-midi", "Half day, afternoon")}<span>14h-18h</span></dt><dd>{fmtPrice(boat.priceHalfDay)}</dd></div>
            <div><dt>{t("Journée complète", "Full day")}<span>9h-18h</span></dt><dd>{fmtPrice(boat.price)}</dd></div>
            <div><dt>{t("Skipper", "Skipper")}<span>{t("demi-journée / journée", "half day / full day")}</span></dt><dd>+{SKIPPER_DEMI} € / +{SKIPPER_JOUR} €</dd></div>
            <div><dt>{t("Acompte à la réservation", "Booking deposit")}</dt><dd>{fmtPrice(boat.deposit)}</dd></div>
            <div><dt>{t("Caution", "Security deposit")}<span>{t("sans skipper, empreinte CB", "without skipper, card hold")}</span></dt><dd>{fmtPrice(boat.preAuth)}</dd></div>
          </dl>
          {boat.options && boat.options.length > 0 && (
            <>
              <h4>{t("Options à bord", "Onboard extras")}</h4>
              <ul className="guide-loc-options">
                {boat.options.map((o) => (
                  <li key={o.id}>
                    <span>{t(o.label, o.label_en)}{o.slotOnly === "halfday" ? t(" (demi-journée, sur demande)", " (half day, on request)") : ""}</span>
                    <span>{fmtPrice(o.price)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="guide-loc-actions">
            <a className="btn btn-primary" {...nav({ name: "detail", id: boat.id })}>{t(`Réserver le ${boat.name}`, `Book the ${boat.name}`)}</a>
            <a className="btn btn-outline" {...nav({ name: "planning" })}>{t("Voir les disponibilités", "Check availability")}</a>
          </div>
        </aside>
      </div>
    </section>
  );
}

// ============ HOME ============
function HomePage({ setPage, query, setQuery }) {
  const t = window.useT();
  const mochi = BOATS.find((b) => !b.comingSoon);
  const aVenir = BOATS.filter((b) => b.comingSoon).length;
  // L'article mis en avant change tout seul chaque lundi (voir articles.js).
  const latestArticle = (window.articleDuMoment && window.articleDuMoment())
    || ((window.ARTICLES && window.ARTICLES.length > 0) ? window.ARTICLES[0] : null);
  const [openFaq, setOpenFaq] = useState(0);

  // SEO : JSON-LD FAQPage (uniquement sur l'accueil Location, là où la FAQ est
  // visible ; toutes les réponses sont dans le HTML, même repliées).
  window.useJsonLd("ld-faq", {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": FAQ_ITEMS.map((f) => ({
      "@type": "Question",
      "name": f.q_fr,
      "acceptedAnswer": { "@type": "Answer", "text": f.a_fr },
    })),
  });

  // SEO : JSON-LD Service, la location de bateau elle-même, avec sa fourchette
  // de prix réelle (demi-journée → journée). Le détail du bateau (Product) est
  // sur sa fiche /bateau/1, pas ici.
  const bateauxDispo = BOATS.filter((b) => !b.comingSoon);
  window.useJsonLd("ld-service-location", {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": window.SITE_URL + "/location-bateau#service",
    "name": "Location de bateau à Mandelieu-la-Napoule, avec ou sans skipper",
    "serviceType": "Location de bateau",
    "url": window.SITE_URL + "/location-bateau",
    "description": "Location à la demi-journée ou à la journée au départ du port de Mandelieu-la-Napoule, avec ou sans skipper, vers les calanques de l'Estérel, les îles de Lérins, la baie de Cannes et le Cap d'Antibes.",
    "provider": { "@id": window.SITE_URL + "/#business" },
    "areaServed": [
      { "@type": "City", "name": "Mandelieu-la-Napoule" },
      { "@type": "City", "name": "Cannes" },
      { "@type": "Place", "name": "Massif de l'Estérel" },
      { "@type": "Place", "name": "Îles de Lérins" },
    ],
    "offers": {
      "@type": "AggregateOffer",
      "priceCurrency": "EUR",
      "lowPrice": Math.min(...bateauxDispo.map((b) => b.priceHalfDay || b.price)),
      "highPrice": Math.max(...bateauxDispo.map((b) => b.price)),
      "offerCount": bateauxDispo.length * 2,
    },
  });

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-bg">
          {/* Prise de vue par drone du client (août 2026) : le bateau à la
              verticale, au mouillage au-dessus des fonds turquoise de l'Estérel.
              Sur téléphone, un recadrage vertical dédié place le bateau dans le
              tiers bas : sinon le cadrage large le ramène au milieu de l'écran,
              exactement là où passe le texte, et la coque blanche avale le
              paragraphe. C'est du cadrage éditorial, pas une simple taille :
              d'où <picture> plutôt qu'une entrée de plus dans le srcset. */}
          <picture>
            <source
              media="(max-width: 700px)"
              srcSet={asset("images/drone/bateau-eau-turquoise-esterel-vue-drone-portrait-800.jpg") + " 800w, " + asset("images/drone/bateau-eau-turquoise-esterel-vue-drone-portrait.jpg") + " 1200w"}
              sizes="100vw" />
            <img
              src={asset("images/drone/bateau-eau-turquoise-esterel-vue-drone.jpg")}
              srcSet={asset("images/drone/bateau-eau-turquoise-esterel-vue-drone-800.jpg") + " 800w, " + asset("images/drone/bateau-eau-turquoise-esterel-vue-drone.jpg") + " 2400w"}
              sizes="100vw"
              alt={t("Bateau South Boat vu du ciel à la verticale, au mouillage au-dessus des fonds turquoise de l'Estérel, au départ de Mandelieu-la-Napoule", "South Boat seen from directly above, at anchor over the turquoise seabed of the Estérel, departing from Mandelieu-la-Napoule")}
              fetchpriority="high" decoding="async" />
          </picture>
          <div className="hero-overlay hero-overlay-grad" />
          {/* Logo du client posé sur la photo, à droite du bateau, comme sur le
              portail. Décoratif : le logo de la barre de navigation porte déjà
              le nom pour les lecteurs d'écran. */}
          <div className="hero-logo" aria-hidden="true"><span className="logo-img" /></div>
        </div>
        <div className="hero-content">
          <h1 className="hero-title">
            {t("Location de bateau", "Boat rental")}<br />{t("à Mandelieu-la-Napoule", "in Mandelieu-la-Napoule")}
          </h1>
          <p className="hero-sub">
            {t("Le Mochi, un day cruiser de 7,15 m pour huit personnes, part du port de Mandelieu à la demi-journée ou à la journée. Vous prenez la barre avec votre permis, ou vous la laissez à notre skipper.",
               "The Mochi, a 7.15 m day cruiser for eight people, leaves Port de Mandelieu for a half day or a full day. Take the helm with your licence, or leave it to our skipper.")}
          </p>
          <div className="hero-cta-row">
            <a className="btn btn-primary" {...lienInterne({ name: "catalog" })}>
              {t("Découvrir nos bateaux", "Discover our boats")} <Icon name="arrow" size={16} />
            </a>
          </div>
        </div>
        <div className="hero-stats">
          <div><strong>Mandelieu</strong><span>{t("Port de départ", "Departure port")}</span></div>
          <div><strong className="nav-temps">15 min</strong><span>{t("jusqu'aux calanques de l'Estérel", "to the Estérel calanques")}</span></div>
        </div>
      </section>

      {/* Le Mochi en grand plutôt qu'une grille de trois cartes dont deux
          floutées « à venir » : une vraie photo, ses vraies caractéristiques. */}
      {mochi && (
        <section className="section mochi-focus" aria-labelledby="mochi-titre">
          <figure className="mochi-focus-photo">
            <img
              src={asset("images/mochi/location-bateau-mandelieu-south-boat.jpg")}
              srcSet={asset("images/mochi/location-bateau-mandelieu-south-boat-800.jpg") + " 800w, " + asset("images/mochi/location-bateau-mandelieu-south-boat.jpg") + " 1600w"}
              sizes="(max-width: 900px) 100vw, 560px"
              alt={t("Le Mochi au mouillage devant les villas de la côte, entre Théoule et l'Estérel", "The Mochi at anchor below the coastal villas, between Théoule and the Estérel")}
              loading="lazy" decoding="async" />
          </figure>
          <div className="mochi-focus-texte">
            <p className="eyebrow">{t("Notre bateau", "Our boat")}</p>
            <h2 id="mochi-titre">{t(`Le ${mochi.name}, day cruiser de ${mochi.length}`, `The ${mochi.name}, a ${mochi.length.replace(",", ".")} day cruiser`)}</h2>
            <p>
              {t(`Le ${mochi.name} embarque jusqu'à ${mochi.capacity} personnes, enfants compris. Son moteur de ${mochi.enginePower} vous amène aux premières criques de l'Estérel en un quart d'heure. Le bimini garde le poste de pilotage à l'ombre, et l'échelle de bain vous attend à l'arrière dès que l'ancre est posée.`,
                 `The ${mochi.name} takes up to ${mochi.capacity} people, children included. Its ${mochi.enginePower.replace("chevaux", "hp")} engine gets you to the first Estérel coves in a quarter of an hour. The bimini keeps the helm in the shade, and the swim ladder waits at the stern as soon as the anchor is down.`)}
            </p>
            <dl className="mochi-fiche">
              <div><dt>{t("Longueur", "Length")}</dt><dd>{mochi.length}</dd></div>
              <div><dt>{t("Passagers", "Passengers")}</dt><dd>{mochi.capacity}</dd></div>
              <div><dt>{t("Moteur", "Engine")}</dt><dd>{mochi.enginePower.replace("chevaux", "ch")}</dd></div>
              <div><dt>{t("Année", "Year")}</dt><dd>{mochi.year}</dd></div>
              <div><dt>{t("Catégorie", "Design category")}</dt><dd>{t("C, navigation côtière", "C, inshore")}</dd></div>
              <div><dt>{t("Demi-journée", "Half day")}</dt><dd>{fmtPrice(mochi.priceHalfDay)}</dd></div>
            </dl>
            <p className="mochi-equipement">
              <strong>{t("À bord : ", "On board: ")}</strong>
              {(t.lang === "en" ? mochi.features_en : mochi.features).join(", ")}.
            </p>
            <div className="mochi-actions">
              <a className="btn btn-primary" {...lienInterne({ name: "detail", id: mochi.id })}>
                {t(`Voir la fiche du ${mochi.name}`, `See the ${mochi.name}`)} <Icon name="arrow" size={16} />
              </a>
              {aVenir > 0 && (
                <a className="mochi-lien-flotte" {...lienInterne({ name: "catalog" })}>
                  {t(`${aVenir === 1 ? "Un autre bateau arrive" : "D'autres bateaux arrivent"} bientôt dans la flotte`, `More boats are joining the fleet soon`)}
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="section atouts" aria-label={t("Pourquoi louer chez South Boat", "Why rent with South Boat")}>
        <div className="atouts-grille">
          <div className="atout">
            <h3>{t("Des prix affichés, sans devis", "Prices on the page, no quote")}</h3>
            <p>{t(`La demi-journée coûte ${fmtPrice(mochi ? mochi.priceHalfDay : 320)}, la journée ${fmtPrice(mochi ? mochi.price : 435)}. Le skipper ajoute ${SKIPPER_DEMI} € ou ${SKIPPER_JOUR} €, et l'annulation reste gratuite jusqu'à sept jours avant la sortie. Le carburant consommé reste à votre charge.`,
                  `A half day costs €${mochi ? mochi.priceHalfDay : 320}, a full day €${mochi ? mochi.price : 435}. A skipper adds €${SKIPPER_DEMI} or €${SKIPPER_JOUR}, and cancellation stays free up to seven days before the trip. You pay for the fuel you use.`)}</p>
          </div>
          <div className="atout">
            <h3>{t("Un skipper du coin, si vous voulez", "A local skipper, if you want one")}</h3>
            <p>{t("Sans permis, vous embarquez avec notre skipper. Il connaît les criques de l'Estérel et les mouillages de Lérins : vous profitez de la sortie. Avec votre permis côtier, vous prenez la barre après le briefing au quai.",
                  "No licence? Our skipper comes aboard. Our skippers know the Estérel coves and the Lérins anchorages, so you just enjoy the day. With your coastal licence, you take the helm after the briefing on the dock.")}</p>
          </div>
          <div className="atout">
            <h3>{t("Un bateau suivi par des gens du métier", "A boat looked after by people in the trade")}</h3>
            <p>
              {t("South Boat entretient aussi les bateaux des autres au port de Mandelieu, avec ", "South Boat also maintains other people's boats at Port de Mandelieu, through ")}
              <a {...lienInterne({ name: "entretien" })}>South Boat Services</a>
              {t(". Notre équipe inspecte le Mochi avant chaque mise en location.", ". Our team inspects the Mochi before every rental.")}
            </p>
          </div>
        </div>
      </section>

      {/* Bande pleine largeur : la crique de l'Estérel vue par drone. Elle
          donne à voir le décor d'une sortie, ce qu'aucun texte ne remplace. */}
      <section className="media-plein" aria-label={t("Mouillage dans l'Estérel", "Anchored in the Estérel")}>
        <img
          src={asset("images/drone/crique-esterel-bateau-mouillage-mandelieu-v2.jpg")}
          srcSet={asset("images/drone/crique-esterel-bateau-mouillage-mandelieu-v2-800.jpg") + " 800w, " + asset("images/drone/crique-esterel-bateau-mouillage-mandelieu-v2.jpg") + " 2000w"}
          sizes="100vw"
          alt={t("Bateau South Boat au mouillage dans une crique aux roches rouges de l'Estérel, vu du ciel", "South Boat at anchor in a red-rock cove of the Estérel, seen from above")}
          loading="lazy" decoding="async" />
        <div className="media-plein-legende">
          <strong>{t("Mouillage dans l'Estérel", "Anchored in the Estérel")}</strong>
          <span>{t("À quinze minutes de navigation du port de Mandelieu.", "Fifteen minutes' cruise from Port de Mandelieu.")}</span>
        </div>
      </section>

      <GuideLocation boat={mochi} />

      <section className="section journee" aria-labelledby="journee-titre">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t("Exemple de journée", "A sample day")}</p>
            <h2 id="journee-titre">{t("De 9h à 18h, de l'Estérel à Lérins", "From 9am to 6pm, from the Estérel to Lérins")}</h2>
            <p className="lead journee-intro">{t("Une journée complète possible, à adapter selon la météo et vos envies. Votre skipper, ou vous-même, décidez de l'ordre des escales.",
                                                 "One possible full day, to adjust to the weather and your mood. Your skipper, or you, decide the order of the stops.")}</p>
          </div>
        </div>
        <ol className="journee-liste">
          <li><time>9h00</time><div><strong>{t("Accueil au quai visiteur", "Welcome at the visitor dock")}</strong><p>{t("Briefing de sécurité, prise en main du bateau, gilets à bord. Le réservoir est plein au départ.", "Safety briefing, handover of the boat, life jackets on board. The tank is full when you leave.")}</p></div></li>
          <li><time>9h20</time><div><strong>{t("Premières criques de l'Estérel", "First Estérel coves")}</strong><p>{t("Cap à l'ouest. Les roches rouges arrivent après un quart d'heure : première baignade, masque et tuba depuis l'échelle de bain.", "Head west. The red rocks appear after a quarter of an hour: first swim, mask and snorkel from the ladder.")}</p></div></li>
          <li><time>12h30</time><div><strong>{t("Déjeuner aux îles de Lérins", "Lunch at the Lérins Islands")}</strong><p>{t("Mouillage sur le plateau du Milieu, entre Sainte-Marguerite et Saint-Honorat, sur des fonds clairs. En été, mieux vaut arriver tôt.", "Anchor on the Plateau du Milieu, between Sainte-Marguerite and Saint-Honorat, over clear shallows. In summer, arrive early.")}</p></div></li>
          <li><time>15h00</time><div><strong>{t("Tour de Saint-Honorat, puis la baie de Cannes", "Around Saint-Honorat, then the bay of Cannes")}</strong><p>{t("Le monastère fortifié vu depuis l'eau, puis retour tranquille le long de la baie.", "The fortified monastery seen from the water, then an easy cruise back along the bay.")}</p></div></li>
          <li><time>17h45</time><div><strong>{t("Retour au port de Mandelieu", "Back at Port de Mandelieu")}</strong><p>{t("L'équipe vous aide à amarrer le bateau. La location se termine à 18h.", "The team helps you moor the boat. The rental ends at 6pm.")}</p></div></li>
        </ol>
      </section>

      <section className="section galerie-bord" aria-labelledby="galerie-titre">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t("En images", "In pictures")}</p>
            <h2 id="galerie-titre">{t(`À bord du ${mochi ? mochi.name : "Mochi"}`, `Aboard the ${mochi ? mochi.name : "Mochi"}`)}</h2>
          </div>
          {mochi && (
            <a className="btn btn-ghost" {...lienInterne({ name: "detail", id: mochi.id })}>
              {t("Toutes les photos", "All photos")} <Icon name="arrow" size={16} />
            </a>
          )}
        </div>
        <div className="galerie-bord-grille">
          {PHOTOS_BORD.map((ph) => (
            <figure key={ph.src}>
              <img
                src={asset(window.photoTaille(ph.src, 800))}
                srcSet={window.srcSetVignette(asset(ph.src))}
                sizes="(max-width: 700px) 50vw, 300px"
                alt={t(ph.fr, ph.en)} loading="lazy" decoding="async" />
              <figcaption>{t(ph.fr, ph.en)}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <AvisClients />

      <section className="section departure">
        <div className="departure-card">
          <div className="departure-text">
            <p className="eyebrow">{t("Point de départ", "Departure point")}</p>
            <h2>{t("Quai visiteur du port de Mandelieu", "Visitor dock, Port de Mandelieu")}</h2>
            <p className="lead">
              {t("Toutes les locations partent du quai visiteur du port de Mandelieu. Notre équipe vous y attend pour le briefing avant chaque sortie.",
                 "Every rental leaves from the visitor dock of Port de Mandelieu. Our team meets you there for the briefing before each trip.")}
            </p>
            <div className="departure-actions">
              <a className="btn btn-primary"
                 href="https://www.google.com/maps/search/?api=1&query=Port+de+Mandelieu+quai+visiteur"
                 target="_blank" rel="noopener noreferrer">
                <Icon name="pin" size={16} /> {t("Ouvrir dans Google Maps", "Open in Google Maps")}
              </a>
              <span className="departure-addr"><Icon name="pin" size={14} /> Port de Mandelieu, 06210 Mandelieu-la-Napoule</span>
            </div>
          </div>
          <div className="departure-map">
            <iframe
              title={t("Carte : port de Mandelieu, quai visiteur", "Map: Port de Mandelieu, visitor dock")}
              src="https://www.google.com/maps?q=Port+de+Mandelieu+La+Napoule&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen />
          </div>
        </div>
      </section>

      <section className="section dest">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t("Destinations", "Destinations")}</p>
            <h2>{t("Les itinéraires", "The itineraries")}</h2>
          </div>
        </div>
        <div className="dest-grid">
          {[
          { id: "lerins", n: t("Îles de Lérins", "Lérins Islands"), img: asset("images/drone/baie-mandelieu-drone-coucher-soleil-800.jpg"), alt: t("La baie de Mandelieu au coucher du soleil, d'où partent les sorties vers Lérins", "The bay of Mandelieu at sunset, where trips to Lérins start"), c: t("30 min · baignade et déjeuner en mer", "30 min · swim and lunch at sea") },
          { id: "cap-antibes", n: t("Cap d'Antibes", "Cap d'Antibes"), img: asset("images/drone/bateau-navigation-poster-video-800.jpg"), alt: t("Le bateau South Boat en navigation dans la baie de Cannes", "The South Boat cruising in the bay of Cannes"), c: t("45 min · villas et criques sauvages", "45 min · villas and wild coves") },
          { id: "esterel", n: t("Calanques de l'Estérel", "Estérel calanques"), img: asset("images/drone/roches-rouges-esterel-mer-turquoise-800.jpg"), alt: t("Roches rouges de l'Estérel au-dessus d'une eau turquoise", "Red rocks of the Estérel above turquoise water"), c: t("15 min · roches rouges et snorkeling", "15 min · red rocks and snorkelling") }].
          map((d) =>
          <a key={d.id} className="dest-card" {...lienInterne({ name: "itinerary", id: d.id })}>
              <img src={d.img} alt={d.alt} loading="lazy" decoding="async" />
              <div className="dest-overlay" />
              <div className="dest-info">
                <h3>{d.n}</h3>
                <span>{d.c}</span>
              </div>
            </a>
          )}
        </div>
      </section>

      {latestArticle && (
        <section className="section capsud-feature">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t("Cap Sud, le carnet de bord", "Cap Sud, the logbook")}</p>
              <h2>{t("Dernier article", "Latest article")}</h2>
            </div>
            <a className="btn btn-ghost" {...lienInterne({ name: "capsud" })}>
              {t("Tous les articles", "All articles")} <Icon name="arrow" size={16} />
            </a>
          </div>
          <a className="capsud-feature-card" {...lienInterne({ name: "capsud-article", id: latestArticle.id })}>
            <div className="capsud-feature-img">
              <img src={asset(latestArticle.cover)} alt={latestArticle.title} loading="lazy" decoding="async" />
            </div>
            <div className="capsud-feature-body">
              <span className="capsud-date">{fmtArticleDate(latestArticle.date)}</span>
              <h3>{latestArticle.title}</h3>
              <p>{latestArticle.excerpt}</p>
              <span className="capsud-cta">{t("Lire l'article", "Read the article")} <Icon name="arrow" size={15} /></span>
            </div>
          </a>
        </section>
      )}

      <section className="section faq">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t("Questions fréquentes", "Frequently asked questions")}</p>
            <h2>{t("Tout savoir avant d'embarquer", "Everything you need before boarding")}</h2>
          </div>
        </div>
        {/* Toutes les réponses sont dans le HTML (attribut hidden quand elles
            sont repliées) : Google les lit, et elles collent au JSON-LD FAQPage. */}
        <div className="faq-list">
          {FAQ_ITEMS.map((f, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={i} className={"faq-item" + (isOpen ? " open" : "")}>
                <button
                  type="button"
                  className="faq-q"
                  id={"faq-q-" + i}
                  aria-expanded={isOpen}
                  aria-controls={"faq-a-" + i}
                  onClick={() => setOpenFaq(isOpen ? -1 : i)}>
                  <span>{t(f.q_fr, f.q_en)}</span>
                  <span className="faq-plus" aria-hidden="true"><Icon name="plus" size={18} /></span>
                </button>
                <p className="faq-a" id={"faq-a-" + i} role="region" aria-labelledby={"faq-q-" + i} hidden={!isOpen}>{t(f.a_fr, f.a_en)}</p>
              </div>
            );
          })}
        </div>
      </section>

      <Footer />
    </main>);

}

// ============ BOAT CARD ============
function BoatCard({ boat, onClick }) {
  const t = window.useT();
  if (boat.comingSoon) {
    return (
      <article className="boat-card coming-soon" aria-disabled="true">
        <div className="boat-img">
          <img src={boat.images[0]} alt="" loading="lazy" decoding="async" style={{ filter: "blur(14px)", transform: "scale(1.1)" }} />
          <div className="coming-soon-overlay">
            <span className="coming-soon-badge">{t("Bientôt dans la flotte", "Coming to the fleet")}</span>
          </div>
        </div>
        <div className="boat-body">
          <div className="boat-row">
            <h3 style={{ opacity: 0.6 }}>{t("Nouveau bateau", "New boat")}</h3>
          </div>
          <p className="boat-meta">
            <span><Icon name="pin" size={14} /> Mandelieu</span>
            <span className="dot-sep">·</span>
            <span>{t("Disponible prochainement", "Available soon")}</span>
          </p>
        </div>
      </article>
    );
  }
  return (
    <article className="boat-card" onClick={onClick}>
      <div className="boat-img">
        <img src={boat.images[0]} alt={`${boat.name} - Location de bateau à Mandelieu sur la Côte d'Azur`} loading="lazy" decoding="async" />
        <div className="boat-tag">{boat.type}</div>
      </div>
      <div className="boat-body">
        <div className="boat-row">
          <h3>{boat.name}</h3>
        </div>
        <p className="boat-meta">
          <span><Icon name="pin" size={14} /> {boat.port}</span>
          <span className="dot-sep">·</span>
          <span><Icon name="users" size={14} /> {boat.capacity} {t("pers.", "people")}</span>
          <span className="dot-sep">·</span>
          <span>{boat.length}</span>
        </p>
        <div className="boat-foot">
          <div className="price">
            <span className="price-from">{t("à partir de", "from")} </span>
            <strong>{fmtPrice(boat.priceHalfDay || Math.round(boat.price * 0.6))}</strong>
            <span> {t("/ demi-journée", "/ half day")}</span>
          </div>
          <span className="boat-cta">
            {t("Découvrir", "Discover")} <Icon name="arrow" size={15} />
          </span>
        </div>
      </div>
    </article>);

}

// ============ CATALOG ============
function CatalogPage({ setPage, query, setQuery }) {
  const t = window.useT();

  const available = BOATS.filter((b) => !b.comingSoon);
  const teasers = BOATS.filter((b) => b.comingSoon);
  const filtered = available;

  return (
    <main className="catalog">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "home" } },
        { label: t("Catalogue", "Catalog") },
      ]} />

      <div className="catalog-body single">
        <section className="catalog-results" style={{ width: "100%" }}>
          <div className="catalog-head">
            <div>
              <h1 style={{ fontSize: "1.5rem", margin: 0 }}>{t(`Location de bateaux à Mandelieu : ${filtered.length} bateau${filtered.length > 1 ? "x" : ""} disponible${filtered.length > 1 ? "s" : ""}`, `Boat rentals in Mandelieu: ${filtered.length} boat${filtered.length > 1 ? "s" : ""} available`)}</h1>
              <p className="muted">{t("Port de Mandelieu", "Port de Mandelieu")}</p>
            </div>
          </div>
          <div className="grid-3">
            {filtered.map((b) =>
            <BoatCard key={b.id} boat={b} onClick={() => setPage({ name: "detail", id: b.id })} />
            )}
            {teasers.map((b) =>
            <BoatCard key={b.id} boat={b} />
            )}
            {filtered.length === 0 && teasers.length === 0 &&
            <div className="empty">
                <p>{t("Aucun bateau disponible pour le moment.", "No boats available at the moment.")}</p>
              </div>
            }
          </div>
        </section>
      </div>
      <Footer />
    </main>);

}

const fmtDate = (s, lang) => {
  if (!s) return "-";
  const [y, m, day] = s.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short" });
};

// ============ DETAIL ============
function DetailPage({ id, setPage }) {
  const t = window.useT();
  const boat = BOATS.find((b) => b.id === id);
  const [idx, setIdx] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  // Vidéo « En navigation » : lecture automatique réservée au grand écran.
  // Sur téléphone (ou connexion bridée), on affiche l'image et un bouton de
  // lecture : 3,5 Mo ne partent que si le visiteur le demande.
  const lectureAuto = window.useVideoFond();
  // Mise en pause quand elle n'est pas à l'écran — seulement en lecture auto.
  const videoNavRef = window.usePauseHorsEcran(lectureAuto);
  // SEO : VideoObject pour la vidéo de la fiche bateau (si ce bateau en a une).
  window.useJsonLd("ld-video-bateau", boat && boat.video ? window.ficheVideo({
    nom: (boat.name || "Bateau") + " en navigation au large de Mandelieu",
    description: "Le " + (boat.name || "bateau") + " en navigation au large de Mandelieu-la-Napoule au coucher du soleil, filmé par drone. Location de bateau avec ou sans skipper sur la Côte d'Azur.",
    fichier: boat.video,
    vignette: boat.videoPoster,
    duree: "PT23S",
  }) : null);
  // SEO : JSON-LD Product, UNIQUEMENT sur la fiche du bateau (c'est ici qu'il
  // a un sens : un bateau précis, ses photos, ses deux tarifs).
  window.useJsonLd("ld-produit-bateau", boat ? {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": window.SITE_URL + "/bateau/" + boat.id + "#bateau",
    "name": `Location du ${boat.name}, ${boat.type.toLowerCase()} de ${boat.length} à Mandelieu`,
    "description": `${boat.name} : ${boat.type.toLowerCase()} de ${boat.length} (${boat.year}, ${boat.enginePower}), jusqu'à ${boat.capacity} personnes, avec ou sans skipper. ${boat.description}`,
    "image": boat.images.slice(0, 4).map(window.urlAbsolue),
    "brand": { "@type": "Brand", "name": "South Boat" },
    "category": "Location de bateau",
    "url": window.SITE_URL + "/bateau/" + boat.id,
    "additionalProperty": [
      { "@type": "PropertyValue", "name": "Longueur", "value": boat.length },
      { "@type": "PropertyValue", "name": "Capacité", "value": boat.capacity + " personnes" },
      { "@type": "PropertyValue", "name": "Motorisation", "value": boat.enginePower },
      { "@type": "PropertyValue", "name": "Port de départ", "value": "Port de Mandelieu-la-Napoule" },
    ].filter((p) => p.value),
    "offers": [
      { name: "Demi-journée (9h-13h ou 14h-18h)", price: boat.priceHalfDay },
      { name: "Journée complète (9h-18h)", price: boat.price },
    ].filter((o) => o.price).map((o) => ({
      "@type": "Offer",
      "name": o.name,
      "price": String(o.price),
      "priceCurrency": "EUR",
      "availability": "https://schema.org/InStock",
      "url": window.SITE_URL + "/bateau/" + boat.id,
      "seller": { "@id": window.SITE_URL + "/#business" },
    })),
  } : null);
  useEffect(() => {
    if (!lightbox || !boat) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") setIdx((i) => (i + 1) % boat.images.length);
      if (e.key === "ArrowLeft") setIdx((i) => (i - 1 + boat.images.length) % boat.images.length);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [lightbox, boat]);
  if (!boat) {
    return (
      <main className="detail">
        <section className="step-card" style={{ textAlign: "center", padding: "48px 20px", marginTop: 24 }}>
          <h2>{t("Bateau introuvable", "Boat not found")}</h2>
          <p className="lead">{t("Ce bateau n'existe pas ou n'est plus disponible.", "This boat does not exist or is no longer available.")}</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setPage({ name: "catalog" })}>
            {t("Voir tous les bateaux", "See all boats")}
          </button>
        </section>
        <Footer />
      </main>
    );
  }
  const openLightbox = (i) => { setIdx(i); setLightbox(true); };
  const sideImgs = boat.images.slice(1, 5);

  return (
    <main className="detail">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "home" } },
        { label: t("Catalogue", "Catalog"), page: { name: "catalog" } },
        { label: boat.name },
      ]} />
      <div className="detail-top">
        <button className="back" onClick={() => setPage({ name: "catalog" })}>
          <Icon name="arrowL" size={16} /> {t("Retour au catalogue", "Back to catalog")}
        </button>
      </div>

      <section className={`gallery-mosaic side-${sideImgs.length}`}>
        <button className="mosaic-main" onClick={() => openLightbox(0)}>
          <img src={boat.images[0]} alt={`${boat.name} - Location bateau Mandelieu Côte d'Azur, port et Estérel`} fetchpriority="high" decoding="async" />
        </button>
        <div className="mosaic-side">
          {sideImgs.map((src, i) =>
            <button key={i} className="mosaic-cell" onClick={() => openLightbox(i + 1)}>
              <img src={src} srcSet={window.srcSetVignette(src)} sizes="(max-width: 768px) 45vw, 270px" alt={`${boat.name} - Photo ${i + 2} location bateau Mandelieu`} loading="lazy" decoding="async" />
            </button>
          )}
        </div>
        <button className="mosaic-viewall" onClick={() => openLightbox(0)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
          </svg>
          {t(`Voir les ${boat.images.length} photos`, `View ${boat.images.length} photos`)}
        </button>
      </section>

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(false)}>
          <button className="lightbox-close" onClick={() => setLightbox(false)} aria-label={t("Fermer", "Close")}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
          <div className="lightbox-counter">{idx + 1} / {boat.images.length}</div>
          <button className="lightbox-arrow left" onClick={(e) => { e.stopPropagation(); setIdx((idx - 1 + boat.images.length) % boat.images.length); }} aria-label={t("Précédent", "Previous")}>
            <Icon name="arrowL" size={24} />
          </button>
          <img className="lightbox-img" src={boat.images[idx]} alt={`${boat.name} - Location bateau Mandelieu, photo ${idx + 1}`} onClick={(e) => e.stopPropagation()} />
          <button className="lightbox-arrow right" onClick={(e) => { e.stopPropagation(); setIdx((idx + 1) % boat.images.length); }} aria-label={t("Suivant", "Next")}>
            <Icon name="arrow" size={24} />
          </button>
        </div>
      )}

      <section className="detail-body">
        <div className="detail-main">
          <div className="detail-head">
            <div>
              <p className="eyebrow">{boat.type} · {boat.port}</p>
              <h1>{boat.name}</h1>
              <div className="detail-meta">
                <span>{boat.length}</span>
                <span className="dot-sep">·</span>
                <span>{boat.capacity} {t("personnes", "people")}</span>
                {boat.designCategory && (
                  <>
                    <span className="dot-sep">·</span>
                    <span>{t("Catégorie de conception : ", "Design category: ")}{boat.designCategory}</span>
                  </>
                )}
                {boat.enginePower && (
                  <>
                    <span className="dot-sep">·</span>
                    <span>{t("Motorisation : ", "Engine: ")}{boat.enginePower}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h2>{t("À propos du bateau", "About this boat")}</h2>
            <p className="lead">{t(boat.description, boat.description_en || boat.description)}</p>
          </div>

          {boat.video && (
            <div className="detail-section">
              <h2>{t("En navigation", "Under way")}</h2>
              {/* Deux réglages de poids ici :
                  : « poster » ne gère pas les srcset, on choisit donc la taille
                    à la main (390 px à l'écran sur téléphone, pas 2400) ;
                  : jamais d'autoPlay, sinon la balise télécharge ses 3,5 Mo dès
                    l'ouverture de la page même si le visiteur ne descend jamais
                    jusqu'ici. C'est usePauseHorsEcran qui lance la lecture, et
                    donc le téléchargement, à l'approche de la section. */}
              <div className="media-band">
                <video
                  key={lectureAuto ? "auto" : "manuel"}
                  ref={videoNavRef}
                  src={asset(boat.video)}
                  poster={asset(lectureAuto ? boat.videoPoster : window.photoTaille(boat.videoPoster, 800))}
                  muted loop playsInline
                  {...(lectureAuto
                    ? { preload: "none" }
                    : { controls: true, preload: "none" })}
                  aria-label={t("Le bateau en navigation au large de la Côte d'Azur, filmé par drone", "The boat under way off the French Riviera, filmed by drone")} />
                {/* En lecture manuelle, les contrôles natifs occupent le bas de
                    l'image : la légende passe alors sous la vidéo au lieu de se
                    superposer aux boutons. */}
                {lectureAuto && (
                  <div className="media-band-legend">
                    <strong>{t("Sortie au coucher du soleil", "Sunset cruise")}</strong>
                    {t("Images tournées au large de Mandelieu, en fin de journée.", "Filmed off Mandelieu, at the end of the day.")}
                  </div>
                )}
              </div>
              {!lectureAuto && (
                <p className="media-band-legend-dessous">
                  <strong>{t("Sortie au coucher du soleil", "Sunset cruise")}</strong>
                  {t("Images tournées au large de Mandelieu, en fin de journée.", "Filmed off Mandelieu, at the end of the day.")}
                </p>
              )}
            </div>
          )}

          <div className="detail-section">
            <h2>{t("Équipement", "Equipment")}</h2>
            <ul className="features">
              {boat.features.map((f, i) =>
              <li key={f}><Icon name="check" size={16} /> {(boat.features_en && boat.features_en[i]) ? t(f, boat.features_en[i]) : f}</li>
              )}
            </ul>
          </div>

          <div className="detail-section">
            <h2>{t("Inclus dans la location", "Included with the rental")}</h2>
            <div className="includes">
              <div><Icon name="anchor" /> {t(boat.crew, boat.crew_en || boat.crew)}</div>
              <div><Icon name="shield" /> {t("Assurance complète", "Full insurance")}</div>
              <div><Icon name="wave" /> {t("Briefing de sécurité", "Safety briefing")}</div>
            </div>
          </div>

          <div className="detail-section">
            <h2>{t("Options à la carte", "Optional add-ons")}</h2>
            <div className="includes">
              <div><Icon name="check" /> {t("Plateau de gourmandises", "Gourmet platter")}</div>
              <div><Icon name="wave" /> {t("Bouée tractée", "Towed inflatable")}</div>
              <div><Icon name="wave" /> {t("Wakeboard", "Wakeboard")}</div>
              <div><Icon name="wave" /> {t("Paddle board", "Paddle board")}</div>
              <div><Icon name="wave" /> {t("Accessoires snorkeling", "Snorkeling gear")}</div>
            </div>
          </div>
        </div>

        <aside className="booking-card" style={{ backgroundColor: "rgb(255, 255, 255)", borderRadius: "6px" }}>
          <div className="bk-price">
            <span style={{ fontSize: 13, color: "var(--muted, #5b6b7a)", display: "block", marginBottom: 2 }}>{t("À partir de", "From")}</span>
            <strong>{fmtPrice(boat.priceHalfDay || boat.price)}</strong>
          </div>
          {(boat.priceHalfDay || boat.deposit || boat.preAuth || (boat.options && boat.options.length)) && (
            <div className="bk-tariffs" style={{ marginTop: 14, padding: "12px 14px", background: "var(--surface-2, #f4f8fb)", borderRadius: 4, fontSize: 13 }}>
              <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>{t("Tarifs", "Pricing")}</h3>
              {boat.price && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                  <span>{t("Journée", "Full day")}</span><strong>{fmtPrice(boat.price)}</strong>
                </div>
              )}
              {boat.priceHalfDay && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                  <span>{t("Demi-journée", "Half day")}</span><strong>{fmtPrice(boat.priceHalfDay)}</strong>
                </div>
              )}
              {boat.deposit && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                  <span>{t("Acompte réservation", "Booking deposit")}</span><strong>{fmtPrice(boat.deposit)}</strong>
                </div>
              )}
              {boat.preAuth && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                  <span>{t("Caution (sans skipper)", "Deposit hold (without skipper)")}</span><strong>{fmtPrice(boat.preAuth)}</strong>
                </div>
              )}
              {boat.options && boat.options.length > 0 && (
                <>
                  <div style={{ height: 1, background: "rgba(10,37,64,0.08)", margin: "8px 0" }} />
                  <div style={{ fontSize: 12, color: "var(--muted, #5b6b7a)", marginBottom: 4 }}>{t("Options", "Add-ons")}</div>
                  {boat.options.map((o) => (
                    <div key={o.id} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0" }}>
                      <span>{t(o.label, o.label_en || o.label)}</span>
                      <strong>{o.onRequest ? t("à partir de " + fmtPrice(o.price), "from " + fmtPrice(o.price)) : "+" + fmtPrice(o.price)}</strong>
                    </div>
                  ))}
                </>
              )}
              <div style={{ height: 1, background: "rgba(10,37,64,0.08)", margin: "8px 0" }} />
              <div style={{ fontSize: 12, color: "var(--muted, #5b6b7a)", fontStyle: "italic" }}>
                {t("Carburant à la charge du client.", "Fuel at the client's expense.")}
              </div>
            </div>
          )}

          <button className="btn btn-primary btn-block" onClick={() => setPage({ name: "booking", id: boat.id })} style={{ borderRadius: 999, marginTop: 14 }}>
            {t("Réserver ce bateau", "Book this boat")}
          </button>
          <button className="btn btn-outline btn-block" onClick={() => setPage({ name: "contact" })} style={{ backgroundColor: "rgb(244, 248, 251)", borderRadius: 999 }}>
            {t("Contacter un conseiller", "Contact an advisor")}
          </button>
          <ul className="bk-list">
            <li><Icon name="check" size={14} /> {t("Annulation gratuite jusqu'à 7 jours", "Free cancellation up to 7 days")}</li>
            <li><Icon name="check" size={14} /> {t("Paiement sécurisé", "Secure payment")}</li>
          </ul>
        </aside>
      </section>
      <Footer />
    </main>);

}

// ============ BOOKING ============
function PayLogo({ brand }) {
  const wrap = { width: 38, height: 24, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
  if (brand === "cb") {
    return (
      <span style={wrap}>
        <svg viewBox="0 0 38 24" width="38" height="24" aria-hidden="true">
          <rect x="0.5" y="0.5" width="37" height="23" rx="3.5" fill="#fff" stroke="#d4dae0" />
          <rect x="0.5" y="6" width="37" height="4" fill="#0a2540" />
          <rect x="5" y="14" width="10" height="2" rx="0.5" fill="#94a3b8" />
          <rect x="5" y="18" width="6" height="1.5" rx="0.5" fill="#cbd5e0" />
        </svg>
      </span>
    );
  }
  if (brand === "paypal") {
    return (
      <span style={wrap}>
        <svg viewBox="0 0 38 24" width="38" height="24" aria-hidden="true">
          <rect x="0.5" y="0.5" width="37" height="23" rx="3.5" fill="#fff" stroke="#d4dae0" />
          <text x="19" y="16" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="9" fontWeight="700" fontStyle="italic" fill="#003087">Pay<tspan fill="#009cde">Pal</tspan></text>
        </svg>
      </span>
    );
  }
  if (brand === "applepay") {
    return (
      <span style={wrap}>
        <svg viewBox="0 0 38 24" width="38" height="24" aria-hidden="true">
          <rect x="0.5" y="0.5" width="37" height="23" rx="3.5" fill="#000" stroke="#000" />
          <path d="M10.5 10.6c-.3.4-.8.7-1.3.6-.1-.5.2-1 .5-1.4.3-.4.8-.7 1.3-.7.1.5-.1 1-.5 1.5zm.5.6c-.7 0-1.3.4-1.7.4-.4 0-.9-.4-1.5-.4-.8 0-1.5.4-1.9 1.2-.8 1.4-.2 3.5.6 4.6.4.5.8 1.1 1.4 1.1.6 0 .8-.4 1.5-.4.7 0 .9.4 1.5.4.6 0 1-.5 1.4-1.1.3-.4.5-.9.7-1.4-.8-.3-1.4-1.1-1.4-2 0-.8.4-1.5 1-1.9-.4-.5-1-.7-1.6-.5z" fill="#fff"/>
          <text x="15" y="16.5" fontFamily="Helvetica, Arial, sans-serif" fontSize="8.5" fontWeight="600" fill="#fff">Pay</text>
        </svg>
      </span>
    );
  }
  if (brand === "paybybank") {
    return (
      <span style={wrap}>
        <svg viewBox="0 0 38 24" width="38" height="24" aria-hidden="true">
          <rect x="0.5" y="0.5" width="37" height="23" rx="3.5" fill="#fff" stroke="#d4dae0" />
          <path d="M19 5l-7 3.5v1h14v-1L19 5z" fill="#0a2540"/>
          <rect x="13" y="11" width="1.5" height="6" fill="#0a2540"/>
          <rect x="17" y="11" width="1.5" height="6" fill="#0a2540"/>
          <rect x="21" y="11" width="1.5" height="6" fill="#0a2540"/>
          <rect x="25" y="11" width="1.5" height="6" fill="#0a2540"/>
          <rect x="12" y="18" width="14" height="1.2" fill="#0a2540"/>
        </svg>
      </span>
    );
  }
  if (brand === "wero") {
    return (
      <span style={wrap}>
        <svg viewBox="0 0 38 24" width="38" height="24" aria-hidden="true">
          <defs>
            <linearGradient id="weroGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff2d78" />
              <stop offset="1" stopColor="#7b2ff7" />
            </linearGradient>
          </defs>
          <rect x="0.5" y="0.5" width="37" height="23" rx="3.5" fill="url(#weroGrad)" />
          <text x="19" y="16" textAnchor="middle" fontFamily="Helvetica, Arial, sans-serif" fontSize="9" fontWeight="700" fill="#fff">wero</text>
        </svg>
      </span>
    );
  }
  if (brand === "virement") {
    return (
      <span style={wrap}>
        <svg viewBox="0 0 38 24" width="38" height="24" aria-hidden="true">
          <rect x="0.5" y="0.5" width="37" height="23" rx="3.5" fill="#fff" stroke="#d4dae0" />
          <path d="M19 5l-7 3.5v1h14v-1L19 5z" fill="#1a5a32"/>
          <rect x="13" y="11" width="1.5" height="6" fill="#1a5a32"/>
          <rect x="17" y="11" width="1.5" height="6" fill="#1a5a32"/>
          <rect x="21" y="11" width="1.5" height="6" fill="#1a5a32"/>
          <rect x="25" y="11" width="1.5" height="6" fill="#1a5a32"/>
          <rect x="12" y="18" width="14" height="1.2" fill="#1a5a32"/>
        </svg>
      </span>
    );
  }
  return null;
}

const ITINERARIES = [
  { id: "lerins", name: "Îles de Lérins", desc: "Sainte-Marguerite, baignade et déjeuner en mer.", name_en: "Lérins Islands", desc_en: "Sainte-Marguerite, swim and lunch at sea." },
  { id: "cap-antibes", name: "Cap d'Antibes", desc: "Villas, criques sauvages et eaux turquoise.", name_en: "Cap d'Antibes", desc_en: "Villas, wild coves and turquoise waters." },
  { id: "esterel", name: "Calanques de l'Estérel", desc: "Roches rouges, eaux turquoise, snorkeling.", name_en: "Estérel calanques", desc_en: "Red rocks, turquoise waters, snorkeling." },
];
const itName = (it, t) => t(it.name, it.name_en || it.name);
const itDesc = (it, t) => t(it.desc, it.desc_en || it.desc);

const EMAIL_TEMPLATE = {
  subject: "Confirmation de votre réservation South Boat",
  body: ({ firstName, boatName, dateLong, slot, adults, children, itinerary, total, deposit, balance, refundPolicy }) => `
Bonjour ${firstName},

Nous vous confirmons votre réservation auprès de South Boat.

--- RÉCAPITULATIF ---
Bateau : ${boatName}
Date : ${dateLong}
Créneau : ${slot}
Participants : ${adults} adulte(s)${children ? ", " + children + " enfant(s)" : ""}
${itinerary ? "Itinéraire : " + itinerary + "\n" : ""}
--- MONTANTS ---
Total : ${total}
Acompte payé : ${deposit}
Reste à payer le Jour-J : ${balance}

--- CONDITIONS DE REMBOURSEMENT ---
${refundPolicy}

À très bientôt sur les flots,
L'équipe South Boat
`,
  refundPolicy: "Annulation gratuite jusqu'à 7 jours avant le départ. Entre 7 et 3 jours : 50% retenu. Moins de 3 jours : non remboursable.",
};

// Mail interne envoyé à contact@south-boat.com avec les coordonnées complètes
// pour pré-remplir le contrat le Jour-J
const INTERNAL_EMAIL_TEMPLATE = {
  to: "contact@south-boat.com",
  subject: "Nouvelle réservation : coordonnées chef de bord & client",
  body: ({ boatName, dateLong, slot, adults, children, itinerary, total, deposit, preAuth, paymentMethod, billing, permit, permitDifferent, withSkipper }) => `
NOUVELLE RÉSERVATION - South Boat
==================================

--- DÉTAILS DE LA RÉSERVATION ---
Bateau : ${boatName}
Date : ${dateLong}
Créneau : ${slot}
Participants : ${adults} adulte(s)${children ? ", " + children + " enfant(s)" : ""}
Skipper : ${withSkipper ? "OUI : capitaine South Boat à bord" : "NON : le client pilote"}
${itinerary ? "Itinéraire : " + itinerary + "\n" : ""}
--- MONTANTS ---
Total : ${total}
Acompte payé : ${deposit}
Pré-autorisation : ${withSkipper ? "Aucune (réservation avec skipper)" : preAuth}
Moyen de paiement : ${paymentMethod || "-"}

--- COORDONNÉES CLIENT (PERSONNE QUI RÉSERVE) ---
Nom / prénom : ${billing.lastName || "-"} / ${billing.firstName || "-"}
Date de naissance : ${billing.birthdate || "-"}
Email : ${billing.email || "-"}
Téléphone : ${billing.phone || "-"}
Adresse postale : ${billing.address || "-"}

--- COORDONNÉES CHEF DE BORD (TITULAIRE DU PERMIS) ---
${withSkipper ? `Sans objet (réservation AVEC SKIPPER) : c'est le capitaine South Boat qui pilote.
Aucun permis bateau n'est demandé au client, aucune caution n'est prise.` : permitDifferent ? `Nom / prénom : ${permit.lastName || "-"} / ${permit.firstName || "-"}
Date de naissance : ${permit.birthdate || "-"}
Email : ${permit.email || "-"}
Téléphone : ${permit.phone || "-"}
Adresse postale : ${permit.address || "-"}
Numéro de permis bateau : ${permit.permitNumber || "-"}` : `Identique au client.
Numéro de permis bateau : ${billing.permitNumber || "-"}`}

--- ACTION ---
Pré-remplir le contrat avec ces informations pour le Jour-J.
`
};

// ============ CAL.COM DATE PICKER ============
// Sélecteur de date "maison" alimenté par cal-api.js (proxy PHP → Cal.com).
// En l'absence de proxy (dev local), cal-api.js bascule en mode mock.
function CalDatePicker({ eventKey, value, onChange, t }) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [slots, setSlots] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!eventKey || !window.CalAPI) return;
    let cancelled = false;
    setLoading(true); setError("");
    window.CalAPI.fetchAvailableSlots(eventKey, view.y, view.m)
      .then((s) => { if (!cancelled) setSlots(s); })
      .catch((e) => { if (!cancelled) setError(String(e.message || e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [eventKey, view.y, view.m]);

  const first = new Date(view.y, view.m, 1);
  const last = new Date(view.y, view.m + 1, 0);
  const startOff = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < startOff; i++) cells.push(null);
  for (let i = 1; i <= last.getDate(); i++) cells.push(new Date(view.y, view.m, i));
  const monthName = first.toLocaleDateString(t.lang === "en" ? "en-US" : "fr-FR", { month: "long", year: "numeric" });

  const dayNames = t.lang === "en" ? ["M","T","W","T","F","S","S"] : ["L","M","M","J","V","S","D"];
  const navMonth = (delta) => {
    const m = view.m + delta;
    setView({ y: view.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 });
  };

  const btnNav = { padding: "6px 12px", border: "1px solid #d4dae0", borderRadius: 4, background: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 14 };

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 4, padding: 16, background: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button type="button" onClick={() => navMonth(-1)} style={btnNav} aria-label={t("Mois précédent", "Previous month")}>‹</button>
        <strong style={{ textTransform: "capitalize", fontSize: 15 }}>{monthName}</strong>
        <button type="button" onClick={() => navMonth(1)} style={btnNav} aria-label={t("Mois suivant", "Next month")}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, fontSize: 11, color: "#5b6b7a", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>
        {dayNames.map((d, i) => <div key={i} style={{ textAlign: "center", padding: 4 }}>{d}</div>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
          const isPast = d < today;
          const available = !!slots[iso] && !isPast;
          const selected = value === iso;
          const base = { padding: "10px 0", border: "1px solid transparent", borderRadius: 4, fontSize: 13, fontFamily: "inherit", textAlign: "center", transition: "all .15s" };
          let style;
          if (selected) style = { ...base, background: "#0a2540", color: "#fff", borderColor: "#0a2540", cursor: "pointer", fontWeight: 600 };
          else if (available) style = { ...base, background: "#f0f7ff", color: "#0a2540", borderColor: "#cfe2f5", cursor: "pointer" };
          else style = { ...base, background: "#fafbfc", color: "#b0bcc8", cursor: "not-allowed" };
          return (
            <button key={i} type="button" disabled={!available} onClick={() => onChange(iso, slots[iso])} style={style}>
              {d.getDate()}
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 12, display: "flex", gap: 14, fontSize: 11, color: "#5b6b7a" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: "#f0f7ff", border: "1px solid #cfe2f5", display: "inline-block" }} />{t("Disponible", "Available")}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: "#fafbfc", border: "1px solid #e5e7eb", display: "inline-block" }} />{t("Indisponible", "Unavailable")}</span>
      </div>
      {loading && <p style={{ fontSize: 12, color: "#5b6b7a", marginTop: 10, marginBottom: 0 }}>{t("Chargement des disponibilités…", "Loading availability…")}</p>}
      {error && <p style={{ fontSize: 12, color: "#a83232", marginTop: 10, marginBottom: 0 }}>{error}</p>}
    </div>
  );
}

function BookingPage({ id, setPage, initialDate, initialSlot }) {
  const t = window.useT();
  const boat = BOATS.find((b) => b.id === id) || BOATS[0];
  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const presetPeriod = initialSlot === "am" || initialSlot === "pm" ? initialSlot : "";
  const [data, setData] = useState({
    date: initialDate || "",
    slot: presetPeriod ? "halfday" : "day",
    period: presetPeriod,
    extras: [],
    adults: 2,
    children: 0,
    crew: "without",
    itinerary: "",
    billing: { firstName: "", lastName: "", birthdate: "", email: "", phone: "", address: "", permitNumber: "" },
    permitDifferent: false,
    permit: { firstName: "", lastName: "", birthdate: "", email: "", phone: "", address: "", permitNumber: "" },
    preAuthDone: false,
    paymentMethod: "",
    paymentDone: false,
    transferProof: null, // fichier joint (preuve de virement) : obligatoire si virement
    slotConfirmed: false, // case à cocher : "j'ai bien sélectionné mon créneau dans le calendrier"
    calStart: "", // ISO 8601 du créneau choisi via le picker (pour POST /book vers Cal.com)
  });
  const [bookingError, setBookingError] = useState("");
  const [bookingPending, setBookingPending] = useState(false);
  // Paiement Mollie (carte / Apple Pay / Wero)
  const [molliePaying, setMolliePaying] = useState(false);   // redirection en cours
  const [mollieError, setMollieError] = useState("");
  const [mollieReturn, setMollieReturn] = useState(null);    // null | "checking" | "paid" | "failed"
  const finalizeOnceRef = useRef(false);

  // Options dynamiques par bateau (sinon defaults génériques) — filtrées par type de créneau
  const allExtras = boat.options && boat.options.length > 0
    ? boat.options
    : [
        { id: "lunch", label: "Plateau-repas chef (par pers.)", price: 65 },
        { id: "snorkel", label: "Pack snorkeling (4 pers.)", price: 80 },
      ];
  const extras = allExtras.filter((o) => !o.slotOnly || o.slotOnly === data.slot);

  const toggleExtra = (x) =>
    setData((d) => ({ ...d, extras: d.extras.includes(x) ? d.extras.filter((e) => e !== x) : [...d.extras, x] }));

  const { total, deposit, preAuth, base, extrasCost, skipperCost } = useMemo(() => {
    const dayPrice = boat.price || 0;
    const halfPrice = boat.priceHalfDay || Math.round(dayPrice * 0.6);
    const base = data.slot === "halfday" ? halfPrice : dayPrice;
    const extrasCost = data.extras.reduce((sum, eId) => {
      const ex = extras.find((x) => x.id === eId);
      if (!ex) return sum;
      if (ex.onRequest) return sum;
      if (ex.id === "lunch") return sum + ex.price * (data.adults + data.children);
      return sum + ex.price;
    }, 0);
    const skipperCost = data.crew === "with" ? (data.slot === "halfday" ? SKIPPER_DEMI : SKIPPER_JOUR) : 0;
    const total = base + extrasCost + skipperCost;
    // Acompte et caution : valeurs définies par le bateau (Mochi : 90€ / 1500€)
    const deposit = boat.deposit != null ? boat.deposit : Math.round(total * 0.3);
    const preAuth = boat.preAuth != null ? boat.preAuth : 1500;
    return { total, deposit, preAuth, base, extrasCost, skipperCost };
  }, [boat, data]);

  // Avec skipper, c'est notre capitaine qui pilote : aucun permis client n'est demandé
  // et aucune caution n'est prise (l'étape 5 « Pré-autorisation » est purement et simplement sautée).
  const withSkipper = data.crew === "with";

  // `n` = numéro d'étape interne (inchangé), l'affichage renumérote 1..N après filtrage.
  const steps = [
    { n: 1, label: t("Créneau", "Time slot") },
    { n: 2, label: t("Options", "Options") },
    { n: 3, label: t("Récapitulatif", "Summary") },
    { n: 4, label: t("Coordonnées", "Contact info") },
    { n: 5, label: t("Pré-autorisation", "Pre-authorization") },
    { n: 6, label: t("Paiement", "Payment") },
    { n: 7, label: t("Confirmation", "Confirmation") },
  ].filter((s) => !(withSkipper && s.n === 5));

  const validateStep = () => {
    setErrorMsg("");
    setFieldErrors({});
    if (step === 1) {
      if (!data.slot) { setErrorMsg(t("Veuillez choisir un type de créneau.", "Please select a slot type.")); return false; }
      if (data.slot === "halfday" && !data.period) { setErrorMsg(t("Veuillez choisir Matin ou Après-midi.", "Please choose Morning or Afternoon.")); return false; }
      if (!data.date) { setErrorMsg(t("Veuillez choisir une date de réservation.", "Please choose a booking date.")); return false; }
      if (!data.slotConfirmed) { setErrorMsg(t("Veuillez confirmer que vous avez sélectionné votre créneau dans le calendrier.", "Please confirm you have selected your slot in the calendar.")); return false; }
    }
    if (step === 2) {
      if (data.adults < 1) { setErrorMsg(t("Au moins 1 adulte requis.", "At least 1 adult required.")); return false; }
      if (data.adults + data.children > boat.capacity) {
        setErrorMsg(t("Capacité maximale du bateau dépassée (" + boat.capacity + ").", "Boat maximum capacity exceeded (" + boat.capacity + ")."));
        return false;
      }
      if (data.crew === "with" && !data.itinerary) {
        setErrorMsg(t("Veuillez choisir un itinéraire.", "Please choose an itinerary."));
        return false;
      }
    }
    if (step === 4) {
      const errs = {};
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      ["firstName", "lastName", "birthdate", "email", "phone", "address"].forEach((k) => {
        if (!data.billing[k] || !String(data.billing[k]).trim()) errs["billing." + k] = "Champ requis";
      });
      if (data.billing.email && !emailRe.test(data.billing.email)) errs["billing.email"] = "Email invalide";
      // Si le client conduit lui-même, le n° de permis est obligatoire ici.
      // Avec skipper, aucun permis n'est demandé (c'est notre capitaine qui pilote).
      if (!withSkipper && !data.permitDifferent && (!data.billing.permitNumber || !String(data.billing.permitNumber).trim())) {
        if (data.crew === "without") errs["billing.permitNumber"] = "Champ requis";
      }
      if (!withSkipper && data.permitDifferent) {
        ["firstName", "lastName", "birthdate", "email", "phone", "address", "permitNumber"].forEach((k) => {
          if (!data.permit[k] || !String(data.permit[k]).trim()) errs["permit." + k] = "Champ requis";
        });
        if (data.permit.email && !emailRe.test(data.permit.email)) errs["permit.email"] = "Email invalide";
      }
      if (Object.keys(errs).length) {
        setFieldErrors(errs);
        setErrorMsg(t("Veuillez compléter les champs requis.", "Please complete the required fields."));
        const firstKey = Object.keys(errs)[0];
        setTimeout(() => {
          const el = document.querySelector('[data-fkey="' + firstKey + '"]');
          if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.focus && el.focus(); }
        }, 50);
        return false;
      }
    }
    if (step === 5) {
      if (!data.preAuthDone) { setErrorMsg(t("Merci d'effectuer la pré-autorisation bancaire avant de continuer.", "Please complete the bank pre-authorization before continuing.")); return false; }
    }
    if (step === 6) {
      if (!data.paymentDone) { setErrorMsg(t("Merci de finaliser le paiement de l'acompte avant de continuer.", "Please finalize the deposit payment before continuing.")); return false; }
    }
    return true;
  };

  // Crée la réservation Cal.com (bloque le créneau) + envoie l'email interne à South Boat.
  // Lit l'état `data` courant. Renvoie true si la réservation a bien été créée.
  const finalizeBooking = async () => {
      if (!data.calStart) {
        setErrorMsg(t("Créneau introuvable. Revenez à l'étape 1 et resélectionnez la date.", "Slot not found. Go back to step 1 and reselect the date."));
        return false;
      }
      const eventKey = data.slot === "day" ? "fullday" : (data.period === "pm" ? "halfday-pm" : "halfday-am");
      const fullName = (data.billing.firstName + " " + data.billing.lastName).trim() || data.billing.email;
      setBookingPending(true); setBookingError("");
      const res = await window.CalAPI.createBooking({
        event: eventKey,
        start: data.calStart,
        name: fullName,
        email: data.billing.email,
        phone: data.billing.phone,
        metadata: {
          boat: boat.name,
          boatId: boat.id,
          slot: data.slot,
          period: data.period,
          adults: data.adults,
          children: data.children,
          crew: data.crew,
          paymentMethod: data.paymentMethod,
        },
      });
      setBookingPending(false);
      if (!res.ok) {
        setBookingError(res.error || t("Impossible de réserver le créneau dans Cal.com.", "Could not book the slot in Cal.com."));
        setErrorMsg(t("Le créneau n'a pas pu être bloqué. Essayez une autre date.", "The slot could not be locked. Try another date."));
        return false;
      }
      // Email interne complet envoyé à South Boat (contact@south-boat.com) pour TOUTE réservation réelle,
      // avec toutes les coordonnées nécessaires au contrat du Jour-J + le justificatif de virement si fourni.
      // On n'envoie pas en mode mock (dev local sans proxy) pour ne pas polluer la boîte mail pendant les tests.
      if (!res.mock) {
        try {
          const slotLabel = data.slot === "day"
            ? "Journée complète"
            : "Demi-journée" + (data.period ? " (" + (data.period === "pm" ? "après-midi" : "matin") + ")" : "");
          const paymentLabels = { cb: "Carte bancaire", creditcard: "Carte bancaire", applepay: "Apple Pay", wero: "Wero", paypal: "PayPal", paybybank: "Pay by Bank", virement: "Virement bancaire" };
          const message = INTERNAL_EMAIL_TEMPLATE.body({
            boatName: boat.name,
            dateLong: fmtLong(data.date, "fr"),
            slot: slotLabel,
            adults: data.adults,
            children: data.children,
            itinerary: selectedItinerary ? selectedItinerary.name : "",
            total: fmtPrice(total),
            deposit: fmtPrice(deposit),
            preAuth: fmtPrice(preAuth),
            paymentMethod: paymentLabels[data.paymentMethod] || data.paymentMethod || "-",
            billing: data.billing,
            permit: data.permit,
            permitDifferent: data.permitDifferent,
            withSkipper: data.crew === "with",
          });
          const hasProof = !!(data.transferProof && data.paymentMethod === "virement");
          const sendInternalEmail = async (withAttachment) => {
            const formData = new FormData();
            formData.append("access_key", "867b6825-3025-4db9-88a7-56b7f25342f8");
            formData.append("subject", `[South Boat] Nouvelle réservation - ${boat.name} - ${fullName}`);
            formData.append("from_name", fullName);
            formData.append("email", data.billing.email);
            formData.append("message", withAttachment ? message : message + "\n\n(Justificatif de virement non joint automatiquement : pièce jointe refusée par le service d'envoi. Le contacter directement pour l'obtenir si besoin.)");
            if (withAttachment && hasProof) {
              formData.append("attachment", data.transferProof, data.transferProof.name);
            }
            const mailRes = await fetch("https://api.web3forms.com/submit", { method: "POST", body: formData });
            const mailBody = await mailRes.json().catch(() => null);
            return mailRes.ok && mailBody && mailBody.success;
          };
          const ok = await sendInternalEmail(true);
          if (!ok) {
            console.warn("[South Boat] Échec de l'envoi de l'email de réservation (avec pièce jointe), nouvelle tentative sans pièce jointe");
            const okRetry = hasProof ? await sendInternalEmail(false) : false;
            if (!okRetry) console.warn("[South Boat] Échec de l'envoi de l'email de réservation à South Boat, même sans pièce jointe");
          }
        } catch (err) { console.warn("[South Boat] Erreur lors de l'envoi de l'email de réservation", err); }
      }
      return true;
  };

  const goNext = async () => {
    if (!validateStep()) return;
    // À l'étape 6 → 7 : on crée la réservation Cal.com + on envoie l'email interne.
    if (step === 6) {
      const ok = await finalizeBooking();
      if (!ok) return;
    }
    // Avec skipper : pas de caution → on passe directement des Coordonnées (4) au Paiement (6).
    setStep((s) => (withSkipper && s === 4 ? 6 : Math.min(7, s + 1))); setErrorMsg(""); setFieldErrors({});
  };
  const goPrev = () => { setErrorMsg(""); setFieldErrors({}); setStep((s) => (withSkipper && s === 6 ? 4 : Math.max(1, s - 1))); };

  // ----- Paiement Mollie : lancement (carte / Apple Pay / Wero) -----
  const startMolliePayment = async () => {
    setMollieError("");
    const methodMap = { cb: "creditcard", applepay: "applepay", wero: "wero" };
    const mMethod = methodMap[data.paymentMethod];
    if (!mMethod) return;
    setMolliePaying(true);
    // On mémorise l'état du tunnel pour le restaurer au retour de Mollie.
    try {
      const snapshot = { ...data, transferProof: null };
      localStorage.setItem("sb_mollie_pending", JSON.stringify({ boatId: boat.id, data: snapshot, ts: Date.now() }));
    } catch (e) {}
    const returnUrl = window.location.origin + window.pageToPath({ name: "booking", id: boat.id }) + "?mollie=return";
    const res = await window.MollieAPI.createPayment({
      amount: deposit,
      method: mMethod,
      boatName: boat.name,
      boatId: boat.id,
      returnUrl: returnUrl,
      reference: ((data.billing.lastName || "") + " " + (data.date || "")).trim(),
    });
    if (res && res.mock) {
      // Aperçu local (sans PHP) : pas de redirection réelle, on simule un paiement réussi.
      setMolliePaying(false);
      setData((d) => ({ ...d, paymentDone: true }));
      return;
    }
    if (!res || !res.ok || !res.checkoutUrl) {
      setMolliePaying(false);
      setMollieError((res && res.error) || t("Impossible de démarrer le paiement. Réessayez.", "Could not start the payment. Please try again."));
      return;
    }
    try { localStorage.setItem("sb_mollie_payment_id", res.paymentId || ""); } catch (e) {}
    window.location.href = res.checkoutUrl;
  };

  // ----- Retour depuis Mollie : restaure le tunnel + vérifie le statut -----
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mollie") !== "return") return;
    let pending = null, pid = "";
    try {
      pending = JSON.parse(localStorage.getItem("sb_mollie_pending") || "null");
      pid = localStorage.getItem("sb_mollie_payment_id") || "";
    } catch (e) {}
    // On nettoie l'URL (retire ?mollie=return) sans recharger la page.
    try { window.history.replaceState({}, "", window.pageToPath({ name: "booking", id: boat.id })); } catch (e) {}
    if (!pending || !pending.data || !pid) return;
    // Restauration de l'état au moment du départ vers Mollie.
    setData((d) => ({ ...d, ...pending.data, transferProof: null }));
    setStep(6);
    setMollieReturn("checking");
    window.MollieAPI.getStatus(pid).then((res) => {
      try {
        localStorage.removeItem("sb_mollie_pending");
        localStorage.removeItem("sb_mollie_payment_id");
      } catch (e) {}
      if (res && res.paid) {
        setData((d) => ({ ...d, paymentDone: true }));
        setMollieReturn("paid");
      } else {
        setMollieReturn("failed");
        setErrorMsg(t("Le paiement n'a pas abouti ou a été annulé. Vous pouvez réessayer.", "The payment did not go through or was canceled. You can try again."));
      }
    });
  }, []);

  // ----- Après un paiement Mollie confirmé : on finalise la réservation puis on passe à la confirmation -----
  useEffect(() => {
    if (mollieReturn === "paid" && data.paymentDone && step === 6 && !bookingPending && !finalizeOnceRef.current) {
      finalizeOnceRef.current = true;
      (async () => {
        const ok = await finalizeBooking();
        if (ok) { setStep(7); setErrorMsg(""); setFieldErrors({}); }
        else { finalizeOnceRef.current = false; } // échec Cal.com : on autorise un nouvel essai manuel
      })();
    }
  }, [mollieReturn, data.paymentDone, step, bookingPending]);

  // Scroll back to top whenever we change step (fixes "Options" not scrolling up)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const setBilling = (k, v) => setData((d) => ({ ...d, billing: { ...d.billing, [k]: v } }));
  const setPermit = (k, v) => setData((d) => ({ ...d, permit: { ...d.permit, [k]: v } }));

  const selectedItinerary = ITINERARIES.find((i) => i.id === data.itinerary);

  const showSidebar = step < 6;

  // Boat picker if no id provided
  if (id === undefined || id === null) {
    return (
      <main className="booking">
        <section className="step-card">
          <h2>{t("Choisissez votre bateau", "Choose your boat")}</h2>
          <div className="grid-3" style={{ marginTop: 16 }}>
            {BOATS.map((b) => (
              <BoatCard key={b.id} boat={b} onClick={() => setPage({ name: "booking", id: b.id })} />
            ))}
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="booking">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "home" } },
        { label: t("Catalogue", "Catalog"), page: { name: "catalog" } },
        { label: boat.name, page: { name: "detail", id: boat.id } },
        { label: t("Réservation", "Booking") },
      ]} />
      <div className="detail-top">
        <button className="back" onClick={() => setPage({ name: "detail", id: boat.id })}>
          <Icon name="arrowL" size={16} /> {t("Retour à la fiche bateau", "Back to boat details")}
        </button>
      </div>

      <div className="booking-grid">
        <div className="booking-main">
          <div className="tunnel-stepper">
            {steps.map((s, i) => {
              const stepNum = s.n;
              const displayNum = i + 1; // numérotation continue même si l'étape 5 est masquée
              const canJump = stepNum < step && stepNum < 6; // peut revenir avant la pré-autorisation
              const cls = "step" + (step > stepNum ? " done" : "") + (step === stepNum ? " active" : "") + (canJump ? " clickable" : "");
              return (
                <button
                  key={i}
                  type="button"
                  className={cls}
                  onClick={canJump ? () => { setErrorMsg(""); setFieldErrors({}); setStep(stepNum); } : undefined}
                  disabled={!canJump}
                  aria-current={step === stepNum ? "step" : undefined}>
                  <span className="step-num">{step > stepNum ? <Icon name="check" size={14} /> : displayNum}</span>
                  <span className="step-label">{s.label}</span>
                </button>
              );
            })}
          </div>

          {step === 1 && (() => {
            const eventKey = data.slot === "day" ? "fullday" : (data.period === "pm" ? "halfday-pm" : "halfday-am");
            const pickerReady = data.slot === "day" || (data.slot === "halfday" && !!data.period);
            return (
              <section className="step-card">
                <h2>{t("Choisissez votre créneau", "Choose your time slot")}</h2>

                <h3 className="sub" style={{ marginTop: 8 }}>{t("Type de créneau", "Slot type")}</h3>
                <div className="seg two" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button
                    type="button"
                    className={"seg-btn" + (data.slot === "halfday" ? " active" : "")}
                    onClick={() => setData({ ...data, slot: "halfday", period: data.period || "am", extras: data.extras.filter((eId) => { const ex = allExtras.find((x) => x.id === eId); return !ex || !ex.slotOnly || ex.slotOnly === "halfday"; }) })}>
                    <strong>{t("Demi-journée", "Half day")}</strong>
                    <span>4h · {fmtPrice(boat.priceHalfDay || Math.round(boat.price * 0.6))}</span>
                  </button>
                  <button
                    type="button"
                    className={"seg-btn" + (data.slot === "day" ? " active" : "")}
                    onClick={() => setData({ ...data, slot: "day", period: "", extras: data.extras.filter((eId) => { const ex = allExtras.find((x) => x.id === eId); return !ex || !ex.slotOnly || ex.slotOnly === "day"; }) })}>
                    <strong>{t("Journée complète", "Full day")}</strong>
                    <span>9h-18h · {fmtPrice(boat.price)}</span>
                  </button>
                </div>

                {data.slot === "halfday" && (
                  <>
                    <h3 className="sub" style={{ marginTop: 16 }}>{t("Horaire de la demi-journée", "Half-day time")}</h3>
                    <div className="seg two" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <button
                        type="button"
                        className={"seg-btn" + (data.period === "am" ? " active" : "")}
                        onClick={() => setData({ ...data, slot: "halfday", period: "am" })}>
                        <strong>{t("Matin", "Morning")}</strong>
                        <span>9h-13h</span>
                      </button>
                      <button
                        type="button"
                        className={"seg-btn" + (data.period === "pm" ? " active" : "")}
                        onClick={() => setData({ ...data, slot: "halfday", period: "pm" })}>
                        <strong>{t("Après-midi", "Afternoon")}</strong>
                        <span>14h-18h</span>
                      </button>
                    </div>
                  </>
                )}

                {pickerReady ? (
                  <>
                    <h3 className="sub" style={{ marginTop: 20 }}>{t("Choisissez votre date", "Choose your date")}</h3>
                    <CalDatePicker
                      eventKey={eventKey}
                      value={data.date}
                      onChange={(iso, startISO) => setData({ ...data, date: iso, calStart: startISO || "", slotConfirmed: true })}
                      t={t}
                    />
                    {data.date && (
                      <div style={{ background: "#f0f7ff", border: "1px solid #cfe2f5", padding: "12px 16px", borderRadius: 4, marginTop: 14, fontSize: 14, color: "#0a2540" }}>
                        <strong>{t("Créneau sélectionné", "Selected slot")} :</strong>{" "}
                        {fmtLong(data.date, t.lang)}
                        {" · "}
                        {data.slot === "day"
                          ? t("Journée complète (9h-18h)", "Full day (9am-6pm)")
                          : data.period === "pm"
                            ? t("Après-midi (14h-18h)", "Afternoon (2pm-6pm)")
                            : t("Matin (9h-13h)", "Morning (9am-1pm)")}
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "12px 16px", borderRadius: 4, marginTop: 16, color: "#3b4a5a", fontSize: 13 }}>
                    {t("Choisissez d'abord le type de créneau (et l'horaire pour une demi-journée) pour afficher les dates disponibles.", "First select the slot type (and time for a half day) to view available dates.")}
                  </div>
                )}
              </section>
            );
          })()}

          {step === 2 && (
            <section className="step-card">
              <h2>{t("Options & participants", "Options & guests")}</h2>

              <h3 className="sub">{t("Options", "Add-ons")}</h3>
              <div className="extras">
                {extras.map((x) => {
                  const enLabelMap = { buoy: "Towed inflatable", wake: "Wakeboard", paddle: "Paddle board", lunch: "Chef-prepared lunch (per person)", snorkel: "Snorkeling gear", "aperitif-halfday": "Gourmet aperitif + drink" };
                  let priceLabel;
                  if (x.onRequest) {
                    priceLabel = t("Sur demande", "On request");
                  } else {
                    priceLabel = "+" + x.price + " €";
                  }
                  const note = x.pricingNote ? t(x.pricingNote, x.pricingNote_en || x.pricingNote) : null;
                  return (
                    <label key={x.id} className={"extra" + (data.extras.includes(x.id) ? " active" : "")}>
                      <input type="checkbox" checked={data.extras.includes(x.id)} onChange={() => toggleExtra(x.id)} />
                      <span className="extra-check"><Icon name="check" size={12} /></span>
                      <span className="extra-label">
                        {t(x.label, enLabelMap[x.id] || x.label)}
                        {note && <span style={{ display: "block", fontSize: 12, color: "#6b7280", marginTop: 2 }}>{note}</span>}
                      </span>
                      <span className="extra-price">{priceLabel}</span>
                    </label>
                  );
                })}
              </div>

              <h3 className="sub">{t("Participants", "Guests")}</h3>
              <div className="participants-row">
                <div className="stepper">
                  <span className="stepper-label">{t("Adultes", "Adults")}</span>
                  <button onClick={() => setData({ ...data, adults: Math.max(1, data.adults - 1) })}><Icon name="minus" size={14} /></button>
                  <span>{data.adults}</span>
                  <button onClick={() => {
                    if (data.adults + data.children < boat.capacity) setData({ ...data, adults: data.adults + 1 });
                  }}><Icon name="plus" size={14} /></button>
                </div>
                <div className="stepper">
                  <span className="stepper-label">{t("Enfants", "Children")}</span>
                  <button onClick={() => setData({ ...data, children: Math.max(0, data.children - 1) })}><Icon name="minus" size={14} /></button>
                  <span>{data.children}</span>
                  <button onClick={() => {
                    if (data.adults + data.children < boat.capacity) setData({ ...data, children: data.children + 1 });
                  }}><Icon name="plus" size={14} /></button>
                </div>
              </div>
              <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "10px 14px", borderRadius: 2, margin: "12px 0", color: "#3b4a5a", fontSize: 13 }}>
                {t(`Les enfants sont sous la responsabilité des adultes. Capacité maximale du bateau : ${boat.capacity} personnes.`, `Children are under the responsibility of accompanying adults. Boat maximum capacity: ${boat.capacity} people.`)}
              </div>

              <h3 className="sub">{t("Skipper", "Skipper")}</h3>
              <div className="seg two">
                <button className={"seg-btn" + (data.crew === "without" ? " active" : "")} onClick={() => setData({ ...data, crew: "without", itinerary: "" })}>
                  <strong>{t("Sans skipper", "Without skipper")}</strong>
                  <span>{t("Permis bateau requis", "Boating license required")}</span>
                </button>
                <button className={"seg-btn" + (data.crew === "with" ? " active" : "")} onClick={() => setData({ ...data, crew: "with", permitDifferent: false })}>
                  <strong>{t("Avec skipper", "With skipper")}</strong>
                  <span>{t("+150 € demi-journée · +200 € journée", "+€150 half day · +€200 full day")}</span>
                </button>
              </div>

              <h3 className="sub">{data.crew === "with" ? t("Itinéraire", "Itinerary") : t("Destinations possibles", "Possible destinations")}</h3>
              <div className="itinerary-list">
                {ITINERARIES.map((it) => {
                  const selectable = data.crew === "with";
                  return (
                    <div key={it.id} style={{ display: "flex", alignItems: "stretch", gap: 8 }}>
                      {selectable ? (
                        <label className={"itinerary-item" + (data.itinerary === it.id ? " active" : "")} style={{ flex: 1 }}>
                          <input
                            type="radio"
                            name="itinerary"
                            checked={data.itinerary === it.id}
                            onChange={() => setData({ ...data, itinerary: it.id })}
                          />
                          <div>
                            <strong>{itName(it, t)}</strong>
                            <span className="muted" style={{ display: "block", fontSize: 13 }}>{itDesc(it, t)}</span>
                          </div>
                        </label>
                      ) : (
                        <div className="itinerary-item" style={{ flex: 1, cursor: "default" }}>
                          <div>
                            <strong>{itName(it, t)}</strong>
                            <span className="muted" style={{ display: "block", fontSize: 13 }}>{itDesc(it, t)}</span>
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setPage({ name: "itinerary", id: it.id })}
                        style={{ whiteSpace: "nowrap", alignSelf: "center", padding: "8px 14px" }}>
                        {t("Plus d'info", "More info")}
                      </button>
                    </div>
                  );
                })}
              </div>

              {data.crew === "without" && (
                <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "10px 14px", borderRadius: 2, color: "#7a1f1f", marginTop: 12, fontSize: 13 }}>
                  {t("Un permis bateau valable est obligatoire. Seul le titulaire du permis sera habilité à conduire le bateau.", "A valid boating license is mandatory. Only the license holder will be allowed to operate the boat.")}
                </div>
              )}
            </section>
          )}

          {step === 3 && (
            <section className="step-card">
              <h2>{t("Récapitulatif", "Summary")}</h2>
              <div className="recap">
                <div className="recap-row" style={{ alignItems: "center" }}>
                  <span>{t("Bateau", "Boat")}</span>
                  <strong style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <img src={window.photoTaille(boat.images[0], 400)} alt={boat.name} loading="lazy" decoding="async" style={{ width: 56, height: 40, objectFit: "cover", borderRadius: 4 }} />
                    {boat.name} <span className="muted" style={{ fontWeight: 400 }}>· {boat.port}</span>
                  </strong>
                </div>
                <div className="recap-row"><span>{t("Date", "Date")}</span><strong>{data.date ? fmtLong(data.date, t.lang) : "-"}</strong></div>
                <div className="recap-row"><span>{t("Créneau", "Time slot")}</span><strong>{labelSlot(data.slot, t)}</strong></div>
                <div className="recap-row"><span>{t("Adultes / Enfants", "Adults / Children")}</span><strong>{data.adults} {t(data.adults > 1 ? "adultes" : "adulte", data.adults > 1 ? "adults" : "adult")}{data.children ? " · " + data.children + " " + t(data.children > 1 ? "enfants" : "enfant", data.children > 1 ? "children" : "child") : ""}</strong></div>
                {data.crew === "with" && selectedItinerary && (
                  <div className="recap-row"><span>{t("Itinéraire", "Itinerary")}</span><strong>{itName(selectedItinerary, t)}</strong></div>
                )}
                <div className="recap-row"><span>{t("Skipper", "Skipper")}</span><strong>{data.crew === "with" ? t(`Inclus (+${skipperCost} €)`, `Included (+€${skipperCost})`) : t("Sans skipper", "Without skipper")}</strong></div>
                <div className="recap-row"><span>{t("Tarif base", "Base price")}</span><strong>{fmtPrice(base)}</strong></div>
                {data.extras.map((eId) => {
                  const ex = extras.find((x) => x.id === eId);
                  if (!ex) return null;
                  const cost = ex.id === "lunch" ? ex.price * (data.adults + data.children) : ex.price;
                  return (
                    <div className="recap-row" key={eId}>
                      <span>{t(ex.label, ({ buoy: "Towed inflatable", wake: "Wakeboard", lunch: "Chef-prepared lunch (per person)", snorkel: "Snorkeling pack (4 people)" })[ex.id] || ex.label)}</span>
                      <strong>+{fmtPrice(cost)}</strong>
                    </div>
                  );
                })}
                <div className="recap-row total"><span>{t("Total", "Total")}</span><strong>{fmtPrice(total)}</strong></div>
                {/* La caution n'entre pas dans le total : simple empreinte CB, et aucune caution avec skipper. */}
                <div className="recap-row" style={{ borderTop: "1px solid var(--line)", marginTop: 6, paddingTop: 12, fontSize: 13 }}>
                  <span>{t("Caution", "Security deposit")}</span>
                  {withSkipper ? (
                    <strong style={{ color: "#1a5a32" }}>{t("Aucune (skipper à bord)", "None (skipper on board)")}</strong>
                  ) : (
                    <strong>{fmtPrice(preAuth)} <span style={{ fontWeight: 400, color: "var(--muted, #5b6b7a)" }}>{t("· empreinte CB, non débitée", "· card hold, not charged")}</span></strong>
                  )}
                </div>
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="step-card">
              <h2>{t("Vos coordonnées", "Your contact info")}</h2>
              <h3 className="sub">{t("Personne qui réserve (facturation)", "Person booking (billing)")}</h3>
              <div className="form-grid">
                <label className="field">
                  <span>{t("Prénom", "First name")}</span>
                  <input data-fkey="billing.firstName" type="text" value={data.billing.firstName} onChange={(e) => setBilling("firstName", e.target.value)} />
                  {fieldErrors["billing.firstName"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.firstName"], "Required")}</small>}
                </label>
                <label className="field">
                  <span>{t("Nom", "Last name")}</span>
                  <input data-fkey="billing.lastName" type="text" value={data.billing.lastName} onChange={(e) => setBilling("lastName", e.target.value)} />
                  {fieldErrors["billing.lastName"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.lastName"], "Required")}</small>}
                </label>
                <label className="field">
                  <span>{t("Date de naissance", "Date of birth")}</span>
                  <input data-fkey="billing.birthdate" type="date" value={data.billing.birthdate} onChange={(e) => setBilling("birthdate", e.target.value)} />
                  <small style={{ color: "var(--muted, #5b6b7a)" }}>{t("Minimum 20 ans.", "Minimum age: 20.")}</small>
                  {fieldErrors["billing.birthdate"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.birthdate"], "Required")}</small>}
                </label>
                <label className="field">
                  <span>{t("Email", "Email")}</span>
                  <input data-fkey="billing.email" type="email" value={data.billing.email} onChange={(e) => setBilling("email", e.target.value)} />
                  {fieldErrors["billing.email"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.email"], fieldErrors["billing.email"] === "Email invalide" ? "Invalid email" : "Required")}</small>}
                </label>
                <label className="field">
                  <span>{t("Téléphone", "Phone")}</span>
                  <input data-fkey="billing.phone" type="tel" value={data.billing.phone} onChange={(e) => setBilling("phone", e.target.value)} />
                  {fieldErrors["billing.phone"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.phone"], "Required")}</small>}
                </label>
                <label className="field full">
                  <span>{t("Adresse postale", "Postal address")}</span>
                  <input data-fkey="billing.address" type="text" value={data.billing.address} onChange={(e) => setBilling("address", e.target.value)} />
                  {fieldErrors["billing.address"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.address"], "Required")}</small>}
                </label>
                {!withSkipper && !data.permitDifferent && (
                  <label className="field full">
                    <span>{t("Numéro de permis bateau", "Boating license number")} {data.crew === "without" ? t("(obligatoire)", "(required)") : t("(si applicable)", "(if applicable)")}</span>
                    <input data-fkey="billing.permitNumber" type="text" value={data.billing.permitNumber || ""} onChange={(e) => setBilling("permitNumber", e.target.value)} />
                    {fieldErrors["billing.permitNumber"] && <small style={{ color: "#c00" }}>{t(fieldErrors["billing.permitNumber"], "Required")}</small>}
                  </label>
                )}
              </div>

              {withSkipper ? (
                <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "10px 14px", borderRadius: 2, marginTop: 16, color: "#3b4a5a", fontSize: 13 }}>
                  {t("Réservation avec skipper : aucun permis bateau ne vous est demandé, c'est notre capitaine qui pilote.", "Booking with a skipper: no boating license is required from you: our captain is at the helm.")}
                </div>
              ) : (
                <label className="field" style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <input type="checkbox" checked={data.permitDifferent} onChange={(e) => setData({ ...data, permitDifferent: e.target.checked })} />
                  <span>{t("Le chef de bord (titulaire du permis) est une autre personne", "The skipper (license holder) is a different person")}</span>
                </label>
              )}

              {!withSkipper && data.permitDifferent && (
                <>
                  <h3 className="sub">{t("Chef de bord (titulaire du permis bateau)", "Skipper (boating license holder)")}</h3>
                  <div className="form-grid">
                    <label className="field">
                      <span>{t("Prénom", "First name")}</span>
                      <input data-fkey="permit.firstName" type="text" value={data.permit.firstName} onChange={(e) => setPermit("firstName", e.target.value)} />
                      {fieldErrors["permit.firstName"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.firstName"], "Required")}</small>}
                    </label>
                    <label className="field">
                      <span>{t("Nom", "Last name")}</span>
                      <input data-fkey="permit.lastName" type="text" value={data.permit.lastName} onChange={(e) => setPermit("lastName", e.target.value)} />
                      {fieldErrors["permit.lastName"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.lastName"], "Required")}</small>}
                    </label>
                    <label className="field">
                      <span>{t("Date de naissance", "Date of birth")}</span>
                      <input data-fkey="permit.birthdate" type="date" value={data.permit.birthdate} onChange={(e) => setPermit("birthdate", e.target.value)} />
                      {fieldErrors["permit.birthdate"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.birthdate"], "Required")}</small>}
                    </label>
                    <label className="field">
                      <span>{t("Email", "Email")}</span>
                      <input data-fkey="permit.email" type="email" value={data.permit.email} onChange={(e) => setPermit("email", e.target.value)} />
                      {fieldErrors["permit.email"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.email"], fieldErrors["permit.email"] === "Email invalide" ? "Invalid email" : "Required")}</small>}
                    </label>
                    <label className="field">
                      <span>{t("Téléphone", "Phone")}</span>
                      <input data-fkey="permit.phone" type="tel" value={data.permit.phone} onChange={(e) => setPermit("phone", e.target.value)} />
                      {fieldErrors["permit.phone"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.phone"], "Required")}</small>}
                    </label>
                    <label className="field full">
                      <span>{t("Adresse", "Address")}</span>
                      <input data-fkey="permit.address" type="text" value={data.permit.address} onChange={(e) => setPermit("address", e.target.value)} />
                      {fieldErrors["permit.address"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.address"], "Required")}</small>}
                    </label>
                    <label className="field full">
                      <span>{t("Numéro de permis bateau", "Boating license number")}</span>
                      <input data-fkey="permit.permitNumber" type="text" value={data.permit.permitNumber} onChange={(e) => setPermit("permitNumber", e.target.value)} />
                      {fieldErrors["permit.permitNumber"] && <small style={{ color: "#c00" }}>{t(fieldErrors["permit.permitNumber"], "Required")}</small>}
                    </label>
                  </div>
                </>
              )}
            </section>
          )}

          {step === 5 && (
            <section className="step-card">
              <h2>{t("Pré-autorisation bancaire", "Bank pre-authorization")}</h2>
              <p className="lead">
                {t(<>Avant le paiement de l'acompte, nous procédons à une <strong>pré-autorisation bancaire de {fmtPrice(preAuth)}</strong> via notre partenaire Swikly.
                Aucun montant n'est débité : il s'agit d'une simple empreinte CB qui sert de caution.</>,
                <>Before paying the deposit, we proceed with a <strong>bank pre-authorization of {fmtPrice(preAuth)}</strong> via our partner Swikly.
                No amount is charged: it is simply a card hold acting as a security deposit.</>)}
              </p>
              <div className="pay-card" style={{ border: "1px solid #e5e7eb", borderRadius: 5, padding: 22, marginTop: 18, background: "var(--surface-2, #f4f8fb)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <Icon name="shield" size={20} />
                  <h3 style={{ margin: 0 }}>{t("Caution Swikly", "Swikly security deposit")}</h3>
                </div>
                <p style={{ fontSize: 32, fontWeight: 700, margin: "8px 0" }}>{fmtPrice(preAuth)}</p>
                <p className="muted" style={{ fontSize: 13, marginBottom: 16 }}>
                  {t("Empreinte CB sécurisée : libérée automatiquement après la location si aucun dommage n'est constaté.", "Secure card hold: automatically released after the rental if no damage is reported.")}
                </p>
                <a
                  href="https://v2.swik.link/REpq148"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-block"
                  onClick={() => {
                    setData((d) => ({ ...d, preAuthDone: true }));
                  }}>
                  {t("Pré-autorisation bancaire (Swikly)", "Bank pre-authorization (Swikly)")}
                </a>
              </div>
              {data.preAuthDone && (
                <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "14px 16px", borderRadius: 2, marginTop: 18, fontSize: 14, color: "#1a3a52" }}>
                  {t("Pré-autorisation effectuée avec succès. Vous pouvez passer au paiement de l'acompte.", "Pre-authorization successful. You can now proceed to the deposit payment.")}
                </div>
              )}
            </section>
          )}

          {step === 6 && (
            <section className="step-card">
              <h2>{t("Paiement de l'acompte", "Deposit payment")}</h2>
              <p className="lead" style={{ color: "var(--muted, #5b6b7a)" }}>
                {t("Montant à régler", "Amount to pay")} : <strong style={{ color: "var(--ink)" }}>{fmtPrice(deposit)}</strong>. {t("Sélectionnez le moyen de paiement de votre choix.", "Choose your preferred payment method.")}
              </p>

              <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "12px 14px", borderRadius: 2, marginTop: 8, marginBottom: 22, fontSize: 13, color: "#3b4a5a" }}>
                {t("Paiement 100 % sécurisé via Mollie. Choisissez votre moyen de paiement.", "100% secure payment via Mollie. Choose your payment method.")}
              </div>

              <div className="pay-methods" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {[
                  { id: "cb", label: t("Carte bancaire", "Credit card"), logo: <PayLogo brand="cb" /> },
                  { id: "applepay", label: "Apple Pay", logo: <PayLogo brand="applepay" /> },
                  { id: "wero", label: "Wero", logo: <PayLogo brand="wero" /> },
                  { id: "virement", label: t("Virement bancaire", "Bank transfer"), logo: <PayLogo brand="virement" /> },
                ].map((m) => {
                  const enabled = true;
                  const active = data.paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!enabled}
                      onClick={() => enabled && setData((d) => ({ ...d, paymentMethod: m.id }))}
                      title={!enabled ? t("Bientôt disponible", "Coming soon") : undefined}
                      style={{
                        border: active ? "1.5px solid var(--ink, #0a2540)" : "1px solid #e5e7eb",
                        borderRadius: 4,
                        padding: "16px 18px",
                        background: active ? "#f7f9fb" : "#fff",
                        textAlign: "left",
                        cursor: enabled ? "pointer" : "not-allowed",
                        fontSize: 14,
                        fontWeight: active ? 600 : 500,
                        color: "var(--ink, #0a2540)",
                        opacity: enabled ? 1 : 0.45,
                        transition: "border-color .15s, background .15s",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                      }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {m.logo}
                        <span>{m.label}</span>
                      </span>
                      <span style={{
                        width: 16, height: 16, borderRadius: "50%",
                        border: active ? "5px solid var(--ink, #0a2540)" : "1.5px solid #cbd5e0",
                        flexShrink: 0,
                      }} />
                    </button>
                  );
                })}
              </div>

              {data.paymentMethod && data.paymentMethod !== "virement" && (
                <div style={{ border: "1px solid #e5e7eb", borderRadius: 4, padding: 22, marginTop: 22, background: "#fff" }}>
                  <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6, color: "var(--muted, #5b6b7a)", marginBottom: 8 }}>
                    {t("Récapitulatif", "Summary")}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
                    <span style={{ fontSize: 14 }}>{({ cb: t("Carte bancaire", "Credit card"), applepay: "Apple Pay", wero: "Wero" })[data.paymentMethod]}</span>
                    <strong style={{ fontSize: 22 }}>{fmtPrice(deposit)}</strong>
                  </div>

                  {mollieError && (
                    <div style={{ background: "#fef3f2", border: "1px solid #fecdca", color: "#b42318", borderRadius: 4, padding: "10px 12px", fontSize: 13, marginBottom: 14 }}>
                      {mollieError}
                    </div>
                  )}

                  {mollieReturn === "checking" ? (
                    <div style={{ textAlign: "center", padding: "10px 0", fontSize: 14, color: "var(--muted, #5b6b7a)" }}>
                      {t("Vérification du paiement en cours…", "Verifying payment…")}
                    </div>
                  ) : data.paymentDone ? (
                    <div style={{ background: "#ecfdf3", border: "1px solid #a6f4c5", color: "#067647", borderRadius: 4, padding: "12px 14px", fontSize: 14, fontWeight: 600, textAlign: "center" }}>
                      {t("Paiement confirmé", "Payment confirmed")} ✓
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-block"
                        disabled={molliePaying}
                        onClick={startMolliePayment}>
                        {molliePaying ? t("Redirection en cours…", "Redirecting…") : t("Payer maintenant", "Pay now")}
                      </button>
                      <p style={{ fontSize: 12, color: "var(--muted, #5b6b7a)", marginTop: 10, marginBottom: 0, textAlign: "center" }}>
                        {t("Vous serez redirigé vers la page de paiement sécurisée Mollie.", "You will be redirected to Mollie's secure payment page.")}
                      </p>
                    </>
                  )}
                </div>
              )}

              {data.paymentMethod === "virement" && (
                <div style={{ border: "1px solid #e5e7eb", borderRadius: 4, padding: 22, marginTop: 22, background: "#fff" }}>
                  <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6, color: "var(--muted, #5b6b7a)", marginBottom: 12 }}>
                    {t("Coordonnées bancaires", "Bank details")}
                  </div>
                  <p style={{ fontSize: 14, marginTop: 0, marginBottom: 16, color: "#3b4a5a" }}>
                    {t(<>Effectuez un virement de <strong>{fmtPrice(deposit)}</strong> sur notre compte. Votre réservation sera confirmée dès réception du virement (2 à 3 jours ouvrés).</>,
                       <>Send a bank transfer of <strong>{fmtPrice(deposit)}</strong> to our account. Your booking will be confirmed once the transfer is received (2 to 3 business days).</>)}
                  </p>
                  <div style={{ background: "#fafbfc", padding: "16px 18px", borderRadius: 4, fontSize: 13, border: "1px solid #eef1f4", display: "grid", gap: 10 }}>
                    {[
                      [t("Bénéficiaire", "Account holder"), "South Boat", false],
                      [t("Adresse", "Address"), "4 Rue des Grillons, 06130 Grasse, France", false],
                      ["IBAN", "FR76 1695 8000 0145 8029 0135 156", true],
                      ["BIC / SWIFT", "QNTOFRP1XXX", true],
                      [t("Banque", "Bank"), "Qonto", false],
                      [t("Référence", "Reference"), `RESA-${boat.name.toUpperCase()}-${(data.date || "").replace(/-/g, "")}`, true],
                    ].map(([k, v, mono], i) => (
                      <div key={i} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ color: "var(--muted, #5b6b7a)", fontSize: 11.5, textTransform: "uppercase", letterSpacing: 0.4 }}>{k}</span>
                        <strong style={{ fontFamily: mono ? "ui-monospace, monospace" : "inherit", wordBreak: "break-all", fontSize: 13 }}>{v}</strong>
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: 11.5, color: "var(--muted, #5b6b7a)", marginTop: 10, marginBottom: 0, lineHeight: 1.5 }}>
                    {t(<>Pour un virement SWIFT international, la banque émettrice peut demander le BIC partenaire : <strong>TRWIBEB3XXX</strong>.</>,
                       <>For an international SWIFT transfer, the sending bank may request the partner BIC: <strong>TRWIBEB3XXX</strong>.</>)}
                  </p>
                  <button
                    className="btn btn-primary btn-block"
                    style={{ marginTop: 16 }}
                    onClick={() => setData((d) => ({ ...d, paymentDone: true }))}>
                    {t("J'ai effectué le virement", "I've made the transfer")}
                  </button>

                  {data.paymentDone && (
                    <div style={{ marginTop: 18, paddingTop: 18, borderTop: "1px solid #eef1f4" }}>
                      <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6, color: "var(--muted, #5b6b7a)", marginBottom: 10 }}>
                        {t("Preuve de virement (obligatoire)", "Proof of transfer (required)")}
                      </div>
                      <p style={{ fontSize: 13, color: "#3b4a5a", marginTop: 0, marginBottom: 12 }}>
                        {t("Joignez une capture d'écran ou un PDF de votre virement pour finaliser votre réservation.",
                           "Attach a screenshot or PDF of your transfer to finalize your booking.")}
                      </p>
                      <label
                        htmlFor="transfer-proof-input"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          border: "1px dashed " + (data.transferProof ? "#1a5a32" : "#cbd5e0"),
                          background: data.transferProof ? "#f0f8f3" : "#fafbfc",
                          borderRadius: 4,
                          padding: "14px 16px",
                          cursor: "pointer",
                          fontSize: 13,
                        }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                          <Icon name={data.transferProof ? "check" : "plus"} size={16} />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {data.transferProof
                              ? data.transferProof.name
                              : t("Choisir un fichier (JPG, PNG, PDF)", "Choose a file (JPG, PNG, PDF)")}
                          </span>
                        </span>
                        {data.transferProof && (
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); setData((d) => ({ ...d, transferProof: null })); }}
                            style={{ background: "none", border: "none", color: "var(--muted, #5b6b7a)", cursor: "pointer", fontSize: 13, padding: 4 }}>
                            {t("Retirer", "Remove")}
                          </button>
                        )}
                      </label>
                      <input
                        id="transfer-proof-input"
                        type="file"
                        accept="image/jpeg,image/png,image/heic,application/pdf"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const f = e.target.files && e.target.files[0];
                          if (f) setData((d) => ({ ...d, transferProof: f }));
                        }}
                      />
                      {data.transferProof && (
                        <p style={{ fontSize: 12, color: "var(--muted, #5b6b7a)", marginTop: 8, marginBottom: 0 }}>
                          {t("Fichier prêt à être joint à votre confirmation.", "File ready to be attached to your confirmation.")}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {data.paymentDone && (
                <div style={{ background: "#fafbfc", border: "1px solid #e5e7eb", padding: "14px 16px", borderRadius: 2, marginTop: 18, fontSize: 14, color: "#1a3a52" }}>
                  {data.paymentMethod === "virement"
                    ? t("Virement enregistré. Vous recevrez votre confirmation de réservation dès réception du virement (2 à 3 jours ouvrés).", "Transfer registered. You will receive your booking confirmation as soon as the transfer is received (2 to 3 business days).")
                    : t("Paiement enregistré avec succès. Vous pouvez valider votre réservation.", "Payment registered successfully. You can now confirm your booking.")}
                </div>
              )}
            </section>
          )}

          {step === 7 && (
            <section className="step-card success">
              <div className="success-icon"><Icon name="check" size={28} /></div>
              <h2>{t("Réservation confirmée", "Booking confirmed")}</h2>
              <p className="lead">{t("Un email de confirmation a été envoyé à", "A confirmation email has been sent to")} <strong>{data.billing.email || t("votre adresse", "your address")}</strong>.</p>

              <div style={{ background: "#fdf2f2", border: "1px solid #f1c6c6", padding: "14px 18px", borderRadius: 4, margin: "20px 0", color: "#5a1a1a", fontSize: 14, lineHeight: 1.55 }}>
                <strong style={{ display: "block", marginBottom: 6 }}>{t("Important", "Important")}</strong>
                <p style={{ margin: 0 }}>
                  {withSkipper
                    ? t(
                        "Afin de garantir votre sécurité et de respecter les exigences de notre assurance, la présentation d'une pièce d'identité en cours de validité de la personne ayant réservé sur le site est obligatoire avant l'embarquement. Aucun permis bateau ne vous est demandé : c'est notre skipper qui pilote.",
                        "To ensure your safety and meet our insurer's requirements, the booking holder must present a valid ID before boarding. No boating license is required from you: our skipper is at the helm."
                      )
                    : t(
                        "Afin de garantir votre sécurité et de respecter les exigences de notre assurance, la présentation d'une pièce d'identité et du permis bateau en cours de validité de la personne ayant réservé sur le site est obligatoire avant toute prise en charge du bateau.",
                        "To ensure your safety and meet our insurer's requirements, the booking holder must present a valid ID and a valid boating license before taking charge of the boat."
                      )}
                </p>
                <p style={{ margin: "8px 0 0 0" }}>
                  {t(
                    "En l'absence de ces documents, la location ne pourra être effectuée et sera annulée.",
                    "Without these documents, the rental cannot proceed and will be cancelled."
                  )}
                </p>
              </div>

              <div className="recap">
                <div className="recap-row"><span>{t("Bateau", "Boat")}</span><strong>{boat.name}</strong></div>
                <div className="recap-row"><span>{t("Date", "Date")}</span><strong>{data.date ? fmtLong(data.date, t.lang) : "-"}</strong></div>
                <div className="recap-row"><span>{t("Créneau", "Time slot")}</span><strong>{labelSlot(data.slot, t)}</strong></div>
                <div className="recap-row"><span>{t("Participants", "Guests")}</span><strong>{data.adults} {t(data.adults > 1 ? "adultes" : "adulte", data.adults > 1 ? "adults" : "adult")}{data.children ? " · " + data.children + " " + t(data.children > 1 ? "enfants" : "enfant", data.children > 1 ? "children" : "child") : ""}</strong></div>
                {selectedItinerary && <div className="recap-row"><span>{t("Itinéraire", "Itinerary")}</span><strong>{itName(selectedItinerary, t)}</strong></div>}
                <div className="recap-row"><span>{t("Acompte payé", "Deposit paid")}</span><strong>{fmtPrice(deposit)}</strong></div>
                <div className="recap-row"><span>{t("Reste à payer le Jour-J", "Balance due on the day")}</span><strong>{fmtPrice(Math.max(0, total - deposit))}</strong></div>
                <div className="recap-row total"><span>{t("Total", "Total")}</span><strong>{fmtPrice(total)}</strong></div>
              </div>

              {/* Mail client + mail interne envoyés en arrière-plan à contact@south-boat.com — aperçu non affiché au client.
                  Les templates EMAIL_TEMPLATE et INTERNAL_EMAIL_TEMPLATE sont utilisés côté backend lorsqu'il sera branché. */}

              <button className="btn btn-primary btn-block" style={{ marginTop: 18 }} onClick={() => setPage({ name: "home" })}>{t("Retour à l'accueil", "Back to home")}</button>
            </section>
          )}

          {step < 7 && (() => {
            // Le bouton suivant est désactivé tant que tous les champs requis de l'étape ne sont pas remplis
            const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const isStr = (v) => v && String(v).trim().length > 0;
            let stepIncomplete = false;
            if (step === 1) {
              stepIncomplete = !data.slot || (data.slot === "halfday" && !data.period) || !data.date || !data.slotConfirmed;
            } else if (step === 2) {
              stepIncomplete = data.adults < 1 || (data.adults + data.children > boat.capacity) || (data.crew === "with" && !data.itinerary);
            } else if (step === 4) {
              const billingOk = ["firstName", "lastName", "birthdate", "email", "phone", "address"].every((k) => isStr(data.billing[k])) && emailRe.test(data.billing.email || "");
              const permitNumOk = withSkipper || data.permitDifferent || data.crew !== "without" || isStr(data.billing.permitNumber);
              const permitOk = withSkipper || !data.permitDifferent || (
                ["firstName", "lastName", "birthdate", "email", "phone", "address", "permitNumber"].every((k) => isStr(data.permit[k])) &&
                emailRe.test(data.permit.email || "")
              );
              stepIncomplete = !billingOk || !permitNumOk || !permitOk;
            }
            const nextDisabled =
              stepIncomplete ||
              bookingPending ||
              (step === 5 && !data.preAuthDone) ||
              (step === 6 && (!data.paymentDone || (data.paymentMethod === "virement" && !data.transferProof)));
            return (
              <div className="step-actions" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
                <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
                  <button className="btn btn-outline" onClick={goPrev} disabled={step === 1}>{t("Précédent", "Previous")}</button>
                  <button
                    className="btn btn-primary"
                    onClick={goNext}
                    disabled={nextDisabled}
                    style={nextDisabled ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                    title={nextDisabled
                      ? (step === 5
                          ? t("Effectuez d'abord la pré-autorisation bancaire.", "Complete the bank pre-authorization first.")
                          : step === 6
                            ? t("Finalisez le paiement avant de continuer.", "Finalize the payment before continuing.")
                            : t("Veuillez compléter les champs requis.", "Please complete the required fields."))
                      : undefined}>
                    {step === 6 && bookingPending
                      ? t("Réservation du créneau…", "Locking the slot…")
                      : (step === 3 ? t("Réserver", "Book") : step === 4 ? (withSkipper ? t("Aller au paiement", "Go to payment") : t("Aller à la caution", "Go to deposit hold")) : step === 5 ? t("Aller au paiement", "Go to payment") : step === 6 ? t("Valider la réservation", "Confirm booking") : t("Continuer", "Continue"))} <Icon name="arrow" size={16} />
                  </button>
                </div>
                {errorMsg && <p style={{ color: "#c00", margin: 0, textAlign: "right" }}>{errorMsg}</p>}
                {bookingError && <p style={{ color: "#c00", margin: 0, textAlign: "right", fontSize: 12 }}>Cal.com : {bookingError}</p>}
              </div>
            );
          })()}
        </div>

        {showSidebar && (
          <aside className="booking-summary">
            <img src={boat.images[0]} alt={`${boat.name} - ${t("Location bateau Mandelieu", "Boat rental Mandelieu")}`} className="bs-img" loading="lazy" decoding="async" />
            <h3>{boat.name}</h3>
            <p className="muted">{t(boat.type, ({ "Day cruiser": "Day cruiser", "Open premium": "Open premium", "Familial": "Family" })[boat.type] || boat.type)} · {boat.port}</p>
            <div className="bs-line">
              <span>{t("Date", "Date")}</span>
              <strong>{data.date ? fmtLong(data.date, t.lang) : "-"}</strong>
            </div>
            <div className="bs-line">
              <span>{t("Créneau", "Time slot")}</span>
              <strong>{labelSlot(data.slot, t)}</strong>
            </div>
            <div className="bs-line">
              <span>{t("Adultes / Enfants", "Adults / Children")}</span>
              <strong>{data.adults} / {data.children}</strong>
            </div>
            {data.crew === "with" && selectedItinerary && (
              <div className="bs-line">
                <span>{t("Itinéraire", "Itinerary")}</span>
                <strong>{itName(selectedItinerary, t)}</strong>
              </div>
            )}
            {data.extras.length > 0 && (
              <div className="bs-line">
                <span>{t("Options", "Add-ons")}</span>
                <strong>{data.extras.length}</strong>
              </div>
            )}
            <div className="bs-divider" />
            <div className="bs-total">
              <span>{t("Total estimé", "Estimated total")}</span>
              <strong>{fmtPrice(total)}</strong>
            </div>
            <p className="bs-note">{t("Annulation gratuite jusqu'à 7 jours avant le départ.", "Free cancellation up to 7 days before departure.")}</p>
          </aside>
        )}
      </div>
      <Footer />
    </main>
  );
}

const fmtLong = (s, lang) => {
  if (!s) return "-";
  const [y, m, day] = s.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
};
const labelSlot = (s, t) => {
  if (!t) return ({ day: "Journée complète", halfday: "Demi-journée" })[s] || "-";
  return s === "day" ? t("Journée complète", "Full day") : s === "halfday" ? t("Demi-journée", "Half day") : "-";
};

// ============ CALENDAR ============
function Calendar({ selected, onSelect }) {
  const t = window.useT();
  const [view, setView] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const today = new Date();today.setHours(0, 0, 0, 0);
  const first = new Date(view.y, view.m, 1);
  const last = new Date(view.y, view.m + 1, 0);
  const startOff = (first.getDay() + 6) % 7;
  const days = [];
  for (let i = 0; i < startOff; i++) days.push(null);
  for (let i = 1; i <= last.getDate(); i++) days.push(new Date(view.y, view.m, i));

  const monthName = first.toLocaleDateString(t.lang === "en" ? "en-GB" : "fr-FR", { month: "long", year: "numeric" });
  const dows = t.lang === "en" ? ["M", "T", "W", "T", "F", "S", "S"] : ["L", "M", "M", "J", "V", "S", "D"];

  // randomly mark some as unavailable for realism
  const unavailable = useMemo(() => {
    const set = new Set();
    [3, 4, 12, 18, 19].forEach((d) => set.add(`${view.y}-${view.m}-${d}`));
    return set;
  }, [view]);

  return (
    <div className="cal">
      <div className="cal-head">
        <button onClick={() => setView({ y: view.m === 0 ? view.y - 1 : view.y, m: (view.m + 11) % 12 })}><Icon name="arrowL" size={16} /></button>
        <h4>{monthName}</h4>
        <button onClick={() => setView({ y: view.m === 11 ? view.y + 1 : view.y, m: (view.m + 1) % 12 })}><Icon name="arrow" size={16} /></button>
      </div>
      <div className="cal-grid">
        {dows.map((d, i) => <span key={i} className="cal-dow">{d}</span>)}
        {days.map((d, i) => {
          if (!d) return <span key={i} className="cal-cell empty" />;
          const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const isPast = d < today;
          const isUnav = unavailable.has(`${view.y}-${view.m}-${d.getDate()}`);
          const isSel = selected === iso;
          const cls = "cal-cell" + (isSel ? " selected" : "") + (isPast || isUnav ? " disabled" : "");
          return (
            <button key={i} className={cls} disabled={isPast || isUnav} onClick={() => onSelect(iso)}>
              {d.getDate()}
            </button>);

        })}
      </div>
      <div className="cal-legend">
        <span className="lg"><i className="lg-dot avail" /> {t("Disponible", "Available")}</span>
        <span className="lg"><i className="lg-dot unav" /> {t("Réservé", "Booked")}</span>
        <span className="lg"><i className="lg-dot sel" /> {t("Votre choix", "Your choice")}</span>
      </div>
    </div>);

}

// ============ ABOUT ============
function AboutPage({ setPage }) {
  const t = window.useT();
  return (
    <main className="about-v2">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "accueil" } },
        { label: t("À propos", "About") },
      ]} />

      {/* HERO */}
      <section className="ab-hero">
        <div className="ab-hero-text">
          <p className="eyebrow">{t("Notre maison", "Our house")}</p>
          <h1>{t(<>Le sur-mesure,<br />au rythme de la mer.</>, <>Bespoke service,<br />paced by the sea.</>)}</h1>
          <p className="lead">{t("South Boat est née sur les pontons de Mandelieu-la-Napoule. Nous sélectionnons à la main des bateaux familiaux entretenus avec soin, et accompagnons chacun de nos clients comme un proche.", "South Boat was born on the docks of Mandelieu-la-Napoule. We hand-pick family boats maintained with care, and treat every guest like a close friend.")}</p>
          <div className="ab-hero-cta">
            <button className="btn btn-primary" onClick={() => setPage({ name: "catalog" })}>{t("Découvrir la flotte", "Discover the fleet")}</button>
            <button className="btn btn-outline" onClick={() => setPage({ name: "contact" })}>{t("Nous rencontrer", "Meet us")}</button>
          </div>
        </div>
        <div className="ab-hero-art">
          <div className="ab-img main">
            <img src={asset("images/drone/baie-mandelieu-drone-coucher-soleil.jpg")} alt={t("Le port de La Napoule et la baie de Mandelieu au coucher du soleil, vus du ciel", "The La Napoule marina and the bay of Mandelieu at sunset, seen from above")} fetchpriority="high" decoding="async" />
          </div>
          <div className="ab-img stack">
            <img src={asset("images/drone/bateau-mouillage-coucher-soleil-theoule.jpg")} alt={t("Le bateau South Boat au mouillage au large de Théoule-sur-Mer, au coucher du soleil", "The South Boat boat at anchor off Théoule-sur-Mer at sunset")} loading="lazy" decoding="async" />
          </div>
          <div className="ab-badge">
            <strong>Mandelieu-la-Napoule</strong>
            <span>{t("Port de départ", "Departure port")}</span>
          </div>
        </div>
      </section>

      {/* STORY */}
      <section className="ab-story">
        <div className="ab-story-head">
          <p className="eyebrow">{t("Notre histoire", "Our story")}</p>
          <h2>{t("Une amitié devenue aventure entrepreneuriale.", "A friendship that became an entrepreneurial adventure.")}</h2>
        </div>
        <div className="ab-timeline">
          <div className="ab-step">
            <span className="ab-year">01</span>
            <h3>{t("Une amitié, une passion commune", "A friendship, a shared passion")}</h3>
            <p>{t("Tout a commencé par une amitié et une passion partagée pour l'aventure, la mer et les découvertes.", "It all started with a friendship and a shared passion for adventure, the sea and discovery.")}</p>
          </div>
          <div className="ab-step">
            <span className="ab-year">02</span>
            <h3>{t("Des années à explorer notre littoral", "Years spent exploring our coastline")}</h3>
            <p>{t("Pendant des années, nous avons parcouru les criques, les plages et les plus beaux coins de notre région, à la recherche de nouvelles aventures.", "For years, we sailed through coves, beaches and the most beautiful spots of our region, always looking for new adventures.")}</p>
          </div>
          <div className="ab-step">
            <span className="ab-year">03</span>
            <h3>{t("Une idée qui s'impose naturellement", "An idea that came naturally")}</h3>
            <p>{t("Au fil de nos escapades, une évidence est née : partager cette passion et faire découvrir ces lieux exceptionnels au plus grand nombre.", "Along our escapades, it became obvious: share this passion and let others discover these exceptional places.")}</p>
          </div>
          <div className="ab-step">
            <span className="ab-year">04</span>
            <h3>{t("Le lancement de notre aventure entrepreneuriale", "Launching our entrepreneurial adventure")}</h3>
            <p>{t("Portés par la confiance, l'amitié et l'envie d'entreprendre ensemble, nous avons créé notre société de location de bateaux.", "Driven by trust, friendship and the desire to build something together, we created our boat rental company.")}</p>
          </div>
          <div className="ab-step">
            <span className="ab-year">05</span>
            <h3>{t("Aujourd'hui, bien plus que de la location", "Today, much more than rental")}</h3>
            <p>{t("Nous partageons notre expérience à travers un accompagnement personnalisé, des conseils, des services d'entretien et une exigence constante en matière de qualité, de confort et de sécurité.", "We share our experience through personalized support, advice, maintenance services and a constant focus on quality, comfort and safety.")}</p>
          </div>
        </div>
        <div className="ab-story-cta" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn btn-primary" onClick={() => setPage({ name: "capsud-article", id: "cap-sur-histoire-south-boat" })}>
            {t("Cap sur notre histoire", "Set sail on our story")} <Icon name="arrow" size={16} />
          </button>
          <a href="https://www.instagram.com/south_boat_/" target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Icon name="instagram" size={16} /> {t("Suivez nos aventures sur Instagram", "Follow our adventures on Instagram")}
          </a>
        </div>

        <div className="ab-contact-quick" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 18, paddingTop: 18, borderTop: "1px solid var(--line)" }}>
          <span style={{ fontSize: 14, color: "var(--muted, #6b7280)", marginRight: 4 }}>{t("Nous joindre directement", "Reach us directly")} :</span>
          <a href="tel:+33634491621" className="btn btn-outline" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Icon name="phone" size={16} /> Maxim · 06 34 49 16 21
          </a>
          <a href="tel:+33786237848" className="btn btn-outline" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Icon name="phone" size={16} /> Vincent · 07 86 23 78 48
          </a>
        </div>
      </section>

      {/* PILLARS */}
      <section className="ab-pillars">
        <div className="ab-pillars-head">
          <p className="eyebrow">{t("Notre engagement", "Our commitment")}</p>
          <h2>{t("Trois principes, jamais négociés.", "Three principles, never compromised.")}</h2>
        </div>
        <div className="ab-pillars-grid">
          <article className="ab-pillar">
            <span className="ab-num">01</span>
            <h3>{t("L'humain avant tout", "People first")}</h3>
            <p>{t("Une relation fondée sur la confiance, l'écoute et l'accompagnement personnalisé. Chaque client doit être accueilli avec attention, conseillé avec sincérité et accompagné du premier contact jusqu'au retour au port. Nous croyons qu'une belle expérience commence avant même de monter à bord.", "A relationship built on trust, listening and personalized support. Every client is welcomed with care, advised honestly and accompanied from the first contact to the return to port. We believe a great experience starts before you even step on board.")}</p>
            <span className="ab-tag">{t("Confiance", "Trust")}</span>
          </article>
          <article className="ab-pillar">
            <span className="ab-num">02</span>
            <h3>{t("La sécurité et l'excellence sans compromis", "Safety and excellence, no compromise")}</h3>
            <p>{t("Des bateaux rigoureusement entretenus, des équipements vérifiés et une attention constante portée à la sécurité, au confort et à la qualité du service. La sérénité de nos clients repose sur des standards élevés que nous nous imposons chaque jour.", "Rigorously maintained boats, checked equipment and constant attention to safety, comfort and service quality. Our clients' peace of mind relies on the high standards we set ourselves every day.")}</p>
            <span className="ab-tag">{t("Exigence", "Standards")}</span>
          </article>
          <article className="ab-pillar">
            <span className="ab-num">03</span>
            <h3>{t("L'esprit d'aventure et de découverte", "The spirit of adventure and discovery")}</h3>
            <p>{t("La passion de la mer, des paysages et des expériences authentiques est au cœur de notre projet. Nous souhaitons partager cet amour du littoral, de la navigation et des découvertes qui rendent chaque sortie unique.", "Passion for the sea, the landscapes and authentic experiences is at the heart of our project. We want to share this love of the coast, navigation and discoveries that make every outing unique.")}</p>
            <span className="ab-tag">{t("Aventure", "Adventure")}</span>
          </article>
        </div>
      </section>

      {/* CTA */}
      <section className="ab-cta">
        <div className="ab-cta-inner">
          <div>
            <h2>{t("Une question, une envie de large ?", "A question, a longing for the open sea?")}</h2>
            <p>{t("Notre équipe vous répond du lundi au dimanche, de 8h à 19h. Conseil gratuit, sans engagement.", "Our team is available Monday to Sunday, 8am to 7pm. Free advice, no commitment.")}</p>
          </div>
          <div className="ab-cta-actions">
            <button className="btn btn-primary" onClick={() => setPage({ name: "catalog" })}>{t("Réserver un bateau", "Book a boat")}</button>
            <button className="btn btn-outline" onClick={() => setPage({ name: "contact" })}>{t("Parler à un conseiller", "Talk to an advisor")}</button>
          </div>
        </div>
      </section>

      <Footer />
    </main>);
}

// ============ CONTACT ============
function ContactPage({ setPage }) {
  const t = window.useT();
  const [sent, setSent] = useState(false);
  return (
    <main className="contact">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "accueil" } },
        { label: t("Contact", "Contact") },
      ]} />
      <section className="contact-grid">
        <div className="contact-info">
          <p className="eyebrow">{t("Contact", "Contact")}</p>
          <h1>{t("Parlons de votre journée en mer.", "Let's plan your day at sea.")}</h1>
          <p className="lead">{t("Nous vous répondons du lundi au dimanche, de 8h à 19h.", "We reply Monday to Sunday, 8am to 7pm.")}</p>
          <ul className="contact-list">
            <li><Icon name="phone" /> <div><strong><a href="tel:+33634491621" style={{ color: "inherit", textDecoration: "none" }}>06 34 49 16 21</a></strong><span>{t("Maxim : nous appeler", "Maxim: call us")}</span></div></li>
            <li><Icon name="phone" /> <div><strong><a href="tel:+33786237848" style={{ color: "inherit", textDecoration: "none" }}>07 86 23 78 48</a></strong><span>{t("Vincent : nous appeler", "Vincent: call us")}</span></div></li>
            <li className="brand-whatsapp"><Icon name="whatsapp" /> <div><strong><a href="https://wa.me/33634491621" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>{t("WhatsApp Maxim", "WhatsApp Maxim")}</a></strong><span>{t("Réponse rapide", "Quick reply")}</span></div></li>
            <li className="brand-whatsapp"><Icon name="whatsapp" /> <div><strong><a href="https://wa.me/33786237848" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>{t("WhatsApp Vincent", "WhatsApp Vincent")}</a></strong><span>{t("Réponse rapide", "Quick reply")}</span></div></li>
            <li><Icon name="mail" /> <div><strong><a href="mailto:contact@south-boat.com" style={{ color: "inherit", textDecoration: "none" }}>contact@south-boat.com</a></strong><span>{t("Nous écrire", "Write to us")}</span></div></li>
            <li className="brand-instagram"><Icon name="instagram" /> <div><strong><a href="https://www.instagram.com/south_boat_/" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>@south_boat_</a></strong><span>{t("Nous suivre sur Instagram", "Follow us on Instagram")}</span></div></li>
          </ul>
        </div>
        <form className="contact-form" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const name = form.querySelector('input[type="text"]').value;
          const email = form.querySelector('input[type="email"]').value;
          const subject = form.querySelector('select').value;
          const message = form.querySelector('textarea').value;
          try {
            const res = await fetch("https://api.web3forms.com/submit", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              body: JSON.stringify({
                access_key: "867b6825-3025-4db9-88a7-56b7f25342f8",
                subject: "[Contact South Boat] " + subject,
                from_name: name,
                email,
                name,
                sujet: subject,
                message,
              }),
            });
            const data = await res.json();
            if (data.success) {
              setSent(true);
            } else {
              alert(t("Une erreur est survenue. Merci de réessayer ou de nous écrire à contact@south-boat.com",
                      "An error occurred. Please try again or email us at contact@south-boat.com"));
            }
          } catch (err) {
            alert(t("Une erreur est survenue. Merci de réessayer ou de nous écrire à contact@south-boat.com",
                    "An error occurred. Please try again or email us at contact@south-boat.com"));
          }
        }}>
          {sent ? <div className="sent">
              <div className="success-icon"><Icon name="check" size={28} /></div>
              <h3>{t("Merci pour votre message", "Thank you for your message")}</h3>
              <p>{t("Nous revenons vers vous très vite.", "We'll get back to you very soon.")}</p>
            </div> :

          <>
              <div className="form-grid">
                <label className="field"><span>{t("Nom", "Name")}</span><input type="text" required /></label>
                <label className="field"><span>{t("Email", "Email")}</span><input type="email" required /></label>
                <label className="field full"><span>{t("Sujet", "Subject")}</span>
                  <select>
                    <option>{t("Demande de réservation", "Booking request")}</option>
                    <option>{t("Question sur un bateau", "Question about a boat")}</option>
                    <option>{t("Privatisation / événement", "Private charter / event")}</option>
                    <option>{t("Entretien / nettoyage de bateau", "Boat maintenance / cleaning")}</option>
                    <option>{t("Autre", "Other")}</option>
                  </select>
                </label>
                <label className="field full"><span>{t("Message", "Message")}</span><textarea rows="5" required /></label>
              </div>
              <button className="btn btn-primary btn-block" type="submit">{t("Envoyer le message", "Send message")}</button>
            </>
          }
        </form>
      </section>
      <Footer />
    </main>);

}

// ============ CAP SUD — BLOG ============
const fmtArticleDate = (s, lang) => {
  if (!s) return "";
  const [y, m, day] = s.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });
};

function CapSudListPage({ setPage }) {
  const t = window.useT();
  const articles = window.ARTICLES || [];
  const highlight = (window.articleDuMoment && window.articleDuMoment()) || articles[0];
  const rest = articles;

  return (
    <main className="capsud">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "home" } },
        { label: "Cap Sud" },
      ]} />
      <section className="hero">
        <div className="hero-bg">
          <img
            src={asset("images/drone/fonds-marins-esterel-roches.jpg")}
            srcSet={asset("images/drone/fonds-marins-esterel-roches-800.jpg") + " 800w, " + asset("images/drone/fonds-marins-esterel-roches.jpg") + " 2000w"}
            sizes="100vw"
            alt={t("Roches affleurantes et eaux turquoise de l'Estérel vues du ciel, sur Cap Sud, le blog nautisme de South Boat", "Shallow rocks and turquoise water of the Estérel seen from above, on Cap Sud, South Boat's nautical blog")}
            fetchpriority="high" decoding="async" />
          <div className="hero-overlay hero-overlay-grad" />
        </div>
        <div className="hero-content">
          <div className="hero-eyebrow">
            <span className="dot" /> {t("Carnet de bord · Saison 2026", "Logbook · 2026 season")}
          </div>
          <h1 className="hero-title">Cap Sud</h1>
          <p className="hero-sub">
            {t("Récits de mer, itinéraires et conseils de l'équipage South Boat, pour bien préparer vos sorties depuis Mandelieu.",
               "Sea stories, itineraries and tips from the South Boat crew, to help you plan your outings from Mandelieu.")}
          </p>
        </div>
      </section>

      {highlight && (
        <section className="section departure">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t("À la une", "Featured")}</p>
              <h2>{t("L'article du moment", "Article of the moment")}</h2>
            </div>
          </div>
          <div className="departure-card" onClick={() => setPage({ name: "capsud-article", id: highlight.id })} style={{ cursor: "pointer" }}>
            <div className="departure-map">
              <img src={asset(highlight.cover)} alt={highlight.title} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </div>
            <div className="departure-text">
              <p className="eyebrow">{fmtArticleDate(highlight.date, t.lang)}</p>
              <h2>{highlight.title}</h2>
              <p className="lead">{highlight.excerpt}</p>
              <div className="departure-actions">
                <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); setPage({ name: "capsud-article", id: highlight.id }); }}>
                  {t("Lire l'article", "Read article")} <Icon name="arrow" size={16} />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">{t("Tous les articles", "All articles")}</p>
            <h2>{t("Le journal de l'équipage", "The crew's journal")}</h2>
          </div>
          <span className="muted">{rest.length} {t(rest.length > 1 ? "articles" : "article", rest.length > 1 ? "articles" : "article")}</span>
        </div>

        {rest.length === 0 ? (
          <div className="empty">
            <p>{t("Aucun article pour le moment. Revenez bientôt !", "No articles yet. Come back soon!")}</p>
          </div>
        ) : (
          <div className="capsud-grid">
            {rest.map((a) => (
              <article key={a.id} className="capsud-card" onClick={() => setPage({ name: "capsud-article", id: a.id })}>
                <div className="capsud-card-img">
                  <img src={asset(a.cover)} alt={a.title} loading="lazy" decoding="async" />
                </div>
                <div className="capsud-card-body">
                  <span className="capsud-date">{fmtArticleDate(a.date, t.lang)}</span>
                  <h3>{a.title}</h3>
                  <p>{a.excerpt}</p>
                  <span className="capsud-cta">{t("Lire l'article", "Read article")} <Icon name="arrow" size={15} /></span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section departure">
        <div
          className="departure-card"
          style={{ gridTemplateColumns: "1fr", background: "var(--navy)", border: "none", color: "white" }}
        >
          <div className="departure-text">
            <p className="eyebrow" style={{ color: "rgba(255,255,255,0.7)" }}>{t("Lettre du large", "Sea newsletter")}</p>
            <h2 style={{ color: "white" }}>{t("Recevez Cap Sud dans votre boîte mail", "Get Cap Sud in your inbox")}</h2>
            <p className="lead" style={{ color: "rgba(255,255,255,0.85)" }}>
              {t("Un récit, un itinéraire et une astuce de skipper, une fois par mois. Pas de spam, juste de la mer.",
                 "One story, one itinerary and one skipper's tip, once a month. No spam, just the sea.")}
            </p>
            <form
              className="departure-actions"
              style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 24 }}
              onSubmit={(e) => { e.preventDefault(); alert(t("Merci ! Vous êtes inscrit·e.", "Thank you! You're subscribed.")); }}
            >
              <input
                type="email"
                placeholder={t("votre@email.fr", "your@email.com")}
                required
                style={{ flex: "1 1 220px", padding: "13px 18px", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "var(--radius)", fontSize: 14, background: "rgba(255,255,255,0.08)", color: "white" }}
              />
              <button className="btn" type="submit" style={{ background: "white", color: "var(--navy)" }}>{t("S'inscrire", "Subscribe")}</button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

function CapSudArticlePage({ id, setPage }) {
  const t = window.useT();
  const articles = window.ARTICLES || [];
  const article = articles.find((a) => a.id === id) || articles[0];

  // SEO : JSON-LD BlogPosting (article du blog Cap Sud). L'auteur est
  // « l'équipage », pas une personne : on le déclare donc comme l'entreprise.
  // Le logo de l'éditeur est le vrai logo (et non une photo de bateau).
  window.useJsonLd("ld-article", article ? {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": article.title,
    "description": article.excerpt || "",
    "image": [window.urlAbsolue(article.cover)],
    "datePublished": article.date,
    "dateModified": article.dateModified || article.date,
    "inLanguage": "fr-FR",
    "author": article.author
      ? { "@type": "Person", "name": article.author }
      : { "@type": "Organization", "name": "South Boat", "@id": window.SITE_URL + "/#business" },
    "publisher": { "@id": window.SITE_URL + "/#business" },
    "isPartOf": { "@type": "Blog", "name": "Cap Sud", "url": window.SITE_URL + "/cap-sud" },
    "mainEntityOfPage": window.SITE_URL + "/cap-sud/" + article.id,
  } : null);

  if (!article) {
    return (
      <main className="capsud">
        <section className="section">
          <p>{t("Article introuvable.", "Article not found.")}</p>
          <button className="btn btn-ghost" onClick={() => setPage({ name: "capsud" })}>← {t("Retour aux articles", "Back to articles")}</button>
        </section>
        <Footer />
      </main>
    );
  }
  return (
    <main className="capsud-article">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "home" } },
        { label: "Cap Sud", page: { name: "capsud" } },
        { label: article.title },
      ]} />
      <div className="detail-top">
        <button className="back" onClick={() => setPage({ name: "capsud" })}>
          <Icon name="arrowL" size={16} /> {t("Retour à Cap Sud", "Back to Cap Sud")}
        </button>
      </div>
      <article className="article-wrap">
        <header className="article-head">
          <p className="eyebrow">{t("Cap Sud · Carnet de bord", "Cap Sud · Logbook")}</p>
          <h1>{article.title}</h1>
          <p className="article-meta">
            <time dateTime={article.date}>{fmtArticleDate(article.date, t.lang)}</time>
            {article.author && <><span className="dot-sep">·</span><span>{article.author}</span></>}
          </p>
        </header>
        <div className="article-cover">
          <img src={asset(article.cover)} alt={`${article.title}, Cap Sud, ${t("blog nautisme South Boat", "South Boat nautical blog")}`} fetchpriority="high" decoding="async" />
        </div>
        <div className="article-body">
          {(article.content || []).map((bloc, i) => {
            // Bloc objet : photo, lien externe ou encadré « infos pratiques ».
            if (bloc && typeof bloc === "object") {
              if (bloc.image) {
                const large = asset(bloc.image);
                const petite = asset(bloc.image.replace(/\.(jpe?g|png)$/i, "-800.$1"));
                /* <picture> plutôt qu'un srcSet : la largeur réelle du fichier n'est pas
                   connue ici (le client ajoute ses propres photos), et un descripteur "w"
                   faux fausse le choix du navigateur. Un point de bascule sur la largeur
                   d'écran ne peut pas se tromper. */
                return (
                  <figure className="article-figure" key={i}>
                    <picture>
                      <source media="(max-width: 480px)" srcSet={petite} />
                      <img src={large} alt={bloc.alt || ""} loading="lazy" decoding="async" />
                    </picture>
                    {bloc.legende && <figcaption>{bloc.legende}</figcaption>}
                  </figure>
                );
              }
              if (bloc.lien) {
                return (
                  <p className="article-lien" key={i}>
                    <a className="btn btn-outline" href={bloc.lien} target="_blank" rel="noopener noreferrer">
                      {bloc.libelle || bloc.lien} <Icon name="arrow" size={15} />
                    </a>
                  </p>
                );
              }
              if (bloc.encadre) {
                return (
                  <aside className="article-encadre" key={i}>
                    {bloc.encadre.titre && <h3>{bloc.encadre.titre}</h3>}
                    <dl>
                      {(bloc.encadre.lignes || []).map((l, j) => (
                        <div key={j}>
                          <dt>{l.intitule}</dt>
                          <dd>{l.valeur}</dd>
                        </div>
                      ))}
                    </dl>
                  </aside>
                );
              }
              return null;
            }
            // Bloc texte.
            if (bloc.startsWith("### ")) return <h3 key={i}>{bloc.slice(4)}</h3>;
            if (bloc.startsWith("## ")) return <h2 key={i}>{bloc.slice(3)}</h2>;
            if (bloc.startsWith("# ")) return <h2 key={i}>{bloc.slice(2)}</h2>;
            return <p key={i}>{bloc}</p>;
          })}
        </div>
        <div className="article-foot">
          <button className="btn btn-outline" onClick={() => setPage({ name: "capsud" })}>← {t("Tous les articles", "All articles")}</button>
          <button className="btn btn-primary" onClick={() => setPage({ name: "catalog" })} style={{ borderRadius: 999 }}>
            {t("Réserver un bateau", "Book a boat")} <Icon name="arrow" size={16} />
          </button>
        </div>
      </article>
      <Footer />
    </main>
  );
}

// ============ ITINERARY DETAIL ============
const ITINERARY_DETAILS = {
  "lerins": {
    // Photos du client à la place des images Unsplash (banque d'images = effet « template »).
    hero: "images/drone/baie-mandelieu-drone-coucher-soleil.jpg",
    heroAlt_fr: "Le port de La Napoule et la baie de Mandelieu au coucher du soleil, point de départ vers les îles de Lérins",
    heroAlt_en: "La Napoule harbour and the bay of Mandelieu at sunset, the starting point for the Lérins Islands",
    duration_fr: "Journée complète", duration_en: "Full day",
    distance_fr: "≈ 30 min de navigation depuis Mandelieu", distance_en: "≈ 30 min cruise from Mandelieu",
    intro_fr: "À une trentaine de minutes de navigation du Port de Mandelieu, au large de Cannes, les îles de Lérins forment l'une des plus belles escales de la Côte d'Azur. Deux îles, deux ambiances : la nature préservée de Sainte-Marguerite et le calme monastique de Saint-Honorat, séparées par un plan d'eau turquoise idéal pour le mouillage et la baignade.",
    intro_en: "About thirty minutes' cruise from Port de Mandelieu, off Cannes, the Lérins Islands are one of the finest stops on the French Riviera. Two islands, two moods: the unspoilt nature of Sainte-Marguerite and the monastic calm of Saint-Honorat, separated by turquoise water perfect for anchoring and swimming.",
    sections: [
      { h_fr: "Île Sainte-Marguerite", h_en: "Sainte-Marguerite Island", p_fr: "La plus grande des deux îles abrite le Fort Royal (où fut emprisonné le célèbre Masque de fer) et un réseau de sentiers ombragés sous les pins et les eucalyptus. Ses criques aux eaux translucides, comme la pointe du Dragon, sont parfaites pour une baignade au mouillage.", p_en: "The larger of the two islands is home to Fort Royal (where the famous Man in the Iron Mask was held) and a network of shaded trails beneath pines and eucalyptus. Its translucent coves, such as Pointe du Dragon, are perfect for a swim at anchor." },
      { h_fr: "Île Saint-Honorat", h_en: "Saint-Honorat Island", p_fr: "Propriété des moines cisterciens depuis des siècles, Saint-Honorat séduit par son atmosphère paisible, son monastère fortifié et son vignoble. On en fait le tour au mouillage, à l'écart de l'agitation, dans une eau d'un bleu profond.", p_en: "Owned by Cistercian monks for centuries, Saint-Honorat charms visitors with its peaceful atmosphere, fortified monastery and vineyard. You can cruise around it at anchor, away from the crowds, in deep blue water." },
      { h_fr: "Mouillage & baignade", h_en: "Anchoring & swimming", p_fr: "Le plateau du Milieu, entre les deux îles, offre des fonds clairs parfaits pour le snorkeling et le déjeuner à bord. Pensez à arriver tôt en été : c'est un spot prisé.", p_en: "The 'Plateau du Milieu' between the two islands offers clear shallows ideal for snorkeling and lunch on board. Arrive early in summer: it's a popular spot." },
    ],
  },
  "cap-antibes": {
    hero: "images/drone/bateau-navigation-poster-video.jpg",
    heroAlt_fr: "Le bateau South Boat en navigation dans la baie de Cannes, cap vers le Cap d'Antibes",
    heroAlt_en: "The South Boat cruising across the bay of Cannes, heading for Cap d'Antibes",
    duration_fr: "Journée complète", duration_en: "Full day",
    distance_fr: "≈ 45 min de navigation depuis Mandelieu", distance_en: "≈ 45 min cruise from Mandelieu",
    intro_fr: "Cap au sud-est vers la presqu'île du Cap d'Antibes, l'un des littoraux les plus prestigieux de la Côte d'Azur. Villas d'exception cachées dans la pinède, criques sauvages et eaux d'un bleu profond se découvrent bien mieux depuis la mer que depuis la terre.",
    intro_en: "Head south-east to the Cap d'Antibes peninsula, one of the most prestigious shorelines on the French Riviera. Exceptional villas hidden in the pines, wild coves and deep blue water are far better seen from the sea than from land.",
    sections: [
      { h_fr: "La baie de la Garoupe", h_en: "Garoupe Bay", p_fr: "Une grande baie abritée aux eaux claires, bordée d'une plage de sable réputée. Un mouillage de carte postale pour la baignade et la pause déjeuner.", p_en: "A large, sheltered bay with clear water, lined by a renowned sandy beach. A postcard anchorage for swimming and a lunch break." },
      { h_fr: "Villas & sentier du littoral", h_en: "Villas & coastal path", p_fr: "Depuis l'eau, on longe les demeures mythiques du Cap et le célèbre sentier de Tire-Poil qui serpente entre les rochers : une perspective réservée aux plaisanciers.", p_en: "From the water, you cruise past the Cap's legendary mansions and the famous Tire-Poil coastal path winding between the rocks: a view reserved for boaters." },
      { h_fr: "Criques sauvages", h_en: "Wild coves", p_fr: "La côte ouest du Cap cache de petites anses rocheuses, plus confidentielles, parfaites pour s'arrêter à l'écart de la foule et profiter du snorkeling.", p_en: "The Cap's western coast hides small, more secluded rocky inlets, perfect for stopping away from the crowds and enjoying some snorkeling." },
    ],
  },
  "esterel": {
    hero: "images/drone/calanques-esterel-vue-aerienne.jpg",
    heroAlt_fr: "Les calanques de roches rouges de l'Estérel vues du ciel, à quinze minutes de navigation de Mandelieu",
    heroAlt_en: "The red-rock calanques of the Estérel seen from above, fifteen minutes by boat from Mandelieu",
    duration_fr: "Demi-journée ou journée", duration_en: "Half day or full day",
    distance_fr: "≈ 15 min de navigation depuis Mandelieu", distance_en: "≈ 15 min cruise from Mandelieu",
    intro_fr: "C'est l'escale la plus proche de Mandelieu, et l'une des plus spectaculaires : le massif de l'Estérel plonge dans la mer ses roches rouges de porphyre, créant un contraste saisissant avec le bleu turquoise de la Méditerranée. Idéal pour une demi-journée comme pour une journée complète.",
    intro_en: "It's the closest stop to Mandelieu, and one of the most spectacular: the Estérel massif plunges its red porphyry rocks into the sea, creating a striking contrast with the turquoise Mediterranean. Perfect for a half day or a full day.",
    sections: [
      { h_fr: "Le Cap Roux", h_en: "Cap Roux", p_fr: "Sous la silhouette du pic du Cap Roux, plusieurs petites anses rocheuses aux eaux limpides sont idéales pour la baignade et le snorkeling, loin des plages bondées.", p_en: "Beneath the peak of Cap Roux, several small rocky inlets with crystal-clear water are ideal for swimming and snorkeling, far from the crowded beaches." },
      { h_fr: "Le Cap Dramont & l'Île d'Or", h_en: "Cap Dramont & Île d'Or", p_fr: "Au large du Dramont, le petit îlot rocheux de l'Île d'Or et sa tour intriguent. Un cadre remarquable pour une halte au mouillage, surtout hors période de forte affluence.", p_en: "Off Dramont, the small rocky islet of Île d'Or and its tower are intriguing. A remarkable setting for a stop at anchor, especially outside peak times." },
      { h_fr: "Calanques rouges & navigation responsable", h_en: "Red coves & responsible boating", p_fr: "Les calanques d'Anthéor et de Maubois dévoilent leurs roches flamboyantes. Certaines zones sont réglementées pour protéger les herbiers de posidonie : nous mouillons toujours dans le respect des fonds marins.", p_en: "The coves of Anthéor and Maubois reveal their flaming red rocks. Some areas are regulated to protect the posidonia seagrass: we always anchor with respect for the seabed." },
    ],
  },
};

function ItineraryPage({ id, setPage }) {
  const t = window.useT();
  const it = ITINERARIES.find((x) => x.id === id) || ITINERARIES[0];
  const detail = ITINERARY_DETAILS[it.id] || {};
  const sections = detail.sections || [];

  // SEO : JSON-LD TouristTrip (itinéraire touristique en bateau). Textes en
  // français quelle que soit la langue affichée : c'est la version indexée.
  window.useJsonLd("ld-trip", {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "name": it.name + " : itinéraire en bateau au départ de Mandelieu",
    "description": detail.intro_fr || it.desc,
    "image": detail.hero ? window.urlAbsolue(detail.hero) : undefined,
    "url": window.SITE_URL + "/itineraire/" + it.id,
    "touristType": "Plaisance, baignade, snorkeling",
    "provider": { "@id": window.SITE_URL + "/#business" },
    "itinerary": {
      "@type": "ItemList",
      "itemListElement": sections.map((s, i) => ({
        "@type": "ListItem", "position": i + 1, "name": s.h_fr,
      })),
    },
  });

  return (
    <main className="capsud-article">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "home" } },
        { label: t("Itinéraires", "Itineraries") },
        { label: itName(it, t) },
      ]} />

      <section style={{ maxWidth: 920, margin: "0 auto", padding: "20px 24px 48px" }}>
        <div style={{ borderRadius: 4, overflow: "hidden", marginBottom: 28, aspectRatio: "16/9", background: "#eef1f5" }}>
          {detail.hero && <img src={asset(detail.hero)} alt={t(detail.heroAlt_fr || "Itinéraire en bateau " + itName(it, t) + " depuis Mandelieu", detail.heroAlt_en || "Boat itinerary " + itName(it, t) + " from Mandelieu")} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
        </div>

        <p className="eyebrow">{t("Itinéraire en bateau", "Boat itinerary")}</p>
        <h1 style={{ marginTop: 6 }}>{itName(it, t)}</h1>

        {(detail.duration_fr || detail.distance_fr) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "14px 0 0" }}>
            {detail.duration_fr && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--ink-soft)", background: "var(--surface-2, #f4f8fb)", border: "1px solid var(--line)", borderRadius: 4, padding: "6px 12px" }}>
                <Icon name="cal" size={14} /> {t(detail.duration_fr, detail.duration_en)}
              </span>
            )}
            {detail.distance_fr && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--ink-soft)", background: "var(--surface-2, #f4f8fb)", border: "1px solid var(--line)", borderRadius: 4, padding: "6px 12px" }}>
                <Icon name="pin" size={14} /> {t(detail.distance_fr, detail.distance_en)}
              </span>
            )}
          </div>
        )}

        <p className="lead" style={{ marginTop: 18 }}>{t(detail.intro_fr || itDesc(it, t), detail.intro_en || itDesc(it, t))}</p>

        <div className="article-body" style={{ marginTop: 8 }}>
          {sections.map((s, i) => (
            <React.Fragment key={i}>
              <h2>{t(s.h_fr, s.h_en)}</h2>
              <p>{t(s.p_fr, s.p_en)}</p>
            </React.Fragment>
          ))}
        </div>

        <div style={{ background: "var(--surface-2, #f4f8fb)", border: "1px solid var(--line)", padding: "16px 18px", borderRadius: 4, margin: "28px 0", color: "var(--ink-soft)", fontSize: 14 }}>
          {t("Bon à savoir : l'itinéraire exact est adapté à la météo, à la mer et à vos envies. Avec un skipper, profitez pleinement du paysage ; sans skipper, un permis bateau est requis.", "Good to know: the exact route is adapted to the weather, the sea and your wishes. With a skipper, simply enjoy the scenery; without a skipper, a boating license is required.")}
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
          <button className="btn btn-primary" onClick={() => setPage({ name: "booking", id: 1 })} style={{ borderRadius: 999 }}>
            {t("Réserver cette sortie", "Book this trip")} <Icon name="arrow" size={16} />
          </button>
          <button className="btn btn-outline" onClick={() => setPage({ name: "catalog" })}>
            {t("Voir le bateau", "View the boat")}
          </button>
        </div>
      </section>

      <Footer />
    </main>
  );
}

// ============ FOOTER ============
// ============ PAGES LÉGALES ============
function LegalShell({ setPage, eyebrow, title, updated, children }) {
  const t = window.useT();
  return (
    <main className="legal-page">
      <Breadcrumb setPage={setPage} trail={[
        { label: t("Accueil", "Home"), page: { name: "accueil" } },
        { label: eyebrow },
      ]} />
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {updated && <p className="legal-updated">{updated}</p>}
      {children}
      <Footer />
    </main>);
}

function MentionsLegalesPage({ setPage }) {
  const t = window.useT();
  return (
    <LegalShell
      setPage={setPage}
      eyebrow={t("Mentions légales", "Legal notice")}
      title={t("Mentions légales", "Legal notice")}
      updated={t("Conformément à la loi n° 2004-575 du 21 juin 2004 (LCEN).", "Pursuant to French law n° 2004-575 of 21 June 2004 (LCEN).")}>
      <section>
        <h2>Article 1 : Éditeur du site</h2>
        <div className="legal-card">
          <p><strong>Dénomination sociale :</strong> SOUTH BOAT</p>
          <p><strong>Siège social :</strong> 4 rue des Grillons, 06130 Grasse</p>
          <p><strong>RCS :</strong> Grasse 102 042 082</p>
          <p><strong>Co-dirigeants :</strong> Maxim Camilo et Vincent Condo</p>
          <p><strong>Téléphone :</strong> 06 34 49 16 21 (Maxim) / 07 86 23 78 48 (Vincent)</p>
          <p><strong>Email :</strong> <a href="mailto:contact@south-boat.com">contact@south-boat.com</a></p>
          <p><strong>Site internet :</strong> <a href="https://south-boat.com">south-boat.com</a></p>
        </div>
      </section>

      <section>
        <h2>Article 2 : Hébergeur</h2>
        <div className="legal-card">
          <p><strong>Hostinger International Ltd</strong></p>
          <p>61 Lordou Vironos Street, 6023 Larnaca, Chypre</p>
          <p>Site web : <a href="https://www.hostinger.fr" target="_blank" rel="noopener noreferrer">www.hostinger.fr</a></p>
        </div>
      </section>

      <section>
        <h2>Article 3 : Propriété intellectuelle</h2>
        <p>L'ensemble des contenus présents sur le site de SOUTH BOAT (textes, images, photographies, vidéos, logos, graphismes, etc.) sont protégés par le droit de la propriété intellectuelle et sont la propriété exclusive de SOUTH BOAT ou de leurs auteurs respectifs.</p>
        <p>Toute reproduction, représentation, modification, publication ou adaptation de tout ou partie de ces éléments, quel que soit le moyen ou le procédé utilisé, est interdite sans l'autorisation préalable et écrite de SOUTH BOAT, sous peine de poursuites judiciaires.</p>
      </section>

      <section>
        <h2>Article 4 : Responsabilité</h2>
        <p>SOUTH BOAT s'efforce d'assurer l'exactitude et la mise à jour des informations diffusées sur son site. Toutefois, SOUTH BOAT ne peut garantir l'exactitude, la précision ou l'exhaustivité des informations mises à disposition.</p>
        <p>SOUTH BOAT décline toute responsabilité pour toute imprécision, inexactitude ou omission portant sur des informations disponibles sur le site, ainsi que pour tous dommages résultant d'une intrusion frauduleuse d'un tiers ayant entraîné une modification des informations publiées.</p>
      </section>

      <section>
        <h2>Article 5 : Liens hypertextes</h2>
        <p>Le site de SOUTH BOAT peut contenir des liens hypertextes vers d'autres sites internet. SOUTH BOAT n'exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu ou aux pratiques de ces tiers en matière de protection des données personnelles.</p>
        <p>La création de liens hypertextes pointant vers le site de SOUTH BOAT est soumise à l'accord préalable et écrit de SOUTH BOAT.</p>
      </section>

      <section>
        <h2>Article 6 : Cookies</h2>
        <p>Le site de SOUTH BOAT est susceptible d'utiliser des cookies afin d'améliorer l'expérience utilisateur. L'utilisateur peut configurer son navigateur pour refuser les cookies ou être alerté de leur utilisation.</p>
        <p>Pour plus d'informations sur l'utilisation des cookies et des données personnelles, veuillez consulter notre <a onClick={() => setPage({ name: "privacy" })} style={{ cursor: "pointer" }}>Politique de Confidentialité</a>.</p>
      </section>

      <section>
        <h2>Article 7 : Droit applicable et juridiction compétente</h2>
        <p>Les présentes mentions légales sont régies par le droit français. En cas de litige, et après tentative de résolution amiable, les tribunaux français seront seuls compétents. Pour tout différend, compétence est donnée au Tribunal de Grasse.</p>
      </section>

      <section>
        <h2>Article 8 : Contact</h2>
        <div className="legal-card">
          <p>Par email : <a href="mailto:contact@south-boat.com">contact@south-boat.com</a></p>
          <p>Par téléphone : 06 34 49 16 21 ou 07 86 23 78 48</p>
          <p>Par courrier : SOUTH BOAT, 4 rue des Grillons, 06130 Grasse</p>
        </div>
      </section>
    </LegalShell>);
}

function CGVPage({ setPage }) {
  const t = window.useT();
  return (
    <LegalShell
      setPage={setPage}
      eyebrow={t("Conditions Générales de Vente", "Terms & Conditions")}
      title={t("Conditions Générales de Vente", "Terms & Conditions")}
      updated={t("Applicables à toute réservation auprès de SOUTH BOAT.", "Applicable to all bookings with SOUTH BOAT.")}>
      <section>
        <h2>Article 1 : Application des conditions</h2>
        <p>Le loueur est défini ci-dessous comme étant la Société SOUTH BOAT, dont le siège social se trouve à l'adresse suivante : 4 rue des Grillons, 06130 Grasse. Société inscrite au RCS de Grasse sous le numéro 102 042 082.</p>
        <p>Le locataire est défini ci-dessous comme étant la société ou la personne signataire et acceptant les présentes conditions générales de location. Le locataire reconnaît avoir la capacité de contracter aux conditions décrites ci-après, c'est-à-dire avoir la majorité légale et ne pas être sous tutelle ou curatelle. Le locataire reconnaît avoir pris connaissance des présentes CGV avant d'avoir passé commande.</p>
        <p>Les présentes conditions générales peuvent être modifiées à tout moment et sans préavis par la société South Boat, les modifications étant alors applicables à toutes commandes postérieures.</p>
      </section>

      <section>
        <h2>Article 2 : Tarification</h2>
        <p>Le montant de la location reste acquis au loueur, que le locataire ait fait ou non usage du bateau pendant la période de location quel que soit le motif de cette vacance.</p>
        <p>Les méthodes de paiement peuvent se faire directement sur le site de la société South Boat, par virement ou lien de paiement avant toute prise en charge du bateau.</p>
      </section>

      <section>
        <h2>Article 3 : Résiliation du contrat par le loueur</h2>
        <p>Si suite à une avarie survenue pendant la location précédente ou à un empêchement indépendant de sa volonté le loueur ne peut donner la jouissance du bateau désigné, il a pleine faculté de mettre à la disposition du locataire une unité de taille équivalente ou plus importante. S'il ne peut le faire 48 heures après la date prévue de départ, les sommes versées sont restituées sans que le locataire ne puisse prétendre à des dommages et intérêts.</p>
      </section>

      <section>
        <h2>Article 4 : Absence de droit de rétractation</h2>
        <p>Conformément aux dispositions de l'article L.221-28, 12° du Code de la consommation, le Client est informé que le droit de rétractation de quatorze (14) jours prévu pour les contrats conclus à distance ou hors établissement ne s'applique pas aux contrats portant sur des prestations d'activités de loisirs devant être fournies à une date ou selon une période déterminée.</p>
        <p>Les prestations de location de bateau proposées par SOUTH BOAT étant des activités de loisirs exécutées à une date et sur un créneau horaire convenus lors de la réservation, le Client ne bénéficie d'aucun droit de rétractation après la conclusion du contrat.</p>
        <p>Toute réservation est donc ferme et définitive. En cas d'annulation par le Client, les conditions d'annulation et de remboursement prévues aux présentes Conditions Générales de Vente s'appliquent.</p>
      </section>

      <section>
        <h2>Article 5 : Résiliation du contrat par le locataire</h2>
        <p>En cas d'annulation de la réservation par le locataire, les sommes versées restent acquises au LOUEUR au titre d'indemnités de résiliation, sauf si l'annulation est effectuée dans un délai de 7 jours avant la date prévue.</p>
      </section>

      <section>
        <h2>Article 6 : Prise en charge du bateau</h2>
        <p>Le loueur s'engage à confier au locataire un bateau dans un parfait état de fonctionnement, d'ordre et de propreté ; les piles, le gaz, le carburant, ainsi que les frais de transport sont à la charge du locataire, la recharge de gaz pleine, les pleins de carburant et d'eau faits.</p>
        <p>Un inventaire signé par le locataire et le loueur vaut reconnaissance du matériel mis à disposition. Le locataire doit dès la prise en mains du bateau contrôler cet inventaire pour vérifier le bon état du bateau et de son équipement. En cas d'arrivée la veille au soir de la location ou de non-signature de l'inventaire, si aucune remarque ou réserve n'est faite préalablement à son départ en location, le locataire reconnaît expressément accepter l'inventaire établi par le loueur.</p>
      </section>

      <section>
        <h2>Article 8 : Obligations du locataire</h2>
        <p>Le locataire certifie que le chef de bord a les connaissances nécessaires pour accomplir la navigation envisagée.</p>
        <p>Le locataire d'un bateau à moteur au-dessus de 6 CV certifie être titulaire du permis mer (carte Mer, permis Côtier ou Hauturier) dont il doit fournir une photocopie. Le locataire s'engage à n'embarquer que le nombre de personnes correspondant à la réglementation. Il s'engage à n'utiliser le bateau que pour une navigation de plaisance dans le cadre de la législation maritime et douanière en vigueur, en correspondance avec le type et l'armement du bateau désigné, à l'exclusion de toutes opérations de commerce, pêche professionnelle, transport ou autre.</p>
        <p>Le locataire décharge expressément le loueur de toute responsabilité en qualité d'armateur ou autre du fait d'un manquement à ces interdictions, et répond seul vis-à-vis des services maritimes ou des douanes, des procès, poursuites, amendes et confiscations encourus par lui de ce chef même en cas de faute involontaire de sa part.</p>
        <p>En cas de saisie du bateau loué, le locataire est tenu de rembourser sa valeur dans un délai d'un mois. Il est formellement interdit au locataire de laisser le bateau en mouillage forain ou sans surveillance, sans personne à bord capable de le manœuvrer. En cas de sinistre dans de telles circonstances, la responsabilité du locataire serait irrévocablement engagée.</p>
      </section>

      <section>
        <h2>Article 9 : Contrat de location-affrètement et assurances</h2>
        <p>Le loueur est tenu de lire et de comprendre le contrat de location suivant avant le départ.</p>
      </section>

      <section>
        <h2>Article 10 : Caution</h2>
        <p>La caution est versée par le locataire au moment de la prise en charge du bateau. À hauteur de <strong>1 500 €</strong>, elle a pour objet de garantir les détériorations du bien loué ou les pertes d'objets imputables au locataire et non couvertes par l'assurance. Elle est restituée entre huit et trente jours après le retour du bateau. En cas de détérioration du bien loué ou de pertes non couvertes par l'assurance imputables au locataire, ou sur lesquelles un doute subsiste, le remboursement de la caution peut être différé jusqu'au règlement des frais correspondants par le locataire. Le loueur est tenu de rembourser un règlement versé postérieurement par l'assurance.</p>
        <p>La franchise, fixée à <strong>370 €</strong>, doit être réglée par le locataire dans un délai de 30 jours ouvrables suivant la date du sinistre.</p>
      </section>

      <section>
        <h2>Article 11 : Avaries survenant en cours de location</h2>
        <h3>1. Obligation d'information</h3>
        <p>Le locataire s'engage à informer immédiatement le loueur de toute avarie, panne, anomalie de fonctionnement, échouement, collision, perte d'accessoire ou incident survenu pendant la durée de la location, même si celui-ci semble mineur.</p>
        <h3>2. Avarie mineure</h3>
        <p>En cas d'avarie ne compromettant pas la sécurité du bateau ni la poursuite de la navigation, le locataire doit contacter le loueur. Aucune réparation, remplacement de pièce ou intervention d'un tiers ne pourra être engagé sans l'accord préalable du loueur, sauf en cas d'urgence absolue mettant en danger les personnes ou le navire.</p>
        <h3>3. Avarie grave</h3>
        <p>En cas d'avarie grave (voie d'eau, incendie, collision, échouement, perte de propulsion, perte de direction ou tout autre événement compromettant la sécurité), le locataire devra :</p>
        <ul>
          <li>assurer en priorité la sécurité des personnes embarquées ;</li>
          <li>prévenir immédiatement le loueur par téléphone ;</li>
          <li>suivre les instructions données par le loueur ;</li>
          <li>contacter les services de secours si la situation l'exige ;</li>
          <li>ne pas abandonner le navire sauf en cas de danger immédiat.</li>
        </ul>
        <h3>4. Responsabilité du locataire</h3>
        <p>Le locataire est responsable de toute avarie résultant d'une mauvaise utilisation du bateau, d'une faute de navigation, du non-respect de la réglementation maritime, d'une négligence ou d'un usage contraire aux consignes remises lors de la prise en main.</p>
        <p>Les frais de réparation, de remorquage, de récupération du bateau, d'immobilisation ainsi que les éventuels dommages causés à des tiers pourront être mis à sa charge dans la limite des dispositions du contrat, des garanties d'assurance et du dépôt de garantie.</p>
        <h3>5. Avarie non imputable au locataire</h3>
        <p>Lorsqu'une panne ou une avarie résulte d'un vice caché, d'une usure normale ou d'une défaillance technique indépendante de toute faute du locataire, celui-ci ne pourra être tenu responsable des réparations.</p>
        <h3>6. Restitution</h3>
        <p>Toute avarie, même réparée pendant la location, devra être signalée au retour du bateau. Le locataire s'engage à fournir un récit précis des circonstances de l'incident afin de faciliter les démarches d'assurance si nécessaire.</p>
        <p>Toute dissimulation volontaire d'une avarie pourra entraîner la retenue totale ou partielle du dépôt de garantie, sans préjudice des poursuites ou demandes d'indemnisation qui pourraient être engagées. Le loueur fera alors ses meilleurs efforts pour proposer une solution adaptée (assistance, remplacement du bateau si possible ou remboursement partiel de la prestation en fonction du temps de navigation réellement effectué).</p>
      </section>

      <section>
        <h2>Article 12 : Restitution du bateau</h2>
        <p>Le locataire est tenu de restituer le bateau au port d'embarquement au jour et à l'heure convenus. Tout retard non justifié et non autorisé par le loueur donnera lieu à l'application d'une pénalité forfaitaire de <strong>50 €</strong> pour la première heure de retard entamée. Au-delà, chaque heure de retard sera facturée au double du tarif horaire de location en vigueur.</p>
        <p>De plus, si ce retard entraîne l'annulation ou la modification de la location du client suivant, le locataire sortant sera tenu de rembourser l'intégralité du préjudice commercial subi par le loueur, ainsi que les frais annexes générés (frais de recherche, déplacements, etc.). En cas de force majeure empêchant le retour à l'heure, le locataire doit immédiatement contacter le loueur pour convenir de la marche à suivre.</p>
      </section>

      <section>
        <h2>Article 13 : Réserves</h2>
        <p>La sous-location et le prêt sont rigoureusement interdits, sous peine de poursuites, tous frais étant alors à la charge du locataire. L'utilisation en course ou en régate ne peut être effectuée qu'en accord avec LE LOUEUR, avec un supplément au tarif, franchise et caution doublées.</p>
      </section>

      <section>
        <h2>Article 14 : Livre de bord</h2>
        <p>Le locataire du bateau est responsable, en vertu des lois et règlements sur la navigation de plaisance, de la tenue du livre de bord pendant toute la durée de l'affrètement (en 3ᵉ, 2ᵉ et 1ʳᵉ catégorie). Sur ce livre de bord fourni par le loueur doivent figurer les indications sur la navigation et tous les incidents et avaries relatifs au bateau et à la navigation.</p>
      </section>

      <section>
        <h2>Article 15 : Litiges</h2>
        <p>Tous frais quelconques de procédure consécutifs à la présente location seraient à la charge du locataire responsable, sauf décision contraire du tribunal. Pour toutes contestations relatives à l'exécution du présent contrat, l'attribution de juridiction est faite au tribunal de Grasse.</p>
      </section>

      <section>
        <h2>Article 16 : Cas de force majeure</h2>
        <p>La Société se dégage de toute responsabilité pour tout manquement quelconque à ses obligations contractuelles dans les cas de force majeure ou fortuits, y compris et à titre non limitatif, guerre, catastrophes, incendies, grève interne ou externe, défaillance ou pannes internes ou externes, et d'une manière générale tout événement ne permettant pas la bonne exécution des commandes.</p>
      </section>

      <section>
        <h2>Article 17 : Processus de médiation des litiges de consommation</h2>
        <p>Conformément à l'article L612-1 du Code de la consommation, tout consommateur a le droit de recourir gratuitement à un médiateur de la consommation en vue de la résolution amiable du litige qui l'oppose à un professionnel.</p>
        <p>Après avoir écrit à South Boat, le consommateur pourra saisir le Service du Médiateur pour tout litige de consommation dont le règlement n'aurait pas abouti :</p>
        <div className="legal-card">
          <p><strong>MEDIATION-NET Consommation</strong></p>
          <p>3, rue des Morillons, 75015 Paris</p>
          <p><a href="https://www.mediation-net.com" target="_blank" rel="noopener noreferrer">www.mediation-net.com</a></p>
        </div>
        <p>Conformément à l'article 14 du Règlement (UE) n° 524/2013, la Commission européenne a mis en place une plateforme de règlement en ligne des litiges (RLL), accessible à l'adresse suivante : <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer">ec.europa.eu/consumers/odr</a>.</p>
      </section>

      <section>
        <h2>Article 18 : Territorialité</h2>
        <p>Les présentes conditions générales sont soumises au droit français. Le client peut, à tout moment, consulter ses droits sur les sites suivants : <a href="https://www.legifrance.gouv.fr" target="_blank" rel="noopener noreferrer">www.legifrance.gouv.fr</a> et <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>.</p>
        <p>Tout différend relatif à la validité, à l'interprétation, à l'exécution ou à la non-exécution des présentes conditions générales sera soumis aux juridictions compétentes conformément aux dispositions du Code de la consommation et du Code de procédure civile.</p>
        <p>Conformément à l'article R631-3 du Code de la consommation, le consommateur peut saisir, soit l'une des juridictions territorialement compétentes en vertu du Code de procédure civile, soit la juridiction du lieu où il demeurait au moment de la conclusion du contrat ou de la survenance du fait dommageable.</p>
      </section>

      <section>
        <h2>Article 19 : Protection des données personnelles (RGPD)</h2>
        <p>Conformément au Règlement (UE) 2016/679 du 27 avril 2016 (RGPD) et à la Loi Informatique et Libertés du 6 janvier 1978 modifiée, la société SOUTH BOAT est responsable du traitement des données personnelles collectées dans le cadre des réservations et de l'exécution du contrat de location.</p>
        <p>Pour le détail des traitements, durées de conservation et de vos droits, consultez notre <a onClick={() => setPage({ name: "privacy" })} style={{ cursor: "pointer" }}>Politique de Confidentialité</a>.</p>
      </section>

      <section>
        <h2>Article 20 : Conditions météorologiques et sécurité</h2>
        <p>La navigation est soumise aux conditions météorologiques et à l'appréciation du loueur, dont la priorité est la sécurité des personnes et des biens.</p>
        <p>Le loueur se réserve le droit de refuser le départ, de retarder la prise en charge du bateau, d'interrompre ou d'annuler la location en cas de conditions météorologiques défavorables, d'alerte émise par les autorités compétentes, de vent fort, de mer dangereuse ou de tout événement susceptible de compromettre la sécurité de la navigation.</p>
        <p>En cas d'annulation avant le départ pour des raisons de sécurité liées aux conditions météorologiques, le locataire pourra, selon les disponibilités, bénéficier soit :</p>
        <ul>
          <li>d'un report de la location à une date ultérieure ;</li>
          <li>d'un avoir valable pendant une durée de douze (12) mois ;</li>
          <li>ou du remboursement des sommes versées, à l'exclusion de toute autre indemnité.</li>
        </ul>
        <p>Si les conditions météorologiques se dégradent après le départ du bateau, aucun remboursement, total ou partiel, ne pourra être exigé lorsque la prestation a déjà débuté, sauf décision commerciale du loueur.</p>
        <p>Le chef de bord demeure responsable du respect des règles de navigation et s'engage à suivre les consignes de sécurité données par SOUTH BOAT. Le port des équipements de sécurité obligatoires, le respect des limitations de navigation, des zones réglementées et des consignes des autorités maritimes sont impératifs.</p>
        <p>Le loueur pourra mettre fin immédiatement à la location sans indemnité ni remboursement en cas de comportement dangereux, de non-respect des consignes de sécurité, de navigation sous l'emprise de l'alcool ou de produits stupéfiants, ou de toute utilisation du bateau susceptible de mettre en danger les personnes ou le matériel.</p>
      </section>
    </LegalShell>);
}

function PrivacyPage({ setPage }) {
  const t = window.useT();
  return (
    <LegalShell
      setPage={setPage}
      eyebrow={t("Confidentialité", "Privacy")}
      title={t("Politique de confidentialité", "Privacy policy")}
      updated={t("Dernière mise à jour : juillet 2026. Conformité RGPD.", "Last updated: July 2026. GDPR compliant.")}>
      <section>
        <h2>Article 1 : Responsable du traitement</h2>
        <p>Conformément au Règlement (UE) 2016/679 du 27 avril 2016 (RGPD) et à la Loi Informatique et Libertés du 6 janvier 1978 modifiée, le responsable du traitement des données personnelles collectées via le site et dans le cadre des contrats de location est :</p>
        <div className="legal-card">
          <p><strong>SOUTH BOAT</strong></p>
          <p>4 rue des Grillons, 06130 Grasse</p>
          <p>RCS Grasse 102 042 082</p>
          <p>Email : <a href="mailto:contact@south-boat.com">contact@south-boat.com</a></p>
          <p>Téléphone : 06 34 49 16 21 / 07 86 23 78 48</p>
        </div>
      </section>

      <section>
        <h2>Article 2 : Données collectées</h2>
        <p>Dans le cadre de la réservation et de l'exécution du contrat de location, SOUTH BOAT collecte les données personnelles suivantes :</p>
        <ul>
          <li><strong>Identité :</strong> nom, prénom, date de naissance</li>
          <li><strong>Coordonnées :</strong> adresse postale, numéro de téléphone, adresse e-mail</li>
          <li><strong>Documents officiels :</strong> copie du permis bateau, copie de la pièce d'identité</li>
          <li><strong>Informations de paiement :</strong> coordonnées bancaires, caution</li>
          <li><strong>Données de navigation :</strong> adresse IP, cookies, données de connexion au site internet</li>
        </ul>
      </section>

      <section>
        <h2>Article 3 : Finalités du traitement</h2>
        <p>Les données personnelles collectées sont utilisées exclusivement pour les finalités suivantes :</p>
        <ul>
          <li>La gestion des réservations et des contrats de location ;</li>
          <li>L'exécution des prestations de location de bateau ;</li>
          <li>La gestion des paiements, cautions et franchises ;</li>
          <li>Le suivi et la gestion des sinistres et avaries ;</li>
          <li>Le respect des obligations légales et réglementaires (autorités maritimes, douanes, assurances) ;</li>
          <li>La gestion des litiges et des demandes de médiation ;</li>
          <li>L'amélioration de nos services et de l'expérience utilisateur sur le site.</li>
        </ul>
      </section>

      <section>
        <h2>Article 4 : Base légale du traitement</h2>
        <ul>
          <li><strong>Exécution d'un contrat :</strong> les données sont nécessaires à la réalisation de la prestation de location.</li>
          <li><strong>Obligation légale :</strong> certaines données sont collectées pour répondre aux obligations imposées par la réglementation maritime, fiscale et administrative.</li>
          <li><strong>Intérêt légitime :</strong> amélioration des services, gestion des sinistres et de la sécurité.</li>
          <li><strong>Consentement :</strong> pour l'utilisation de cookies non essentiels.</li>
        </ul>
      </section>

      <section>
        <h2>Article 5 : Durée de conservation</h2>
        <ul>
          <li><strong>Données contractuelles :</strong> 5 ans à compter de la fin du contrat de location.</li>
          <li><strong>Données de paiement :</strong> conformément aux obligations légales en vigueur (5 ans).</li>
          <li><strong>Données de navigation (cookies) :</strong> 13 mois maximum à compter du dépôt du cookie.</li>
          <li><strong>Documents d'identité et permis :</strong> durée du contrat + 1 an.</li>
        </ul>
      </section>

      <section>
        <h2>Article 6 : Destinataires des données</h2>
        <p>Vos données personnelles ne sont ni vendues ni cédées à des tiers à des fins commerciales. Elles peuvent être transmises aux destinataires suivants, dans la stricte limite des finalités définies ci-dessus :</p>
        <ul>
          <li>Les compagnies d'assurance dans le cadre de la couverture du contrat de location ;</li>
          <li>Les autorités maritimes, douanières et judiciaires si la réglementation l'exige ;</li>
          <li>Les prestataires techniques assurant l'hébergement du site (Hostinger International Ltd) ;</li>
          <li>Les organismes de médiation en cas de litige (MEDIATION-NET Consommation).</li>
        </ul>
      </section>

      <section>
        <h2>Article 7 : Vos droits</h2>
        <p>Conformément au RGPD, vous disposez des droits suivants concernant vos données personnelles :</p>
        <ul>
          <li><strong>Droit d'accès :</strong> obtenir une copie de vos données personnelles.</li>
          <li><strong>Droit de rectification :</strong> corriger des données inexactes ou incomplètes.</li>
          <li><strong>Droit à l'effacement :</strong> demander la suppression de vos données (sous réserve des obligations légales).</li>
          <li><strong>Droit à la limitation :</strong> limiter le traitement de vos données.</li>
          <li><strong>Droit d'opposition :</strong> vous opposer au traitement de vos données.</li>
          <li><strong>Droit à la portabilité :</strong> recevoir vos données dans un format structuré et lisible.</li>
        </ul>
        <p>Pour exercer ces droits, contactez SOUTH BOAT par email à <a href="mailto:contact@south-boat.com">contact@south-boat.com</a> ou par courrier à l'adresse du siège social. Une réponse vous sera adressée dans un délai d'un mois.</p>
      </section>

      <section>
        <h2>Article 8 : Réclamation auprès de la CNIL</h2>
        <p>Si vous estimez que le traitement de vos données personnelles n'est pas conforme à la réglementation, vous disposez du droit d'introduire une réclamation auprès de l'autorité de contrôle compétente :</p>
        <div className="legal-card">
          <p><strong>Commission Nationale de l'Informatique et des Libertés (CNIL)</strong></p>
          <p>3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07</p>
          <p>Téléphone : 01 53 73 22 22</p>
          <p><a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a></p>
        </div>
      </section>

      <section>
        <h2>Article 9 : Cookies</h2>
        <p>Le site de SOUTH BOAT utilise des cookies afin d'améliorer l'expérience de navigation et d'analyser le trafic. Un cookie est un petit fichier texte déposé sur votre terminal lors de la visite d'un site.</p>
        <p><strong>Types de cookies utilisés :</strong></p>
        <ul>
          <li><strong>Cookies essentiels :</strong> nécessaires au fonctionnement du site (session, sécurité). Ils ne nécessitent pas votre consentement.</li>
          <li><strong>Cookies analytiques :</strong> permettent d'analyser la fréquentation et l'utilisation du site (ex. : Google Analytics). Déposés avec votre consentement.</li>
          <li><strong>Cookies de préférences :</strong> mémorisent vos choix de navigation.</li>
        </ul>
        <p>Vous pouvez gérer vos préférences en matière de cookies à tout moment via les paramètres de votre navigateur ou via le bandeau de gestion des cookies présent sur notre site.</p>
      </section>

      <section>
        <h2>Article 10 : Sécurité des données</h2>
        <p>SOUTH BOAT met en œuvre les mesures techniques et organisationnelles appropriées pour protéger vos données personnelles contre toute perte, destruction, altération ou accès non autorisé.</p>
        <p>En cas de violation de données susceptible d'engendrer un risque pour vos droits et libertés, SOUTH BOAT s'engage à notifier la CNIL dans les 72 heures et à vous en informer dans les meilleurs délais si le risque est élevé.</p>
      </section>

      <section>
        <h2>Article 11 : Modifications de la politique de confidentialité</h2>
        <p>SOUTH BOAT se réserve le droit de modifier la présente Politique de Confidentialité à tout moment afin de la mettre en conformité avec la réglementation en vigueur. Les modifications prennent effet dès leur publication sur le site.</p>
      </section>

      <section>
        <h2>Article 12 : Contact</h2>
        <div className="legal-card">
          <p>Par email : <a href="mailto:contact@south-boat.com">contact@south-boat.com</a></p>
          <p>Par téléphone : 06 34 49 16 21 ou 07 86 23 78 48</p>
          <p>Par courrier : SOUTH BOAT, 4 rue des Grillons, 06130 Grasse</p>
        </div>
      </section>
    </LegalShell>);
}

function Footer() {
  const t = window.useT();
  // Vrais liens <a href> (suivis par Google) qui naviguent sans recharger.
  const lien = (page) => window.lienInterne(page);
  return (
    <footer className="foot">
      <div className="foot-inner">
        <div className="foot-brand">
          <a className="logo" {...lien({ name: "accueil" })}>
            <Logo />
          </a>
          <p>{t("Location et entretien de bateaux", "Boat rental and maintenance")}<br />{t("à Mandelieu, sur la Côte d'Azur.", "in Mandelieu, on the French Riviera.")}</p>
          <div className="foot-socials" style={{ marginTop: 12, display: "flex", gap: 10 }}>
            <a href="https://www.instagram.com/south_boat_/" target="_blank" rel="noopener noreferrer" aria-label="Instagram South Boat" style={{ color: "inherit", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: 999, border: "1px solid var(--line)" }}>
              <Icon name="instagram" size={18} />
            </a>
          </div>
        </div>
        <div className="foot-cols">
          <div className="foot-col-location">
            <h5>South Boat {t("Location", "Rental")}</h5>
            <a {...lien({ name: "home" })}>{t("Louer un bateau", "Rent a boat")}</a>
            <a {...lien({ name: "catalog" })}>{t("Catalogue", "Catalog")}</a>
            <a {...lien({ name: "planning" })}>{t("Disponibilités", "Availability")}</a>
            <a {...lien({ name: "fireworks" })}>{t("Feux d'artifice", "Fireworks")}</a>
            <a {...lien({ name: "capsud" })}>Cap Sud</a>
          </div>
          <div className="foot-col-entretien">
            <h5>South Boat Services</h5>
            {((window.ENTRETIEN && window.ENTRETIEN.prestations) || []).map((p) =>
              <a key={p.id} {...lien({ name: "entretien-prestation", id: p.id })}>{t(p.court || p.titre, p.court_en || p.titre_en)}</a>
            )}
            <a {...lien({ name: "entretien", ancre: "forfaits" })}>{t("Forfaits", "Plans")}</a>
            <a {...lien({ name: "entretien", ancre: "devis" })}>{t("Demander un devis", "Request a quote")}</a>
          </div>
          <div>
            <h5>{t("Accueil", "Home")}</h5>
            <a {...lien({ name: "accueil" })}>{t("Accueil", "Home")}</a>
            <a {...lien({ name: "about" })}>{t("À propos", "About")}</a>
            <a {...lien({ name: "contact" })}>{t("Contact", "Contact")}</a>
          </div>
          <div>
            <h5>{t("Légal", "Legal")}</h5>
            <a {...lien({ name: "cgv" })}>{t("CGV", "Terms")}</a>
            <a {...lien({ name: "legal" })}>{t("Mentions légales", "Legal notice")}</a>
            <a {...lien({ name: "privacy" })}>{t("Confidentialité", "Privacy")}</a>
          </div>
        </div>
      </div>
      <div className="foot-bottom">
        <span>© 2026 South Boat, Mandelieu-la-Napoule, France</span>
        <span>{t("Belle journée en mer à vous", "Have a great day at sea")}</span>
      </div>
    </footer>);

}

// ============ PAGE INTROUVABLE (404) ============
// Affichée pour toute adresse inconnue, au lieu de renvoyer en douce vers
// l'accueil. Le serveur répond en même temps avec le code HTTP 404 (.htaccess),
// et la page est en « noindex » : Google l'oublie au lieu d'indexer un doublon.
function NotFoundPage() {
  const t = window.useT();
  const liens = [
    { page: { name: "home" }, titre: t("Louer un bateau", "Rent a boat"), texte: t("Le Mochi, avec ou sans skipper, au départ du port de Mandelieu.", "The Mochi, with or without a skipper, from Port de Mandelieu.") },
    { page: { name: "entretien" }, titre: t("Faire entretenir son bateau", "Boat maintenance"), texte: t("Nettoyage, lustrage, antifouling, sur devis.", "Cleaning, polishing, antifouling, on quote.") },
    { page: { name: "capsud" }, titre: "Cap Sud", texte: t("Itinéraires et conseils pour vos sorties en mer.", "Itineraries and tips for your days at sea.") },
    { page: { name: "contact" }, titre: t("Nous écrire", "Contact us"), texte: t("Du lundi au dimanche, de 8h à 19h.", "Monday to Sunday, 8am to 7pm.") },
  ];
  return (
    <main className="introuvable">
      <section className="section introuvable-inner">
        <p className="introuvable-code">404</p>
        <h1>{t("Cette page n'existe pas, ou plus.", "This page doesn't exist, or no longer does.")}</h1>
        <p className="lead">
          {t("L'adresse a peut-être changé, ou une lettre s'est glissée de travers. Voici les pages les plus demandées :",
             "The address may have changed, or there's a typo. Here are the most visited pages:")}
        </p>
        <ul className="introuvable-liens">
          {liens.map((l) => (
            <li key={l.titre}>
              <a {...lienInterne(l.page)}>
                <strong>{l.titre}</strong>
                <span>{l.texte}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="introuvable-retour">
          <a className="btn btn-primary" {...lienInterne({ name: "accueil" })}>{t("Retour à l'accueil", "Back to home")}</a>
        </p>
      </section>
      <Footer />
    </main>
  );
}

Object.assign(window, {
  HomePage, BoatCard, CatalogPage, DetailPage, BookingPage, AboutPage, ContactPage,
  CapSudListPage, CapSudArticlePage, Footer, Calendar, fmtArticleDate,
  MentionsLegalesPage, CGVPage, PrivacyPage, NotFoundPage
});