/* global React, ReactDOM, useTweaks, TWEAK_DEFAULTS, applyTheme, Nav, TweaksPanel, TweakSection, TweakRadio, TweakToggle, PortailPage, HomePage, CatalogPage, PlanningPage, FireworksPage, EntretienPage, EntretienPrestationPage, DetailPage, BookingPage, AboutPage, ContactPage, CapSudListPage, CapSudArticlePage, ItineraryPage, MentionsLegalesPage, CGVPage, PrivacyPage */
/* ============================================================
   boot.jsx — Amorçage de l'application South Boat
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
    const couleur = { location: "#3a8dde", entretien: "#0b3a37", portail: "#0a2540" }[univers];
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

  // SEO : titre + meta description dynamiques par page.
  // Le nom de l'univers est dans chaque titre (« … | South Boat Services ») :
  // c'est ce qui permet à Google d'associer « south boat services » à ces pages
  // (le mot « entretien » reste dans les titres et descriptions pour la recherche).
  useEffect(() => {
    const SITE = universPage === "entretien" ? "South Boat Services"
      : universPage === "location" ? "South Boat Location"
      : "South Boat";
    const BOATS = window.BOATS || [];
    const ARTICLES = window.ARTICLES || [];
    let title = "South Boat — Location et entretien de bateaux à Mandelieu";
    let desc  = "South Boat à Mandelieu-la-Napoule : location de bateaux avec ou sans skipper vers l'Estérel, Cannes et Lérins, et entretien de bateaux (nettoyage, lustrage, antifouling).";

    if (page.name === "home") {
      title = "South Boat Location — Location de bateaux à Mandelieu, Côte d'Azur";
      desc  = "Location de bateaux à Mandelieu-la-Napoule sur la Côte d'Azur. Bateaux familiaux vérifiés, avec ou sans skipper, vers l'Estérel, Cannes et les îles de Lérins.";
    } else if (page.name === "catalog") {
      title = `Catalogue — Location de bateaux à Mandelieu | ${SITE}`;
      desc  = "Découvrez notre sélection de bateaux à louer au départ de Mandelieu-la-Napoule. Day cruisers, open premium, familiaux — avec ou sans skipper.";
    } else if (page.name === "planning") {
      title = `Disponibilités — Réserver un bateau à Mandelieu | ${SITE}`;
      desc  = "Consultez les disponibilités en temps réel de notre flotte de bateaux à louer à Mandelieu sur la Côte d'Azur.";
    } else if (page.name === "fireworks") {
      title = `Feux d'artifice 2026 — Cannes, Antibes, Juan-les-Pins | ${SITE}`;
      desc  = "Calendrier des feux d'artifice 2026 sur la Côte d'Azur. Réservez un bateau pour les vivre depuis la baie, loin de la foule.";
    } else if (page.name === "entretien" || page.name === "entretien-prestation") {
      title = "South Boat Services — Entretien et nettoyage de bateaux à Mandelieu";
      desc  = "Nettoyage extérieur, lustrage et rénovation du gelcoat, antifouling : South Boat Services prend soin de votre bateau jusqu'à 42 pieds (environ 13 m). Tarifs sur devis, forfaits au mois ou à l'année.";
      const p = page.name === "entretien-prestation"
        && ((window.ENTRETIEN && window.ENTRETIEN.prestations) || []).find((x) => x.id === page.id);
      if (p) {
        title = `${p.titre} de bateau à Mandelieu | ${SITE}`;
        desc  = `${p.intro} ${p.titre} par South Boat Services à Mandelieu-la-Napoule, sur devis.`;
      }
    } else if (page.name === "detail" && page.id) {
      const b = BOATS.find(x => x.id === page.id);
      if (b) {
        title = `${b.name} — ${b.type} à louer à ${b.port} | ${SITE}`;
        desc  = `${b.name} : ${b.type} de ${b.length}, jusqu'à ${b.capacity} personnes, à partir de ${b.price} € la journée. Location de bateau à ${b.port} sur la Côte d'Azur.`;
      }
    } else if (page.name === "booking") {
      title = `Réservation — Location de bateau à Mandelieu | ${SITE}`;
      desc  = "Finalisez votre réservation de bateau à Mandelieu. Paiement sécurisé, confirmation immédiate.";
    } else if (page.name === "about") {
      title = `À propos — Notre équipe et notre histoire | ${SITE}`;
      desc  = "South Boat, votre conciergerie de location de bateaux à Mandelieu-la-Napoule. Rencontrez l'équipe et notre vision de la mer en Côte d'Azur.";
    } else if (page.name === "contact") {
      title = `Contact — Conciergerie | ${SITE}`;
      desc  = "Contactez South Boat pour réserver votre journée en mer à Mandelieu. Conciergerie disponible du lundi au dimanche, 8h-19h.";
    } else if (page.name === "capsud") {
      title = `Cap Sud — Le blog du nautisme en Côte d'Azur | ${SITE}`;
      desc  = "Conseils, itinéraires, mouillages et destinations en bateau sur la Côte d'Azur. Le blog de South Boat pour préparer votre prochaine journée en mer.";
    } else if (page.name === "itinerary" && page.id) {
      const itMap = { "lerins": "Îles de Lérins", "cap-antibes": "Cap d'Antibes", "esterel": "Calanques de l'Estérel" };
      const itDescMap = {
        "lerins": "Itinéraire en bateau vers les îles de Lérins depuis Mandelieu : Sainte-Marguerite, Saint-Honorat, mouillage et baignade en eaux turquoise.",
        "cap-antibes": "Itinéraire en bateau vers le Cap d'Antibes depuis Mandelieu : villas, criques sauvages et baie de la Garoupe.",
        "esterel": "Itinéraire en bateau dans les calanques de l'Estérel depuis Mandelieu : roches rouges, Cap Roux, snorkeling et eaux turquoise.",
      };
      const nm = itMap[page.id] || "Itinéraire";
      title = `${nm} en bateau depuis Mandelieu | ${SITE}`;
      desc  = itDescMap[page.id] || `Découvrez l'itinéraire ${nm} depuis Mandelieu : escales, mouillages et conseils pour une journée en mer réussie avec South Boat.`;
    } else if (page.name === "cgv") {
      title = `Conditions Générales de Vente | ${SITE}`;
      desc  = "Conditions Générales de Vente South Boat : réservation, annulation, caution, obligations du locataire, sécurité et médiation.";
    } else if (page.name === "legal") {
      title = `Mentions légales | ${SITE}`;
      desc  = "Mentions légales du site South Boat : éditeur, hébergeur, propriété intellectuelle et contact.";
    } else if (page.name === "privacy") {
      title = `Politique de confidentialité | ${SITE}`;
      desc  = "Politique de confidentialité South Boat : données collectées, finalités, durée de conservation, cookies et vos droits RGPD.";
    } else if (page.name === "capsud-article" && page.id) {
      const a = ARTICLES.find(x => x.id === page.id || x.slug === page.id);
      if (a) {
        title = `${a.title} | Cap Sud — ${SITE}`;
        desc  = a.excerpt || a.description || desc;
      }
    }

    document.title = title;
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name','description'); document.head.appendChild(m); }
    m.setAttribute('content', desc);

    // Canonical SANS paramètres de requête (évite les URL dupliquées type ?date=…&slot=…)
    const canonicalUrl = window.location.origin + window.pageToPath(page).split("?")[0];
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.setAttribute('rel', 'canonical'); document.head.appendChild(link); }
    link.setAttribute('href', canonicalUrl);

    // robots : ne pas indexer le tunnel de réservation (page transactionnelle, contenu mince) ;
    // sinon on garde les directives riches définies dans index.html.
    const robotsContent = page.name === "booking"
      ? "noindex, follow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) { robotsMeta = document.createElement('meta'); robotsMeta.setAttribute('name', 'robots'); document.head.appendChild(robotsMeta); }
    robotsMeta.setAttribute('content', robotsContent);

    // Mise à jour OG (title / description / url) pour le partage social en cours de navigation
    const ogT = document.querySelector('meta[property="og:title"]');
    const ogD = document.querySelector('meta[property="og:description"]');
    let ogU = document.querySelector('meta[property="og:url"]');
    if (ogT) ogT.setAttribute('content', title);
    if (ogD) ogD.setAttribute('content', desc);
    if (!ogU) { ogU = document.createElement('meta'); ogU.setAttribute('property', 'og:url'); document.head.appendChild(ogU); }
    ogU.setAttribute('content', canonicalUrl);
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

      <TweaksPanel>
        <TweakSection title="Style des boutons">
          <TweakRadio
            label="Arrondi"
            value={tweaks.radius}
            onChange={(v) => setTweak("radius", v)}
            options={[
              { value: 6, label: "Net" },
              { value: 16, label: "Doux" },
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
