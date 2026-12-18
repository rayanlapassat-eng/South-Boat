#!/usr/bin/env node
// ============================================================
// PRÉ-RENDU DE PRODUCTION : une vraie page HTML par adresse.
//
// Pourquoi : le site est une application React. Sans ce script, le serveur
// envoie le même index.html pour toutes les adresses (même <title>, même
// canonical « / », même Open Graph) et Google, Facebook ou WhatsApp ne voient
// que la page d'accueil. Ce script ouvre chaque page dans Chrome, attend la fin
// du rendu, puis enregistre le HTML obtenu : chaque adresse a enfin son titre,
// sa description, son canonical, ses balises Open Graph / Twitter, ses données
// structurées et son texte, lisibles sans exécuter de JavaScript.
//
// Ce qu'il produit (dossier deploy/, à téléverser tel quel sur Hostinger) :
//   deploy/index.html           le portail « / »
//   deploy/_pages/<route>.html  une page par adresse (/contact → _pages/contact.html)
//   deploy/404.html             la page « introuvable », servie avec le code 404
//   + les fichiers du site (dist/, images/, styles.css...), SANS les fichiers
//     de clés cal-config.php / mollie-config.php (ils restent sur le serveur).
//
// Le .htaccess fait le lien : /contact → _pages/contact.html, et toute adresse
// inconnue → 404.html avec le code HTTP 404 (plus de « soft 404 »).
//
// Indexation : la page n'est rendue « index, follow » que parce que Chrome
// l'affiche sous le nom south-boat.com (EST_PROD dans app.jsx). La préprod
// GitHub Pages, elle, sert le index.html source, figé en « noindex ».
//
// Lancer : npm run deploy   (= npm run build + ce script)
// Chrome : celui installé sur le Mac. Autre chemin : CHROME_PATH=/chemin npm run deploy
// ============================================================

import puppeteer from "puppeteer-core";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SORTIE = path.join(RACINE, "deploy");
const SITE = "https://south-boat.com";

// Fichiers et dossiers copiés tels quels dans deploy/. Liste blanche : un
// fichier qui n'est pas ici n'est jamais publié (sources .jsx, anciennes
// versions HTML, notes internes, et surtout les fichiers de clés d'API).
const FICHIERS = [
  ".htaccess", "robots.txt", "sitemap.xml", "styles.css", "fonts.css",
  "articles.js", "entretien-prestations.js", "avis-clients.js",
  "cal-api.js", "mollie-api.js", "cal-proxy.php", "mollie-proxy.php", "sb-lib.php",
];
const DOSSIERS = ["dist", "vendor", "fonts", "images", "videos"];
const SECRETS = ["cal-config.php", "mollie-config.php"];

// Pages fixes. Les fiches (bateaux, prestations, articles, itinéraires) sont
// lues dans le site lui-même : un article ajouté à articles.js est pré-rendu
// au prochain « npm run deploy » sans toucher à ce fichier.
const PAGES_FIXES = [
  "/", "/location-bateau", "/catalogue", "/disponibilites", "/feux-artifice",
  "/entretien-bateau", "/cap-sud", "/a-propos", "/contact",
  "/cgv", "/mentions-legales", "/confidentialite",
];
// Pages volontairement exclues de Google (tunnel de réservation).
const NOINDEX_VOULU = (route) => route.startsWith("/reservation/");
const ADRESSE_404 = "/cette-page-n-existe-pas";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
  ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf",
};

const CHROMES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

// index.html tel que le servira la production : le script qui écrit <base>
// est remplacé par une balise <base href="/"> fixe. Avec le script, le
// pré-chargeur de Chrome part avant lui et demande /cap-sud/dist/app.js au lieu
// de /dist/app.js (une vingtaine de requêtes perdues sur chaque sous-page).
const COQUILLE = fs.readFileSync(path.join(RACINE, "index.html"), "utf8")
  .replace(/<script data-prerender="base">[\s\S]*?<\/script>/, '<base href="/">');
if (!COQUILLE.includes('<base href="/">')) throw new Error('index.html : script <script data-prerender="base"> introuvable');

const erreurs = [];
const avertissements = [];
const assetsDemandes = new Set();

function cheminLocal(pathname) {
  const p = path.normalize(path.join(RACINE, decodeURIComponent(pathname)));
  return p.startsWith(RACINE + path.sep) ? p : null;
}

// Chrome croit parler à https://south-boat.com : chaque requête vers ce
// domaine est servie depuis les fichiers locaux. Tout le reste (Google Maps,
// Web3Forms...) est bloqué : le rendu ne dépend pas d'internet.
async function brancherServeurLocal(page) {
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.origin !== SITE) return req.abort("blockedbyclient");
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) {
      return req.respond({ status: 200, contentType: TYPES[".html"], body: COQUILLE });
    }
    const ext = path.extname(url.pathname).toLowerCase();
    // Proxys PHP (disponibilités Cal.com, paiement Mollie) : pas de PHP ici.
    // La page s'affiche alors comme si le service ne répondait pas encore.
    if (ext === ".php") return req.respond({ status: 503, contentType: "application/json", body: '{"error":"pre-rendu"}' });
    const fichier = cheminLocal(url.pathname);
    if (!fichier || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) {
      erreurs.push(`Fichier demandé par la page mais absent : ${url.pathname}`);
      return req.respond({ status: 404, contentType: "text/plain", body: "absent" });
    }
    assetsDemandes.add(url.pathname);
    return req.respond({ status: 200, contentType: TYPES[ext] || "application/octet-stream", body: fs.readFileSync(fichier) });
  });
}

async function rendre(browser, route) {
  const contexte = await browser.createBrowserContext(); // profil vierge : ni langue mémorisée, ni cookies
  const page = await contexte.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  const consoleErreurs = [];
  page.on("pageerror", (e) => consoleErreurs.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_BLOCKED_BY_CLIENT/.test(m.text())) consoleErreurs.push(m.text()); });
  await brancherServeurLocal(page);
  await page.goto(SITE + route, { waitUntil: "networkidle0", timeout: 60000 });
  await page.waitForFunction(() => {
    const r = document.getElementById("root");
    return r && r.children.length > 0 && document.querySelector('meta[name="robots"]');
  }, { timeout: 15000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await new Promise((r) => setTimeout(r, 300));
  if (consoleErreurs.length) erreurs.push(`${route} : erreur JavaScript : ${consoleErreurs.join(" | ")}`);

  const infos = await page.evaluate(() => {
    const meta = (sel) => { const e = document.querySelector(sel); return e ? e.getAttribute("content") : null; };
    const texte = (document.querySelector("main") || document.getElementById("root")).innerText || "";
    return {
      title: document.title,
      description: meta('meta[name="description"]'),
      robots: meta('meta[name="robots"]'),
      canonical: (document.querySelector('link[rel="canonical"]') || {}).href || null,
      ogTitle: meta('meta[property="og:title"]'),
      ogUrl: meta('meta[property="og:url"]'),
      ogDescription: meta('meta[property="og:description"]'),
      twTitle: meta('meta[name="twitter:title"]'),
      twDescription: meta('meta[name="twitter:description"]'),
      h1: document.querySelectorAll("h1").length,
      mots: texte.split(/\s+/).filter(Boolean).length,
      liens: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
      jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
      ids: {
        bateaux: (window.BOATS || []).filter((b) => !b.comingSoon).map((b) => String(b.id)),
        prestations: ((window.ENTRETIEN && window.ENTRETIEN.prestations) || []).map((p) => p.id),
        articles: (window.ARTICLES || []).map((a) => a.id),
        // eslint-disable-next-line no-undef
        itineraires: typeof ITINERARIES !== "undefined" ? ITINERARIES.map((x) => x.id) : [],
      },
    };
  });

  // HTML figé : on retire ce qui ne doit exister qu'au moment de l'exécution.
  const html = await page.evaluate(() => {
    document.querySelectorAll("[data-runtime]").forEach((e) => e.remove());
    document.querySelectorAll('[data-prerender="preprod"], [data-prerender="noscript"]').forEach((e) => e.remove());
    return "<!doctype html>\n" + document.documentElement.outerHTML + "\n";
  });
  await contexte.close();
  return { html, infos };
}

function verifierPage(route, infos, { indexable }) {
  const pb = (m) => erreurs.push(`${route} : ${m}`);
  if (!infos.title) pb("pas de <title>");
  if (!infos.description) pb("pas de meta description");
  if (infos.h1 !== 1) avertissements.push(`${route} : ${infos.h1} balises <h1> (une seule attendue)`);
  if (infos.ogTitle !== infos.twTitle) pb("og:title et twitter:title différents");
  if (infos.ogDescription !== infos.twDescription) pb("og:description et twitter:description différents");
  for (const j of infos.jsonld) { try { JSON.parse(j); } catch { pb("JSON-LD illisible"); } }
  if (indexable) {
    if (!/^index/.test(infos.robots || "")) pb(`robots = « ${infos.robots} », attendu « index, follow »`);
    const attendu = SITE + (route === "/" ? "/" : route);
    if (infos.canonical !== attendu) pb(`canonical = ${infos.canonical}, attendu ${attendu}`);
    if (infos.ogUrl !== attendu) pb(`og:url = ${infos.ogUrl}, attendu ${attendu}`);
  } else if (!/noindex/.test(infos.robots || "")) {
    pb(`robots = « ${infos.robots} », attendu « noindex »`);
  }
}

function fichierDePage(route) {
  if (route === "/") return path.join(SORTIE, "index.html");
  return path.join(SORTIE, "_pages", route.slice(1) + ".html");
}

async function main() {
  const chrome = CHROMES.find((c) => fs.existsSync(c));
  if (!chrome) throw new Error("Chrome introuvable. Indiquer son chemin : CHROME_PATH=/chemin/vers/chrome npm run deploy");
  if (!fs.existsSync(path.join(RACINE, "dist", "boot.js"))) throw new Error("dist/ absent : lancer d'abord npm run build");

  await fsp.rm(SORTIE, { recursive: true, force: true });
  await fsp.mkdir(path.join(SORTIE, "_pages"), { recursive: true });

  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-first-run", "--mute-audio"] });
  const rendus = new Map();
  try {
    // 1) Le portail, qui sert aussi à lire la liste des fiches.
    const portail = await rendre(browser, "/");
    rendus.set("/", portail);
    const { ids } = portail.infos;
    const routes = [
      ...PAGES_FIXES.filter((r) => r !== "/"),
      ...ids.bateaux.map((id) => `/bateau/${id}`),
      ...ids.bateaux.map((id) => `/reservation/${id}`),
      ...ids.prestations.map((id) => `/entretien-bateau/${id}`),
      ...ids.articles.map((id) => `/cap-sud/${id}`),
      ...ids.itineraires.map((id) => `/itineraire/${id}`),
    ];
    // 2) Toutes les autres pages, puis la page introuvable.
    for (const route of routes) {
      process.stdout.write(`  rendu ${route}\n`);
      rendus.set(route, await rendre(browser, route));
    }
    const introuvable = await rendre(browser, ADRESSE_404);
    verifierPage("404", introuvable.infos, { indexable: false });
    await fsp.writeFile(path.join(SORTIE, "404.html"), introuvable.html);
  } finally {
    await browser.close();
  }

  // 3) Écriture + contrôles page par page.
  const titres = new Map();
  for (const [route, { html, infos }] of rendus) {
    const indexable = !NOINDEX_VOULU(route);
    verifierPage(route, infos, { indexable });
    if (indexable) {
      if (titres.has(infos.title)) erreurs.push(`${route} : même <title> que ${titres.get(infos.title)}`);
      titres.set(infos.title, route);
    }
    const f = fichierDePage(route);
    await fsp.mkdir(path.dirname(f), { recursive: true });
    await fsp.writeFile(f, html);
  }

  // 4) Copie des fichiers du site (liste blanche).
  for (const f of FICHIERS) {
    if (!fs.existsSync(path.join(RACINE, f))) { erreurs.push(`Fichier du site manquant : ${f}`); continue; }
    await fsp.copyFile(path.join(RACINE, f), path.join(SORTIE, f));
  }
  for (const d of DOSSIERS) {
    await fsp.cp(path.join(RACINE, d), path.join(SORTIE, d), { recursive: true, filter: (s) => path.basename(s) !== ".DS_Store" });
  }

  // 5) Contrôles d'ensemble.
  for (const s of [...SECRETS, "sb-reservations"]) if (fs.existsSync(path.join(SORTIE, s))) erreurs.push(`FICHIER DE CLÉS COPIÉ PAR ERREUR : ${s}`);
  for (const a of assetsDemandes) if (!fs.existsSync(path.join(SORTIE, decodeURIComponent(a)))) erreurs.push(`Fichier utilisé par le site mais absent de deploy/ : ${a}`);

  // Liens internes : chaque lien doit mener à une page pré-rendue ou à un fichier existant.
  const routesConnues = new Set(rendus.keys());
  for (const [route, { infos }] of rendus) {
    for (const href of infos.liens) {
      if (!href || /^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(href)) {
        if (href && href.startsWith(SITE)) avertissements.push(`${route} : lien interne écrit en absolu (${href})`);
        continue;
      }
      const chemin = new URL(href, SITE + "/").pathname.replace(/\/+$/, "") || "/";
      if (path.extname(chemin)) {
        if (!fs.existsSync(path.join(SORTIE, decodeURIComponent(chemin)))) erreurs.push(`${route} : lien vers un fichier absent (${href})`);
      } else if (!routesConnues.has(chemin)) {
        erreurs.push(`${route} : lien cassé vers ${href} (cette adresse renverrait une 404)`);
      }
    }
  }

  // Sitemap : exactement les pages indexables, et des images qui existent.
  const sitemap = fs.readFileSync(path.join(RACINE, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, "") || "/");
  const indexables = [...rendus.keys()].filter((r) => !NOINDEX_VOULU(r));
  for (const r of indexables) if (!locs.includes(r)) erreurs.push(`sitemap.xml : il manque ${SITE}${r}`);
  for (const l of locs) if (!indexables.includes(l)) erreurs.push(`sitemap.xml : ${SITE}${l} n'est pas une page indexable du site`);
  for (const m of sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
    const p = m[1].replace(SITE, "");
    if (!fs.existsSync(path.join(SORTIE, p))) erreurs.push(`sitemap.xml : image absente ${p}`);
  }

  // 6) Bilan.
  console.log(`\n${rendus.size} pages + 404 pré-rendues dans deploy/`);
  for (const [route, { infos }] of rendus) console.log(`  ${route.padEnd(52)} ${String(infos.mots).padStart(5)} mots  ${infos.robots}`);
  if (avertissements.length) console.log("\nÀ regarder :\n  " + avertissements.join("\n  "));
  if (erreurs.length) {
    console.error("\nÉCHEC, à corriger avant de téléverser :\n  " + [...new Set(erreurs)].join("\n  "));
    process.exit(1);
  }
  console.log("\nOK : téléverser le CONTENU du dossier deploy/ dans public_html/ (voir DEPLOIEMENT.md).");
}

main().catch((e) => { console.error(e); process.exit(1); });
