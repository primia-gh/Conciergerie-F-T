// Refait les captures de la démonstration (public/demo), à partir du site lancé
// sur le banc d'essai local avec les données de donnees-demo.sql.
// Lire README.md (même dossier) avant de lancer : node test/essai-local/demo/capturer.js
//
// Ce script ne touche qu'au banc local (http://localhost:3000) et au dossier
// public/demo du dépôt. Il n'écrit rien ailleurs.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const B = "http://localhost:3000";
const RACINE = path.resolve(__dirname, "../../..");
const PUB = path.join(RACINE, "public");
const OUT = path.join(PUB, "demo");
const L1 = "cccccccc-0000-4000-8000-000000000001";
const PSQL = { PGHOST: "127.0.0.1", PGPORT: "54329", PGUSER: "postgres" };
const sql = (requete) => execFileSync("psql", ["-d", "essai", "-Atc", requete], { env: { ...process.env, ...PSQL } }).toString().trim();

// Adresse du site → écran de la démonstration.
function pageDe(href) {
  let u;
  try { u = new URL(href, B); } catch { return null; }
  if (u.origin !== B) return null;
  const p = u.pathname.replace(/\/$/, "") || "/";
  const h = u.hash.slice(1);
  const t = {
    "/": "accueil", "/proprietaires": "offre", "/login": "connexion", "/admin/dashboard": "aujourdhui", "/admin/menages": "menages",
    "/admin/menages/equipe": "equipe", "/admin/menages/recurrentes": "recurrentes", "/admin/calendrier/import": "import", "/admin/messages": "messages", "/admin/fiches": "logements", "/admin/incidents": "incidents",
    "/admin/stocks": "stocks", "/admin/pilotage": "pilotage", "/admin/facturation": "facturation", "/admin/facturation/reglages": "reglages",
  };
  if (p === "/admin/calendrier") return [u.searchParams.get("sejour") ? "calendrier-sejour" : "calendrier", h];
  if (t[p]) return [t[p], h];
  if (/^\/admin\/facturation\/[0-9a-f-]{36}$/.test(p)) return ["document", h];
  if (/^\/admin\/fiches\/ft\/logements\/[0-9a-f-]{36}$/.test(p)) return ["logement", h];
  if (/^\/equipe\/[0-9a-f]{64}$/.test(p)) return ["prestataire", h];
  if (/^\/sejour\/[0-9a-f]{64}$/.test(p)) return ["sejour", h];
  return null;
}

async function connexion(navigateur) {
  const contexte = await navigateur.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });
  const p = await contexte.newPage();
  await p.goto(B + "/login", { waitUntil: "networkidle" });
  // Compte du banc d'essai (socle-supabase.sql) : il n'existe sur aucune vraie base.
  await p.fill("input[type=email]", "gerant@exemple.fr");
  await p.fill("input[type=password]", "essai-local");
  await p.click("button[type=submit]");
  await p.waitForURL("**/admin/**", { timeout: 60000 });
  await p.close();
  return contexte;
}

// Ce que le SQL ne peut pas créer : les photos (envoyées par le site dans le dépôt du banc) et les documents émis.
async function preparer(avec) {
  const p = await avec.newPage();
  const voir = (t) => p.getByText(t, { exact: false }).first().waitFor({ timeout: 30000 });
  await p.goto(`${B}/admin/fiches/ft/logements/${L1}`, { waitUntil: "networkidle" });
  await p.setInputFiles(`#photos-${L1}`, ["salle-a-manger.jpg", "salon-cadres.jpg", "porte-verte.jpg"].map((f) => path.join(PUB, "ft", f)));
  await p.waitForTimeout(2500);
  await p.getByRole("button", { name: "Envoyer les photos" }).click();
  await voir("3 photos ajoutées.");
  await p.goto(B + "/admin/incidents", { waitUntil: "networkidle" });
  const carte = p.locator("li", { hasText: "chauffe-eau" }).first();
  await carte.getByText("Gravité, coûts et photos").click();
  await carte.locator("input[type=file]").setInputFiles(path.join(PUB, "ft", "salon-cadres.jpg"));
  await p.waitForTimeout(1500);
  await carte.getByRole("button", { name: "Enregistrer" }).click();
  await voir("Enregistré.");
  await p.goto(B + "/admin/facturation", { waitUntil: "networkidle" });
  const proprio = p.locator("li", { hasText: "Camille Roussel" }).first();
  await proprio.getByRole("button", { name: "Émettre le relevé de gestion" }).click();
  await proprio.getByRole("button", { name: "Oui, émettre (définitif)" }).click();
  await voir("Relevé de gestion RG-");
  const presta = p.locator("li", { hasText: "Sophie Lambert" }).first();
  await presta.getByRole("button", { name: "Émettre le relevé de missions" }).click();
  await presta.getByRole("button", { name: "Oui, émettre (définitif)" }).click();
  await voir("Relevé de missions RM-");
  await p.close();
  console.log("préparation : photos et documents en place");
}

(async () => {
  const navigateur = await chromium.launch();
  const avec = await connexion(navigateur);
  const sans = await navigateur.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });
  if (sql("select count(*) from document_facturation") === "0") await preparer(avec);

  const doc = sql("select id from document_facturation where type = 'releve_proprietaire' order by emis_le limit 1");
  const sejour = sql("select id from reservation where nom_voyageur = 'Sarah K.'");
  const jetonSejour = sql("select jeton_sejour from reservation where nom_voyageur = 'Chloé B.'");
  const ECRANS = [
    ["accueil", "/", false], ["offre", "/proprietaires", false], ["connexion", "/login", false],
    ["aujourdhui", "/admin/dashboard", true], ["calendrier", "/admin/calendrier", true], ["calendrier-sejour", `/admin/calendrier?sejour=${sejour}`, true], ["import", "/admin/calendrier/import", true],
    ["messages", "/admin/messages", true], ["menages", "/admin/menages", true], ["recurrentes", "/admin/menages/recurrentes", true], ["equipe", "/admin/menages/equipe", true],
    ["logements", "/admin/fiches", true], ["logement", `/admin/fiches/ft/logements/${L1}`, true],
    ["incidents", "/admin/incidents", true], ["stocks", "/admin/stocks", true], ["pilotage", "/admin/pilotage", true],
    ["facturation", "/admin/facturation", true], ["reglages", "/admin/facturation/reglages", true], ["document", `/admin/facturation/${doc}`, true],
    ["prestataire", "/equipe/" + "a".repeat(64), false], ["sejour", `/sejour/${jetonSejour}`, false],
  ];

  // On ne remplace que les captures : index.html et proto.js sont écrits à la main et restent en place.
  for (const d of ["pages", "css", "media", "assets"]) {
    fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
    fs.mkdirSync(path.join(OUT, d), { recursive: true });
  }
  const fichiers = new Map(); // adresse d'origine → chemin dans la démonstration
  const req = avec.request;
  async function actif(url, dossier) {
    if (fichiers.has(url)) return fichiers.get(url);
    const u = new URL(url, B);
    let corps;
    let ext = path.extname(u.pathname) || ".bin";
    if (u.origin === B && !u.pathname.startsWith("/_next") && !u.pathname.startsWith("/demo") && fs.existsSync(path.join(PUB, u.pathname))) corps = fs.readFileSync(path.join(PUB, u.pathname));
    else {
      const r = await req.get(u.href);
      if (!r.ok()) { console.log("  introuvable", url.slice(0, 80)); return null; }
      corps = await r.body();
      const ct = r.headers()["content-type"] || "";
      if (!/\.(jpg|jpeg|png|webp|svg|woff2|css)$/.test(ext)) ext = ct.includes("jpeg") ? ".jpg" : ct.includes("png") ? ".png" : ct.includes("webp") ? ".webp" : ct.includes("svg") ? ".svg" : ext;
    }
    const nom = crypto.createHash("sha1").update(url.split("?token=")[0]).digest("hex").slice(0, 12) + ext;
    fs.writeFileSync(path.join(OUT, dossier, nom), corps);
    fichiers.set(url, `${dossier}/${nom}`);
    return `${dossier}/${nom}`;
  }
  async function feuille(url) {
    if (fichiers.has(url)) return fichiers.get(url);
    let css = await (await req.get(new URL(url, B).href)).text();
    const refs = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/["']/g, "")).filter((x) => !x.startsWith("data:"));
    for (const ref of new Set(refs)) {
      const rel = await actif(new URL(ref, new URL(url, B)).href, "media");
      if (rel) css = css.split(ref).join("../" + rel);
    }
    const nom = crypto.createHash("sha1").update(url).digest("hex").slice(0, 12) + ".css";
    fs.writeFileSync(path.join(OUT, "css", nom), css);
    fichiers.set(url, "css/" + nom);
    return "css/" + nom;
  }

  for (const [nom, route, connecte] of ECRANS) {
    const p = await (connecte ? avec : sans).newPage();
    await p.goto(B + route, { waitUntil: "networkidle", timeout: 90000 });
    await p.waitForTimeout(1200);
    const hauteur = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < hauteur; y += 500) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(120); }
    await p.waitForTimeout(1700);
    await p.evaluate(() => window.scrollTo(0, 0));
    // Questions fréquentes : le composant d'origine a besoin de JavaScript ; on les fige en éléments natifs <details>.
    for (const bt of await p.locator("button[aria-controls][data-radix-collection-item]").all()) {
      await bt.click();
      await p.waitForTimeout(350);
      await bt.evaluate((el) => { const r = document.getElementById(el.getAttribute("aria-controls")); el.dataset.protoContenu = r ? r.innerHTML : ""; });
    }
    const sortie = await p.evaluate(() => {
      document.querySelectorAll("button[data-proto-contenu]").forEach((bt) => {
        const item = bt.parentElement.parentElement;
        const d = document.createElement("details"); d.className = item.className;
        const s = document.createElement("summary"); s.className = bt.className + " cursor-pointer list-none"; s.innerHTML = bt.innerHTML;
        const c = document.createElement("div"); c.className = "text-fg-muted"; c.innerHTML = bt.dataset.protoContenu;
        d.append(s, c); item.replaceWith(d);
      });
      document.querySelectorAll("script,noscript,link[rel=preload],link[rel=modulepreload],link[rel=icon],link[rel=apple-touch-icon],link[rel=manifest],link[rel=canonical],meta[property^='og:'],meta[name^='twitter:'],next-route-announcer,[data-nextjs-toast],nextjs-portal").forEach((e) => e.remove());
      document.querySelectorAll(".est-visible").forEach((e) => e.classList.remove("est-visible"));
      document.documentElement.classList.add("apparition-active");
      const images = [];
      document.querySelectorAll("img").forEach((img) => {
        let src = img.currentSrc || img.src;
        try { const u = new URL(src, location.href); if (u.pathname === "/_next/image") src = u.searchParams.get("url"); } catch {}
        img.removeAttribute("srcset"); img.removeAttribute("sizes"); img.removeAttribute("decoding");
        img.setAttribute("src", "@@IMG" + images.length + "@@"); images.push(src);
      });
      const feuilles = [];
      document.querySelectorAll("link[rel=stylesheet]").forEach((l) => { feuilles.push(l.getAttribute("href")); l.setAttribute("href", "@@CSS" + (feuilles.length - 1) + "@@"); l.removeAttribute("data-precedence"); });
      const liens = [];
      document.querySelectorAll("a[href]").forEach((a) => { liens.push(a.getAttribute("href")); a.setAttribute("data-proto-n", String(liens.length - 1)); });
      return { html: "<!DOCTYPE html>\n" + document.documentElement.outerHTML, images, feuilles, liens };
    });
    let html = sortie.html;
    for (let i = 0; i < sortie.images.length; i++) { const rel = await actif(sortie.images[i], "assets"); html = html.split("@@IMG" + i + "@@").join(rel ? "../" + rel : ""); }
    for (let i = 0; i < sortie.feuilles.length; i++) { const rel = await feuille(sortie.feuilles[i]); html = html.split("@@CSS" + i + "@@").join("../" + rel); }
    sortie.liens.forEach((href, i) => {
      const cible = href.startsWith("#") ? null : pageDe(href);
      html = html.replace(`data-proto-n="${i}"`, cible ? `data-proto-page="${cible[0]}"${cible[1] ? ` data-proto-ancre="${cible[1]}"` : ""}` : "");
    });
    // Aucune adresse du banc local ne doit rester dans une page publiée.
    html = html.replace(/href="http:\/\/localhost:\d+\/storage[^"]*"/g, 'href="#"').replace(/http:\/\/localhost:\d+/g, "https://conciergerie-f-t.vercel.app");
    html = html.replace("</body>", '<script src="../proto.js"></script></body>');
    fs.writeFileSync(path.join(OUT, "pages", nom + ".html"), html);
    console.log(nom, Math.round(html.length / 1024) + " Ko", sortie.images.length + " image(s)");
    await p.close();
  }
  console.log("fichiers annexes :", fichiers.size);
  await navigateur.close();
})();
