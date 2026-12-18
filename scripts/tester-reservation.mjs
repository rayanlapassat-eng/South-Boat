#!/usr/bin/env node
// ============================================================
// TEST DU PAIEMENT ET DE LA RÉSERVATION, sans rien toucher de réel.
//
//   npm run build && node scripts/tester-reservation.mjs
//
// Lance le site avec PHP dans un dossier temporaire, de faux serveurs Mollie et
// Cal, et une fausse boîte mail. Web3Forms est intercepté : rien ne sort du Mac.
// Les vrais fichiers de clés ne sont ni lus ni copiés.
// ============================================================
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "sb-resa-"));
const WWW = path.join(TMP, "www"), RESAS = path.join(TMP, "sb-reservations"), MAILS = path.join(TMP, "mails.txt");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let echecs = 0;
const ok = (cond, nom, detail = "") => { console.log((cond ? "  ok     " : "  ÉCHEC  ") + nom + (cond ? "" : "  " + JSON.stringify(detail))); if (!cond) echecs++; };
const mails = () => (fs.existsSync(MAILS) ? fs.readFileSync(MAILS, "utf8") : "").split(/^To: /m).slice(1).map((m) => {
  const sujet = Buffer.from((m.match(/Subject: =\?UTF-8\?B\?([^?]+)/) || [])[1] || "", "base64").toString();
  return { sujet, corps: Buffer.from(m.split(/\r?\n\r?\n/)[1] || "", "base64").toString() };
});

// ---------- Faux Mollie + faux Cal ----------
const faux = { paiements: {}, resas: [], cal: "ok", pris: new Set(), n: 0, creations: [] };
const HEURES = { 1: ["09:00", "+01:00"], 2: ["14:00", "+01:00"], 3: ["09:00", "+01:00"] };
const api = http.createServer((req, res) => {
  let corps = "";
  req.on("data", (d) => (corps += d)).on("end", () => {
    const u = new URL(req.url, "http://x");
    const rep = (code, j) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(j)); };
    if (u.pathname === "/mollie/payments") {
      const b = JSON.parse(corps), id = "tr_test" + ++faux.n;
      faux.creations.push(b);
      faux.paiements[id] = { id, mode: "test", status: "open", amount: b.amount };
      return rep(201, { ...faux.paiements[id], _links: { checkout: { href: b.redirectUrl } } });
    }
    if (u.pathname.startsWith("/mollie/payments/")) {
      const p = faux.paiements[u.pathname.split("/").pop()];
      return p ? rep(200, p) : rep(404, {});
    }
    if (faux.cal === "panne") return rep(503, {});
    if (u.pathname === "/cal/slots") {
      const ev = u.searchParams.get("eventTypeId"), data = {};
      for (let t = Date.parse(u.searchParams.get("start").slice(0, 10)); t <= Date.parse(u.searchParams.get("end")); t += 864e5) {
        const jour = new Date(t).toISOString().slice(0, 10), start = `${jour}T${HEURES[ev][0]}:00.000${HEURES[ev][1]}`;
        if (Date.parse(start) > Date.now() && !faux.pris.has(ev + jour)) data[jour] = [{ start }];
      }
      return rep(200, { status: "success", data });
    }
    if (u.pathname === "/cal/bookings") {
      if (faux.cal === "refus") return rep(409, { error: "slot taken" });
      faux.resas.push(JSON.parse(corps));
      return setTimeout(() => rep(201, { status: "success" }), 300); // laisse le temps à deux appels de se croiser
    }
    rep(404, {});
  });
});
await new Promise((r) => api.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${api.address().port}`;

// ---------- Le site, avec PHP ----------
fs.mkdirSync(WWW);
for (const f of ["cal-proxy.php", "mollie-proxy.php", "sb-lib.php"]) fs.copyFileSync(path.join(RACINE, f), path.join(WWW, f));
for (const f of ["index.html", "styles.css", "fonts.css", "articles.js", "entretien-prestations.js", "avis-clients.js", "cal-api.js", "mollie-api.js", "dist", "vendor", "fonts", "images", "videos"]) fs.symlinkSync(path.join(RACINE, f), path.join(WWW, f));
fs.writeFileSync(path.join(TMP, "mollie-config.php"), `<?php define("MOLLIE_API_KEY","test_faux"); define("MOLLIE_API_BASE","${BASE}/mollie");`);
fs.writeFileSync(path.join(TMP, "cal-config.php"), `<?php define("CAL_API_KEY","faux"); define("CAL_API_BASE","${BASE}/cal"); $EVENT_TYPE_IDS=["halfday-am"=>1,"halfday-pm"=>2,"fullday"=>3];`);
fs.writeFileSync(path.join(TMP, "routeur.php"), `<?php if (is_file(${JSON.stringify(WWW)} . parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH))) return false; header("Content-Type: text/html; charset=utf-8"); readfile(${JSON.stringify(WWW + "/index.html")});`);
const port = await new Promise((r) => { const s = http.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const php = spawn("php", ["-d", `sendmail_path=cat >> '${MAILS}'`, "-d", "display_errors=1", "-S", `127.0.0.1:${port}`, "-t", WWW, path.join(TMP, "routeur.php")], { env: { ...process.env, PHP_CLI_SERVER_WORKERS: "4" }, detached: true, stdio: ["ignore", "ignore", fs.openSync(path.join(TMP, "php.log"), "w")] });
const LOCAL = `http://127.0.0.1:${port}`, SITE = `http://south-boat.test:${port}`;
for (let i = 0; i < 100; i++) { try { if ((await fetch(LOCAL + "/cal-proxy.php?action=ping")).ok) break; } catch { /* pas encore prêt */ } await new Promise((r) => setTimeout(r, 50)); }

const jourDans = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const J = jourDans(20);
const appel = async (chemin, corps, forme) => {
  const r = await fetch(LOCAL + "/" + chemin, corps ? { method: "POST", body: forme ? new URLSearchParams(corps) : JSON.stringify(corps) } : {});
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { illisible: t.slice(0, 300) }; }
  return { code: r.status, ...j };
};
const demande = (plus = {}) => ({ method: "creditcard", boatId: 1, boatName: "Mochi", amount: 1, returnUrl: LOCAL + "/reservation/1?mollie=return", reference: "Test",
  booking: { event: "halfday-pm", start: `${J}T14:00:00.000+01:00`, name: "Léa Test", email: "lea@example.com", phone: "0612345678", metadata: { boatId: 1 } },
  mail: { subject: "Nouvelle réservation", message: "Coordonnées été" }, ...plus });
const fichiers = () => (fs.existsSync(RESAS) ? fs.readdirSync(RESAS).filter((f) => f.endsWith(".json")) : []);
const lire = (id) => fs.readFileSync(path.join(RESAS, id + ".json"), "utf8");

let browser;
try {
  console.log("\nServeur");
  let c = await appel("mollie-proxy.php?action=create", demande());
  ok(c.code === 200 && c.paymentId, "paiement créé", c);
  ok(faux.creations[0].amount.value === "90.00", "acompte fixé à 90 € par le serveur (le navigateur demandait 1 €)", faux.creations[0]);
  let s = await appel("mollie-proxy.php?action=status&id=" + c.paymentId);
  ok(!s.paid && faux.resas.length === 0, "pas payé : rien de réservé", s);
  faux.paiements[c.paymentId].status = "paid";
  const [w1, s1, w2] = await Promise.all([appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true), appel("mollie-proxy.php?action=status&id=" + c.paymentId), appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true)]);
  ok(w1.code === 200 && w2.code === 200 && s1.reservation === "faite" && s1.mailSent, "payé, webhook et retour client en même temps", [w1, s1, w2]);
  ok(faux.resas.length === 1 && mails().length === 1, "une seule réservation et un seul e-mail", [faux.resas.length, mails().length]);
  ok(faux.resas[0]?.eventTypeId === 2 && faux.resas[0]?.attendee.phoneNumber === "+33612345678", "bon créneau, téléphone au format +33", faux.resas[0]);
  ok(mails()[0]?.sujet.startsWith("[TEST]") && mails()[0]?.corps.includes("Coordonnées été") && mails()[0]?.corps.includes("90.00 EUR"), "e-mail lisible, marqué [TEST]", mails()[0]);
  ok(!lire(c.paymentId).includes("lea@"), "coordonnées effacées du serveur après réservation");

  faux.cal = "refus"; c = await appel("mollie-proxy.php?action=create", demande()); faux.paiements[c.paymentId].status = "paid";
  s = await appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true);
  let s2 = await appel("mollie-proxy.php?action=status&id=" + c.paymentId);
  ok(s.code === 200 && s2.reservation === "echec" && mails().length === 2 && mails()[1].sujet.includes("À TRAITER"), "créneau pris entre-temps : alerte à South Boat", [s, s2, mails()[1]?.sujet]);

  faux.cal = "ok"; c = await appel("mollie-proxy.php?action=create", demande()); faux.paiements[c.paymentId].status = "paid"; faux.cal = "panne";
  s = await appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true); s2 = await appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true);
  ok(s.code === 503 && s2.code === 503 && mails().length === 3, "Cal en panne : Mollie rappellera, une seule alerte", [s, s2, mails().length]);
  const refus = await appel("mollie-proxy.php?action=create", demande());
  ok(refus.code === 503 && !refus.checkoutUrl, "Cal en panne : paiement refusé avant débit", refus);
  faux.cal = "ok"; s = await appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true);
  ok(s.code === 200 && faux.resas.length === 2 && mails().length === 4, "Cal revenu : réservation faite au rappel", [s, faux.resas.length, mails().length]);

  c = await appel("mollie-proxy.php?action=create", demande()); faux.paiements[c.paymentId].status = "canceled";
  await appel("mollie-proxy.php?action=webhook", { id: c.paymentId }, true);
  ok(!fichiers().includes(c.paymentId + ".json"), "paiement annulé : coordonnées effacées");

  const avant = fichiers().length, nb = faux.creations.length;
  faux.pris.add("2" + J); c = await appel("mollie-proxy.php?action=create", demande()); faux.pris.clear();
  ok(c.code === 409, "créneau déjà pris : refusé avant paiement", c);
  for (const [nom, plus] of [["Wero", { method: "wero" }], ["bateau inconnu", { boatId: 2 }], ["retour vers un autre site", { returnUrl: "https://exemple.com/" }], ["réservation absente", { booking: null }]]) {
    c = await appel("mollie-proxy.php?action=create", demande(plus)); ok(c.code === 400, "refusé : " + nom, c);
  }
  ok(fichiers().length === avant && faux.creations.length === nb, "aucune trace des demandes refusées");
  s = await appel("mollie-proxy.php?action=webhook", { id: "tr_inconnu" }, true); ok(s.code === 200, "webhook d'un paiement inconnu ignoré", s);
  s = await appel("cal-proxy.php?action=book", { event: "fullday", start: `${J}T09:00:00.000+01:00`, name: "V", email: "v@example.com" });
  ok(s.code === 201 && faux.resas.length === 3, "virement : réservation directe toujours possible", s);

  console.log("\nNavigateur");
  faux.resas.length = 0; fs.rmSync(MAILS, { force: true });
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--mute-audio", "--host-resolver-rules=MAP south-boat.test 127.0.0.1"] });
  let web3 = 0, proxyCoupe = false; const erreursJs = [];
  const ouvrir = async () => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 1280, height: 900 });
    page.on("pageerror", (e) => erreursJs.push(String(e.message || e)));
    await page.setRequestInterception(true);
    page.on("request", (q) => {
      if (q.url().startsWith("https://api.web3forms.com")) { web3++; return q.respond({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, contentType: "application/json", body: '{"success":true}' }); }
      if (!q.url().startsWith(SITE) && !/^(data|blob):/.test(q.url())) return q.abort();
      if (proxyCoupe && q.url().includes(".php")) return q.respond({ status: 500, body: "" });
      q.continue();
    });
    return page;
  };
  const clic = async (page, texte, sel = "button") => {
    const h = await page.waitForFunction((x, y) => [...document.querySelectorAll(y)].find((b) => b.innerText.trim().toLowerCase().startsWith(x.toLowerCase()) && !b.disabled), { timeout: 8000 }, texte, sel);
    await h.evaluate((b) => b.click());
  };
  const attendre = (page, texte) => page.waitForFunction((x) => document.body.innerText.toLowerCase().includes(x.toLowerCase()), { timeout: 20000 }, texte).then(() => true, () => false);
  const jourN = Number(J.slice(8)), moisSuivant = J.slice(0, 7) !== jourDans(0).slice(0, 7);

  // Page Disponibilités : un jour complet, un jour partiel.
  for (const e of "123") faux.pris.add(e + jourDans(21)); faux.pris.add("1" + J); faux.pris.add("3" + J);
  const page = await ouvrir();
  await page.goto(SITE + "/disponibilites"); await attendre(page, "jours complets");
  if (moisSuivant) await page.click('[aria-label="Mois suivant"]');
  const classe = (iso) => page.waitForFunction((n) => { const b = [...document.querySelectorAll(".pc-day")].find((x) => x.querySelector(".pc-day-num").textContent === String(n)); return b && !b.className.includes("past") && b.className; }, { timeout: 8000 }, Number(iso.slice(8))).then((h) => h.jsonValue(), () => "jamais chargé");
  ok((await classe(J)).includes("partial"), "Disponibilités : jour en partie pris", await classe(J));
  if (jourDans(21).slice(0, 7) === J.slice(0, 7)) ok((await classe(jourDans(21))).includes("booked"), "Disponibilités : jour complet", await classe(jourDans(21)));
  if (process.env.CAPTURES) await page.screenshot({ path: path.join(process.env.CAPTURES, "disponibilites.png") });
  await page.evaluate((n) => [...document.querySelectorAll(".pc-day")].find((x) => x.querySelector(".pc-day-num").textContent === String(n)).click(), jourN);
  await clic(page, "Après-midi", ".pc-modal-slot");

  // Tunnel : la date arrive avec son heure ; changer d'horaire la retire si elle est prise.
  ok(await attendre(page, "Créneau sélectionné"), "tunnel : date reprise de la page Disponibilités");
  await clic(page, "Matin", ".seg-btn");
  ok(await page.waitForFunction(() => !document.body.innerText.includes("Créneau sélectionné") && !document.body.innerText.includes("Chargement des")).then(() => page.evaluate(() => [...document.querySelectorAll(".step-actions button")].pop().disabled)), "tunnel : matin déjà pris, impossible de continuer");
  await clic(page, "Après-midi", ".seg-btn");
  await page.waitForFunction(() => !document.body.innerText.includes("Chargement des"));
  await page.evaluate((n) => [...document.querySelectorAll(".step-card button")].find((b) => b.innerText.trim() === String(n) && !b.disabled).click(), jourN);
  const remplir = async (p) => {
    await clic(p, "Continuer"); await attendre(p, "Options & participants");
    await clic(p, "Avec skipper", "button, label");
    await clic(p, "Îles de Lérins", "button, label");
    await clic(p, "Continuer"); await clic(p, "Réserver", ".step-actions button");
    await p.waitForSelector('.step-card input[type="email"]');
    const champs = await p.$$(".step-card .form-grid input");
    for (const h of champs) {
      const type = await h.evaluate((e) => e.type);
      if (type === "date") await h.evaluate((e) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "1990-05-04"); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); });
      else await h.type(type === "email" ? "lea@example.com" : type === "tel" ? "0612345678" : "Test");
    }
    await clic(p, "Aller au paiement"); await attendre(p, "Paiement de l'acompte");
  };
  await remplir(page);
  ok(!(await page.evaluate(() => /wero/i.test(document.body.innerText + document.querySelector(".pay-methods").innerHTML))), "Wero n'est plus proposé");
  if (process.env.CAPTURES) await page.screenshot({ path: path.join(process.env.CAPTURES, "paiement.png") });
  await clic(page, "Carte bancaire");

  // Serveur coupé : jamais de faux paiement.
  const etat = await page.evaluate(() => JSON.stringify(localStorage));
  proxyCoupe = true; await clic(page, "Payer maintenant");
  ok(await attendre(page, "Service momentanément indisponible") && !(await page.evaluate(() => document.body.innerText.includes("Paiement confirmé"))) && !etat.includes("tr_"), "serveur coupé : aucun paiement simulé");
  proxyCoupe = false;

  // Paiement payé au moment du retour (le faux Mollie renvoie directement sur le site).
  const payer = async (p, statut) => { const n = faux.n + 1; const t = setInterval(() => { if (faux.paiements["tr_test" + n]) { faux.paiements["tr_test" + n].status = statut; clearInterval(t); } }, 5); await clic(p, "Payer maintenant"); await p.waitForFunction(() => location.search.includes("mollie") || /confirm|abouti/i.test(document.body.innerText), { timeout: 15000 }).catch(() => {}); };
  await payer(page, "canceled");
  ok(await attendre(page, "n'a pas abouti"), "paiement annulé : le client peut réessayer");
  faux.cal = "ok"; await payer(page, "paid");
  ok(await attendre(page, "Réservation confirmée"), "paiement réussi : réservation confirmée");
  ok(faux.resas.length === 1 && faux.resas[0].eventTypeId === 2 && mails().length === 1 && web3 === 0, "une réservation l'après-midi, un e-mail, pas de doublon Web3Forms", [faux.resas.length, mails().length, web3]);
  ok(/^https:\/\/south-boat\.test:\d+\/mollie-proxy\.php\?action=webhook$/.test(faux.creations.at(-1).webhookUrl), "adresse de rappel donnée à Mollie en https", faux.creations.at(-1).webhookUrl);
  ok(new URL(page.url()).search === "" && (await page.evaluate(() => localStorage.getItem("sb_mollie_pending"))) === null, "coordonnées effacées du navigateur");

  // Payé, mais Cal refuse le créneau.
  const p2 = await ouvrir(); faux.pris.clear();
  await p2.goto(SITE + "/disponibilites"); await attendre(p2, "jours complets"); if (moisSuivant) await p2.click('[aria-label="Mois suivant"]');
  await p2.waitForFunction((n) => { const b = [...document.querySelectorAll(".pc-day.avail")].find((x) => x.querySelector(".pc-day-num").textContent === String(n)); if (b) b.click(); return !!b; }, {}, jourN);
  await clic(p2, "Journée complète", ".pc-modal-slot"); await attendre(p2, "Créneau sélectionné"); await remplir(p2); await clic(p2, "Carte bancaire");
  faux.cal = "refus"; await payer(p2, "paid");
  ok(await attendre(p2, "Votre acompte est bien reçu"), "payé mais créneau refusé : message clair");
  ok(!(await p2.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.innerText.includes("Payer maintenant")))), "impossible de payer deux fois");
  if (process.env.CAPTURES) await p2.screenshot({ path: path.join(process.env.CAPTURES, "acompte-recu-creneau-refuse.png") });
  faux.cal = "ok";

  // Disponibilités avec serveur coupé.
  proxyCoupe = true; const p3 = await ouvrir(); await p3.goto(SITE + "/disponibilites");
  ok(await attendre(p3, "ne s'affichent pas") && (await p3.evaluate(() => document.querySelectorAll(".pc-day.avail").length)) === 0, "serveur coupé : aucun jour affiché libre à tort");
  ok(erreursJs.length === 0, "aucune erreur JavaScript", erreursJs);
  ok(!/Warning|Fatal|Deprecated|Notice/.test(fs.readFileSync(path.join(TMP, "php.log"), "utf8")), "aucune alerte PHP", fs.readFileSync(path.join(TMP, "php.log"), "utf8").match(/.*(Warning|Fatal|Deprecated|Notice).*/g));
} catch (e) { echecs++; console.error("  ÉCHEC  test interrompu :", e); } finally {
  if (browser) await browser.close();
  try { process.kill(-php.pid); } catch { /* déjà arrêté */ } // le groupe entier : PHP et ses 4 processus
  api.closeAllConnections(); api.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
