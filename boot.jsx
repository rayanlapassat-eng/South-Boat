/* global React, ReactDOM, useTweaks, TWEAK_DEFAULTS, applyTheme, Nav, TweaksPanel, TweakSection, TweakRadio, TweakToggle, PortailPage, HomePage, CatalogPage, PlanningPage, FireworksPage, EntretienPage, EntretienPrestationPage, DetailPage, BookingPage, AboutPage, ContactPage, CapSudListPage, CapSudArticlePage, ItineraryPage, MentionsLegalesPage, CGVPage, PrivacyPage, NotFoundPage, ITINERARIES, ITINERARY_DETAILS */
/* ============================================================
   boot.jsx : amorçage de l'application South Boat
   SOURCE JSX : à recompiler en boot.js via `npm run build`
   (ne pas charger ce .jsx directement en production).
   ============================================================ */
/* var : scripts classiques séparés partageant la portée globale (cf. app.jsx). */
var { useState, useEffect } = React;

// ============ I18N ============
window.LangContext = React.createContext({ lang: "fr", setLang: () => {} });
window.useT = () => {
  const ctx = React.useContext(window.LangContext);
  const t = (fr, en) => ctx.lang === "en" ? (en != null ? en : fr) : fr;
  t.lang = ctx.lang;
  t.setLang = ctx.setLang;
  return t;
};

function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem("sb_lang") || "fr"; } catch (e) { return "fr"; }
  });
  const setLang = (l) => {
    setLangState(l);
    try { localStorage.setItem("sb_lang", l); } catch (e) {}
    document.documentElement.setAttribute("lang", l);
  };
  useEffect(() => { document.documentElement.setAttribute("lang", lang); }, [lang]);
  return <window.LangContext.Provider value={{ lang, setLang }}>{children}</window.LangContext.Provider>;
}

// ============ SEO : <head> PAGE PAR PAGE ============
// Image de partage par défaut, et images propres à certaines pages.
const IMAGE_PARTAGE = "images/mochi/location-bateau-mandelieu-south-boat.jpg";
const ROBOTS_INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

// Titre, description, image et type de chaque page. Les titres restent sous
// ~60 caractères et les descriptions sous ~155 : au-delà, Google les coupe.
function seoDePage(page, universPage) {
  const SITE = universPage === "entretien" ? "South Boat Services"
    : universPage === "location" ? "South Boat Location"
    : "South Boat";
  const BOATS = window.BOATS || [];
  const ARTICLES = window.ARTICLES || [];
  const mochi = BOATS.find((b) => !b.comingSoon);
  const s = {
    title: "South Boat - Location et entretien de bateaux à Mandelieu",
    desc: "South Boat à Mandelieu-la-Napoule : location de bateaux avec ou sans skipper vers l'Estérel, Cannes et Lérins, et entretien de bateaux (nettoyage, lustrage, antifouling).",
    image: "images/drone/bateau-navigation-poster-video.jpg",
    imageAlt: "Le bateau South Boat en navigation au large de Mandelieu-la-Napoule",
    type: "website",
    robots: ROBOTS_INDEX,
  };

  switch (page.name) {
    case "home":
      s.title = "Location de bateau à Mandelieu-la-Napoule | South Boat Location";
      s.desc = "Louez le Mochi, day cruiser de 7,15 m pour 8 personnes, avec ou sans skipper, au départ du port de Mandelieu : Estérel, Lérins, Cannes. Dès 320 € la demi-journée.";
      s.image = "images/drone/bateau-eau-turquoise-esterel-vue-drone.jpg";
      s.imageAlt = "Bateau South Boat au mouillage au-dessus des fonds turquoise de l'Estérel";
      break;
    case "catalog":
      s.title = `Catalogue - Location de bateaux à Mandelieu | ${SITE}`;
      s.desc = "Les bateaux à louer au départ de Mandelieu-la-Napoule, avec ou sans skipper : le Mochi, day cruiser de 7,15 m, et les prochains bateaux de la flotte.";
      s.image = IMAGE_PARTAGE;
      s.imageAlt = "Le Mochi, bateau à louer au port de Mandelieu";
      break;
    case "planning":
      s.title = `Disponibilités - Réserver un bateau à Mandelieu | ${SITE}`;
      s.desc = "Consultez les disponibilités en temps réel de notre flotte de bateaux à louer à Mandelieu sur la Côte d'Azur.";
      s.image = IMAGE_PARTAGE;
      s.imageAlt = "Le Mochi, bateau à louer au port de Mandelieu";
      break;
    case "fireworks":
      s.title = `Feux d'artifice 2026 en bateau : Cannes, Antibes | ${SITE}`;
      s.desc = "Calendrier des feux d'artifice 2026 sur la Côte d'Azur. Réservez un bateau pour les vivre depuis la baie, loin de la foule.";
      s.image = "images/drone/feux-artifice-poster-video.jpg";
      s.imageAlt = "Feu d'artifice au-dessus de la baie, vu depuis un bateau";
      break;
    case "entretien":
      s.title = "Entretien et nettoyage de bateaux à Mandelieu | South Boat Services";
      s.desc = "Nettoyage extérieur, lustrage et rénovation du gelcoat, antifouling : South Boat Services entretient votre bateau jusqu'à 42 pieds. Sur devis, forfaits au mois ou à l'année.";
      s.image = "images/mochi/entretien-nettoyage-bateau-mandelieu.jpg";
      s.imageAlt = "Entretien et nettoyage d'un bateau au port de Mandelieu";
      break;
    case "entretien-prestation": {
      const p = ((window.ENTRETIEN && window.ENTRETIEN.prestations) || []).find((x) => x.id === page.id);
      s.image = (p && p.photo) || "images/mochi/entretien-nettoyage-bateau-mandelieu.jpg";
      if (p) {
        s.title = `${p.titre} de bateau à Mandelieu | ${SITE}`;
        s.desc = `${p.intro} ${p.titre} par South Boat Services à Mandelieu-la-Napoule, sur devis.`;
        s.imageAlt = `${p.titre} de bateau, South Boat Services à Mandelieu`;
      }
      break;
    }
    case "detail": {
      const b = BOATS.find((x) => x.id === page.id);
      if (b) {
        s.title = `${b.name}, ${b.type.toLowerCase()} à louer à ${b.port} | ${SITE}`;
        s.desc = `${b.name} : ${b.type.toLowerCase()} de ${b.length}, jusqu'à ${b.capacity} personnes, avec ou sans skipper. ${b.priceHalfDay} € la demi-journée, ${b.price} € la journée, départ du port de ${b.port}.`;
        s.image = (b.images && b.images[0]) || IMAGE_PARTAGE;
        s.imageAlt = `Le ${b.name}, ${b.type.toLowerCase()} à louer au port de ${b.port}`;
        s.type = "product";
      }
      break;
    }
    case "booking":
      s.title = `Réservation - Location de bateau à Mandelieu | ${SITE}`;
      s.desc = "Finalisez votre réservation de bateau à Mandelieu. Paiement sécurisé, confirmation immédiate.";
      s.image = IMAGE_PARTAGE;
      // Tunnel de paiement : contenu mince et personnel, rien à indexer.
      s.robots = "noindex, follow";
      break;
    case "about":
      s.title = `À propos : l'équipe et son histoire | ${SITE}`;
      s.desc = "South Boat, location et entretien de bateaux à Mandelieu-la-Napoule : l'équipe, son histoire et sa façon de travailler.";
      s.image = IMAGE_PARTAGE;
      break;
    case "contact":
      s.title = `Contact : réserver ou poser une question | ${SITE}`;
      s.desc = "Contactez South Boat pour réserver votre journée en mer à Mandelieu ou faire entretenir votre bateau. Du lundi au dimanche, de 8h à 19h.";
      s.image = IMAGE_PARTAGE;
      break;
    case "capsud":
      s.title = `Cap Sud, le blog du nautisme sur la Côte d'Azur | ${SITE}`;
      s.desc = "Conseils, itinéraires, mouillages et destinations en bateau sur la Côte d'Azur. Le blog de South Boat pour préparer votre prochaine journée en mer.";
      s.image = "images/capsud-hero.jpeg";
      break;
    case "capsud-article": {
      const a = ARTICLES.find((x) => x.id === page.id || x.slug === page.id);
      if (a) {
        s.title = `${a.title} | Cap Sud`;
        s.desc = a.excerpt || a.description || s.desc;
        s.image = a.cover || s.image;
        s.imageAlt = a.title;
        s.type = "article";
      }
      break;
    }
    case "itinerary": {
      const its = typeof ITINERARIES !== "undefined" ? ITINERARIES : [];
      const details = typeof ITINERARY_DETAILS !== "undefined" ? ITINERARY_DETAILS : {};
      const it = its.find((x) => x.id === page.id);
      const descs = {
        "lerins": "Itinéraire en bateau vers les îles de Lérins depuis Mandelieu : Sainte-Marguerite, Saint-Honorat, mouillage et baignade en eaux turquoise.",
        "cap-antibes": "Itinéraire en bateau vers le Cap d'Antibes depuis Mandelieu : villas, criques sauvages et baie de la Garoupe.",
        "esterel": "Itinéraire en bateau dans les calanques de l'Estérel depuis Mandelieu : roches rouges, Cap Roux, snorkeling et eaux turquoise.",
      };
      if (it) {
        s.title = `${it.name} en bateau depuis Mandelieu | ${SITE}`;
        s.desc = descs[it.id] || it.desc;
        s.image = (details[it.id] && details[it.id].hero) || s.image;
        s.imageAlt = `${it.name}, itinéraire en bateau au départ de Mandelieu`;
      }
      break;
    }
    case "cgv":
      s.title = `Conditions générales de vente | ${SITE}`;
      s.desc = "Conditions générales de vente South Boat : réservation, annulation, caution, obligations du locataire, sécurité et médiation.";
      s.image = IMAGE_PARTAGE;
      break;
    case "legal":
      s.title = `Mentions légales | ${SITE}`;
      s.desc = "Mentions légales du site South Boat : éditeur, hébergeur, propriété intellectuelle et contact.";
      s.image = IMAGE_PARTAGE;
      break;
    case "privacy":
      s.title = `Politique de confidentialité | ${SITE}`;
      s.desc = "Politique de confidentialité South Boat : données collectées, finalités, durée de conservation, cookies et vos droits RGPD.";
      s.image = IMAGE_PARTAGE;
      break;
    case "notfound":
      s.title = "Page introuvable | South Boat";
      s.desc = "Cette page n'existe pas ou plus. Retrouvez la location de bateaux et l'entretien de bateaux South Boat à Mandelieu-la-Napoule.";
      s.robots = "noindex, follow";
      break;
  }
  // Hors du site officiel (préprod GitHub Pages, aperçu local) : rien n'est
  // indexé. index.html porte déjà ce « noindex » en dur ; on ne le relâche
  // jamais ici, sinon la préprod ferait concurrence à south-boat.com.
  if (!window.EST_PROD) s.robots = "noindex, nofollow";
  return s;
}

// Crée ou met à jour une balise <meta>.
function majMeta(attribut, cle, contenu) {
  let m = document.head.querySelector(`meta[${attribut}="${cle}"]`);
  if (!m) { m = document.createElement("meta"); m.setAttribute(attribut, cle); document.head.appendChild(m); }
  m.setAttribute("content", contenu);
}

// Écrit tout le <head> SEO d'une page : title, description, canonical, robots,
// Open Graph (Facebook, WhatsApp, LinkedIn) ET Twitter/X, qui ne lit pas l'OG.
function appliquerSeo(page, universPage) {
  const s = seoDePage(page, universPage);
  // Canonical SANS paramètres de requête (évite les doublons ?date=…&slot=…),
  // toujours sur le domaine officiel, quel que soit l'hébergement.
  const canonique = window.SITE_URL + window.pageToPath(page).slice(window.BASE_PATH.length).split("?")[0];
  const image = window.urlAbsolue(s.image);

  document.title = s.title;
  majMeta("name", "description", s.desc);
  majMeta("name", "robots", s.robots);
  let link = document.head.querySelector('link[rel="canonical"]');
  if (page.name === "notfound") {
    // Une page introuvable n'a pas d'URL canonique.
    if (link) link.remove();
  } else {
    if (!link) { link = document.createElement("link"); link.setAttribute("rel", "canonical"); document.head.appendChild(link); }
    link.setAttribute("href", canonique);
  }

  majMeta("property", "og:type", s.type === "product" ? "website" : s.type);
  majMeta("property", "og:title", s.title);
  majMeta("property", "og:description", s.desc);
  majMeta("property", "og:url", canonique);
  majMeta("property", "og:image", image);
  majMeta("property", "og:image:alt", s.imageAlt);

  majMeta("name", "twitter:card", "summary_large_image");
  majMeta("name", "twitter:title", s.title);
  majMeta("name", "twitter:description", s.desc);
  majMeta("name", "twitter:image", image);
  majMeta("name", "twitter:image:alt", s.imageAlt);
  return s;
}

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);

  const [page, setPageRaw] = useState(() => window.pathToPage(window.location.pathname, window.location.search));

  const setPage = (next) => {
    const appliquer = () => {
      setPageRaw(next);
      const path = window.pageToPath(next);
      if (path !== window.location.pathname + window.location.search) {
        window.history.pushState(next, "", path);
      }
    };
    // Portail → Location ou Services : fondu doux entre les deux pages (View
    // Transitions, animation dans styles.css « TRANSITION PORTAIL »). Sans prise
    // en charge du navigateur, ou avec « réduire les animations », on change
    // de page directement.
    const depuisPortail = window.__pageCourante && window.__pageCourante.name === "accueil";
    const versUnivers = ["location", "entretien"].includes(window.universDePage(next.name));
    const doux = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (depuisPortail && versUnivers && doux && document.startViewTransition) {
      const racine = document.documentElement;
      racine.classList.add("vt-univers");
      const transition = document.startViewTransition(async () => {
        ReactDOM.flushSync(appliquer);
        // Laisse à la photo du haut le temps de s'afficher (au plus 300 ms).
        const photo = document.querySelector("main img");
        if (photo && photo.decode) {
          await Promise.race([photo.decode().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
        }
      });
      transition.finished.finally(() => racine.classList.remove("vt-univers"));
      return;
    }
    appliquer();
  };

  useEffect(() => {
    const onPopState = () => setPageRaw(window.pathToPage(window.location.pathname, window.location.search));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => { window.__setPage = setPage; }, []);
  window.__pageCourante = page;

  // ---- Univers : Location ou Entretien (portail = page d'accueil « / ») ----
  // Une page commune (À propos, Contact, légal) garde l'univers d'où l'on vient.
  const universPage = window.universDePage(page.name);
  const [dernierUnivers, setDernierUnivers] = useState(() => {
    try { return sessionStorage.getItem("sb_univers") || "location"; } catch (e) { return "location"; }
  });
  const univers = universPage || dernierUnivers;
  useEffect(() => {
    if (universPage === "location" || universPage === "entretien") {
      setDernierUnivers(universPage);
      try { sessionStorage.setItem("sb_univers", universPage); } catch (e) {}
    }
  }, [universPage]);
  useEffect(() => {
    document.documentElement.setAttribute("data-univers", univers);
    const couleur = { location: "#3a8dde", entretien: "#07737a", portail: "#0a2540" }[univers];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && couleur) meta.setAttribute("content", couleur);
  }, [univers]);
  const [query, setQuery] = useState({
    port: "",
    from: new Date().toISOString().slice(0,10),
    to: new Date(Date.now() + 7*86400000).toISOString().slice(0,10),
    people: 4,
  });
  // apply theme + radius
  useEffect(() => {
    applyTheme(tweaks.darkMode);
    document.documentElement.setAttribute("data-theme", tweaks.darkMode ? "dark" : "light");
    document.documentElement.style.setProperty("--radius", tweaks.radius + "px");
  }, [tweaks.darkMode, tweaks.radius]);

  // Changement de page : on remonte en haut, ou on va à l'ancre demandée
  // (ex. menu Entretien › « Forfaits »). Les effets des pages enfants ont déjà
  // tourné : la section visée existe donc dans le DOM.
  useEffect(() => {
    const cible = page.ancre && document.getElementById(page.ancre);
    if (cible) { cible.scrollIntoView({ behavior: "instant", block: "start" }); return; }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page.name, page.id, page.ancre]);

  // SEO : tout le <head> d'une page est calculé ICI, en un seul endroit.
  // En production, scripts/prerender.mjs fige ce résultat dans un fichier HTML
  // par page (title, description, canonical, robots, Open Graph, Twitter) :
  // Google et les réseaux sociaux le lisent sans exécuter le JavaScript.
  // Le nom de l'univers est dans chaque titre (« … | South Boat Services ») :
  // c'est ce qui permet à Google d'associer « south boat services » à ces pages.
  useEffect(() => {
    document.title = appliquerSeo(page, universPage).title;
  }, [page.name, page.id, universPage]);

  return (
    <>
      {univers !== "portail" && <Nav page={page} setPage={setPage} univers={univers} />}
      {page.name === "accueil" && <PortailPage setPage={setPage} />}
      {page.name === "home" && <HomePage setPage={setPage} query={query} setQuery={setQuery} />}
      {page.name === "catalog" && <CatalogPage setPage={setPage} query={query} setQuery={setQuery} />}
      {page.name === "planning" && <PlanningPage setPage={setPage} initialDate={page.date} />}
      {page.name === "fireworks" && <FireworksPage setPage={setPage} />}
      {page.name === "entretien" && <EntretienPage setPage={setPage} />}
      {page.name === "entretien-prestation" && <EntretienPrestationPage id={page.id} setPage={setPage} />}
      {page.name === "detail" && <DetailPage id={page.id} setPage={setPage} />}
      {page.name === "booking" && <BookingPage id={page.id} setPage={setPage} initialDate={page.date} initialSlot={page.slot} />}
      {page.name === "about" && <AboutPage setPage={setPage} />}
      {page.name === "contact" && <ContactPage setPage={setPage} />}
      {page.name === "capsud" && <CapSudListPage setPage={setPage} />}
      {page.name === "capsud-article" && <CapSudArticlePage id={page.id} setPage={setPage} />}
      {page.name === "itinerary" && <ItineraryPage id={page.id} setPage={setPage} />}
      {page.name === "cgv" && <CGVPage setPage={setPage} />}
      {page.name === "legal" && <MentionsLegalesPage setPage={setPage} />}
      {page.name === "privacy" && <PrivacyPage setPage={setPage} />}
      {page.name === "notfound" && <NotFoundPage setPage={setPage} />}

      <TweaksPanel>
        <TweakSection title="Style des boutons">
          <TweakRadio
            label="Arrondi"
            value={tweaks.radius}
            onChange={(v) => setTweak("radius", v)}
            options={[
              { value: 2, label: "Net" },
              { value: 6, label: "Doux" },
              { value: 999, label: "Rond" },
            ]}
          />
        </TweakSection>
        <TweakSection title="Apparence">
          <TweakToggle
            label="Mode sombre"
            value={tweaks.darkMode}
            onChange={(v) => setTweak("darkMode", v)}
          />
        </TweakSection>
      </TweaksPanel>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<LangProvider><App /></LangProvider>);
