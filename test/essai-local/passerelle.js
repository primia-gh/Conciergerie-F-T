// Passerelle d'essai : imite, pour le site, les adresses de Supabase.
//   /rest/v1/*    → PostgREST (la vraie base temporaire, avec ses règles d'accès)
//   /auth/v1/*    → connexion du Gérant d'essai (un seul compte)
//   /storage/v1/* → dépôt de photos en mémoire
const http = require("http");
const { signer } = require("./jetons");
const ADMIN = { id: "11111111-1111-4111-8111-111111111111", email: "gerant@exemple.fr", motDePasse: "essai-local" };
const fichiers = new Map();
const utilisateur = () => ({ id: ADMIN.id, aud: "authenticated", role: "authenticated", email: ADMIN.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
const session = () => {
  const access_token = signer({ role: "authenticated", sub: ADMIN.id, aud: "authenticated", email: ADMIN.email });
  return { access_token, token_type: "bearer", expires_in: 2592000, expires_at: Math.floor(Date.now() / 1000) + 2592000, refresh_token: "rafraichir", user: utilisateur() };
};
const lire = (req) => new Promise((ok) => { const m = []; req.on("data", (c) => m.push(c)); req.on("end", () => ok(Buffer.concat(m))); });
const json = (res, code, corps) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(corps)); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const chemin = url.pathname;
  try {
    if (chemin.startsWith("/rest/v1")) {
      const corps = await lire(req);
      const entetes = { ...req.headers, host: "127.0.0.1:54330" };
      const amont = http.request({ host: "127.0.0.1", port: 54330, method: req.method, path: chemin.slice(8) + url.search, headers: entetes }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
      amont.on("error", (e) => json(res, 502, { message: String(e) }));
      amont.end(corps);
      return;
    }
    if (chemin === "/auth/v1/token") {
      const corps = JSON.parse((await lire(req)).toString() || "{}");
      if (url.searchParams.get("grant_type") === "password" && (corps.email !== ADMIN.email || corps.password !== ADMIN.motDePasse)) return json(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials", msg: "Invalid login credentials" });
      return json(res, 200, session());
    }
    if (chemin === "/auth/v1/user") {
      let sub = null;
      try { sub = JSON.parse(Buffer.from((req.headers.authorization || "").split(".")[1] || "", "base64url").toString()).sub; } catch {}
      return sub ? json(res, 200, utilisateur()) : json(res, 401, { msg: "no session" });
    }
    if (chemin === "/auth/v1/logout") return json(res, 204, {});
    if (chemin.startsWith("/storage/v1/object/sign/")) {
      if (req.method === "POST") {
        const depot = chemin.split("/")[5];
        const { paths } = JSON.parse((await lire(req)).toString());
        return json(res, 200, paths.map((p) => (fichiers.has(`${depot}/${p}`) ? { path: p, signedURL: `/object/sign/${depot}/${p}?token=essai`, error: null } : { path: p, signedURL: null, error: "not found" })));
      }
      const f = fichiers.get(chemin.slice("/storage/v1/object/sign/".length));
      if (!f) return json(res, 404, { message: "not found" });
      res.writeHead(200, { "content-type": f.type });
      return res.end(f.contenu);
    }
    if (chemin.startsWith("/storage/v1/object/")) {
      const cle = chemin.slice("/storage/v1/object/".length);
      if (req.method === "POST") { fichiers.set(cle, { contenu: await lire(req), type: req.headers["content-type"] || "application/octet-stream" }); return json(res, 200, { Key: cle }); }
      if (req.method === "DELETE") { const { prefixes = [] } = JSON.parse((await lire(req)).toString() || "{}"); prefixes.forEach((p) => fichiers.delete(`${cle}/${p}`)); return json(res, 200, prefixes.map((name) => ({ name }))); }
    }
    json(res, 404, { message: `non géré : ${req.method} ${chemin}` });
    console.log("NON GERE", req.method, chemin);
  } catch (e) { json(res, 500, { message: String(e) }); console.log("ERREUR", e); }
}).listen(54321, "127.0.0.1", () => console.log("passerelle prête"));
