// Jetons signés avec le secret de la base temporaire (aucun rapport avec la production).
const crypto = require("crypto");
const SECRET = "secret-de-la-base-temporaire-32-caracteres-minimum";
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
function signer(claims) {
  const tete = b64({ alg: "HS256", typ: "JWT" });
  const corps = b64({ iss: "essai", iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 * 24 * 30, ...claims });
  const sig = crypto.createHmac("sha256", SECRET).update(`${tete}.${corps}`).digest("base64url");
  return `${tete}.${corps}.${sig}`;
}
module.exports = { SECRET, signer };
if (require.main === module) console.log(JSON.stringify({ anon: signer({ role: "anon" }), service: signer({ role: "service_role" }) }));
