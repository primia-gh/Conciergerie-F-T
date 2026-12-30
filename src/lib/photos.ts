/**
 * Règles des photos de l'outil de gestion (logement, incident, fin de ménage).
 * « Les pièces jointes reçues sont limitées aux images, contrôlées en taille et
 * stockées hors du serveur applicatif » (cahier des charges, sécurité).
 * Fonctions pures, donc testables.
 */

export const DEPOT_PHOTOS = "gestion";
export const TAILLE_MAX_PHOTO = 5 * 1024 * 1024;
export const PHOTOS_MAX_PAR_ENVOI = 8;

export type TypeImage = "jpeg" | "png" | "webp";
export const MIME: Record<TypeImage, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/**
 * Reconnaît une image à ses premiers octets, jamais à son nom ni au type
 * annoncé par le navigateur (que l'expéditeur choisit librement).
 */
export function typeImage(octets: Uint8Array): TypeImage | null {
  const commence = (...attendu: number[]) => attendu.every((o, i) => octets[i] === o);
  if (commence(0xff, 0xd8, 0xff)) return "jpeg";
  if (commence(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  // « RIFF....WEBP »
  if (commence(0x52, 0x49, 0x46, 0x46) && octets[8] === 0x57 && octets[9] === 0x45 && octets[10] === 0x42 && octets[11] === 0x50) return "webp";
  return null;
}

export type ContextePhoto = "logement" | "incident" | "menage";
const DOSSIER: Record<ContextePhoto, string> = { logement: "logements", incident: "incidents", menage: "menages" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chemin d'une photo dans le dépôt : le nom d'origine du fichier n'y figure jamais. */
export function cheminPhoto(contexte: ContextePhoto, rattachementId: string, photoId: string, type: TypeImage): string {
  if (!UUID.test(rattachementId) || !UUID.test(photoId)) throw new Error("Identifiant de photo invalide.");
  return `${DOSSIER[contexte]}/${rattachementId}/${photoId}.${type === "jpeg" ? "jpg" : type}`;
}

/** Pourquoi une photo est refusée, en clair ; `null` si elle est acceptée. */
export function refusPhoto(taille: number, type: TypeImage | null): string | null {
  if (taille === 0) return "Une photo est vide.";
  if (taille > TAILLE_MAX_PHOTO) return "Une photo dépasse 5 Mo.";
  if (!type) return "Seules les images JPEG, PNG ou WebP sont acceptées.";
  return null;
}
