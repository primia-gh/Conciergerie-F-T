import "server-only";

import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { cheminPhoto, DEPOT_PHOTOS, MIME, PHOTOS_MAX_PAR_ENVOI, refusPhoto, typeImage, type ContextePhoto } from "@/lib/photos";

/**
 * Dépôt des photos. Toujours avec la clé de service : le dépôt « gestion » n'a
 * aucune règle d'accès, donc rien n'y entre ni n'en sort sans passer par ces
 * fonctions. C'EST À L'APPELANT de vérifier d'abord qui demande
 * (`assertRole("admin")`, jeton du prestataire, logement actif du livret).
 */

const COLONNE: Record<ContextePhoto, "logement_id" | "incident_id" | "menage_id"> = {
  logement: "logement_id",
  incident: "incident_id",
  menage: "menage_id",
};

/** Les fichiers image d'un formulaire (champ `photos`), les champs vides écartés. */
export function photosDuFormulaire(donnees: FormData): File[] {
  return donnees.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
}

/**
 * Vérifie puis enregistre des photos. Tout est contrôlé AVANT le premier envoi :
 * une seule photo refusée et rien n'est enregistré. Renvoie un message d'erreur
 * en clair, ou `null` si tout s'est bien passé.
 */
export async function enregistrerPhotos(contexte: ContextePhoto, rattachementId: string, fichiers: File[], auteur: string): Promise<string | null> {
  if (fichiers.length === 0) return null;
  if (fichiers.length > PHOTOS_MAX_PAR_ENVOI) return `Pas plus de ${PHOTOS_MAX_PAR_ENVOI} photos à la fois.`;

  const pretes: { chemin: string; contenu: ArrayBuffer; mime: string }[] = [];
  for (const fichier of fichiers) {
    const contenu = await fichier.arrayBuffer();
    const type = typeImage(new Uint8Array(contenu.slice(0, 16)));
    const refus = refusPhoto(fichier.size, type);
    if (refus || !type) return refus ?? "Photo refusée.";
    pretes.push({ chemin: cheminPhoto(contexte, rattachementId, randomUUID(), type), contenu, mime: MIME[type] });
  }

  const supabase = createServiceClient();
  for (const photo of pretes) {
    const { error } = await supabase.storage.from(DEPOT_PHOTOS).upload(photo.chemin, photo.contenu, { contentType: photo.mime, upsert: false });
    if (error) return "L'envoi d'une photo a échoué. Réessayez.";
    const { error: erreurLigne } = await supabase.from("photo_gestion").insert({ [COLONNE[contexte]]: rattachementId, chemin: photo.chemin, auteur });
    if (erreurLigne) {
      await supabase.storage.from(DEPOT_PHOTOS).remove([photo.chemin]);
      return "L'enregistrement d'une photo a échoué. Réessayez.";
    }
  }
  return null;
}

export type PhotoAffichee = { id: string; url: string; legende: string | null };

/** Photos d'un ou plusieurs rattachements, avec une adresse d'affichage valable une heure. */
export async function lirePhotos(contexte: ContextePhoto, rattachementIds: string[]): Promise<Map<string, PhotoAffichee[]>> {
  const resultat = new Map<string, PhotoAffichee[]>();
  if (rattachementIds.length === 0) return resultat;

  const supabase = createServiceClient();
  const colonne = COLONNE[contexte];
  const { data: lignes } = await supabase
    .from("photo_gestion")
    .select(`id, chemin, legende, ${colonne}`)
    .in(colonne, rattachementIds)
    .order("created_at")
    .returns<({ id: string; chemin: string; legende: string | null } & Record<string, string>)[]>();
  if (!lignes || lignes.length === 0) return resultat;

  const { data: signees } = await supabase.storage.from(DEPOT_PHOTOS).createSignedUrls(
    lignes.map((l) => l.chemin),
    60 * 60,
  );
  const urlParChemin = new Map((signees ?? []).filter((s) => s.signedUrl && s.path).map((s) => [s.path as string, s.signedUrl]));

  for (const ligne of lignes) {
    const url = urlParChemin.get(ligne.chemin);
    if (!url) continue;
    const cle = ligne[colonne];
    resultat.set(cle, [...(resultat.get(cle) ?? []), { id: ligne.id, url, legende: ligne.legende }]);
  }
  return resultat;
}

/** Supprime une photo : le fichier puis sa ligne. */
export async function supprimerPhotoDuDepot(photoId: string): Promise<void> {
  const supabase = createServiceClient();
  const { data: photo } = await supabase.from("photo_gestion").select("chemin").eq("id", photoId).maybeSingle<{ chemin: string }>();
  if (!photo) return;
  await supabase.storage.from(DEPOT_PHOTOS).remove([photo.chemin]);
  await supabase.from("photo_gestion").delete().eq("id", photoId);
}
