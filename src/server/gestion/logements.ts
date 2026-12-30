"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { plateformeDuLien } from "@/lib/adapters/pms/ical";
import { PHOTOS_MIN_MAX, lignesChecklist } from "@/lib/menages";
import { enregistrerPhotos, photosDuFormulaire, supprimerPhotoDuDepot } from "./photos";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);
const page = (id: string) => `/admin/fiches/ft/logements/${id}`;

/** Montant saisi → texte pour la base ; `null` si vide ; `undefined` si illisible. */
function montant(valeur: string): string | null | undefined {
  if (!valeur) return null;
  const n = Number.parseFloat(valeur.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n < 100_000 ? n.toFixed(2) : undefined;
}

/** Nombre entier saisi, entre deux bornes ; `null` si vide ; `undefined` si illisible. */
function entier(valeur: string, min: number, max: number): number | null | undefined {
  if (!valeur) return null;
  const n = Number(valeur);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

/** Adresse d'une annonce : vide, ou un lien https de la bonne plateforme. */
function lienAnnonce(valeur: string, plateforme: "airbnb" | "booking"): string | null | undefined {
  if (!valeur) return null;
  return plateformeDuLien(valeur) === plateforme ? valeur : undefined;
}

/** Informations pratiques, tarifs de référence et liens des annonces d'un logement. */
export async function modifierLogement(logementId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (!UUID.test(logementId)) return { error: "Logement introuvable." };

  const nom = texte(donnees, "nom", 100);
  const adresse = texte(donnees, "adresse", 200);
  const heureArrivee = texte(donnees, "heureArrivee", 5);
  const heureDepart = texte(donnees, "heureDepart", 5);
  const capacite = entier(texte(donnees, "capacite", 3), 1, 50);
  const dureeMenage = entier(texte(donnees, "dureeMenage", 4), 15, 600);
  const sejourMinimum = entier(texte(donnees, "sejourMinimum", 3), 1, 365);
  const prixBase = montant(texte(donnees, "prixNuitBase", 12));
  const prixHaute = montant(texte(donnees, "prixNuitHauteSaison", 12));
  const fraisMenage = montant(texte(donnees, "fraisMenage", 12));
  const caution = montant(texte(donnees, "caution", 12));
  const airbnb = lienAnnonce(texte(donnees, "annonceAirbnbUrl", 500), "airbnb");
  const booking = lienAnnonce(texte(donnees, "annonceBookingUrl", 500), "booking");
  // Check-list de fin de ménage : une ligne par point, remise au propre (puces, doublons, lignes vides retirés).
  const checklist = lignesChecklist(String(donnees.get("checklistMenage") ?? "").slice(0, 3000)).join("\n");
  const photosMin = entier(texte(donnees, "photosMenageMin", 2) || "0", 0, PHOTOS_MIN_MAX);

  if (!nom || !adresse) return { error: "Le nom et l'adresse sont obligatoires." };
  if ((heureArrivee && !HEURE.test(heureArrivee)) || (heureDepart && !HEURE.test(heureDepart))) return { error: "Les heures s'écrivent comme 16:00." };
  if (capacite === undefined) return { error: "La capacité doit être un nombre de personnes entre 1 et 50." };
  if (dureeMenage === undefined) return { error: "La durée du ménage s'indique en minutes, entre 15 et 600." };
  if (sejourMinimum === undefined) return { error: "Le séjour minimum s'indique en nuits, entre 1 et 365." };
  if ([prixBase, prixHaute, fraisMenage, caution].includes(undefined)) return { error: "Les montants doivent être des nombres, par exemple 85 ou 85,50." };
  if (photosMin === undefined) return { error: `Le nombre de photos demandées va de 0 à ${PHOTOS_MIN_MAX}.` };
  if (airbnb === undefined) return { error: "Le lien de l'annonce Airbnb doit commencer par https:// et venir d'Airbnb." };
  if (booking === undefined) return { error: "Le lien de l'annonce Booking doit commencer par https:// et venir de Booking." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("logement")
    .update({
      nom,
      adresse,
      capacite,
      heure_arrivee: heureArrivee || null,
      heure_depart: heureDepart || null,
      duree_menage_minutes: dureeMenage,
      sejour_minimum: sejourMinimum,
      prix_nuit_base: prixBase,
      prix_nuit_haute_saison: prixHaute,
      frais_menage: fraisMenage,
      caution,
      annonce_airbnb_url: airbnb,
      annonce_booking_url: booking,
      checklist_menage: checklist || null,
      photos_menage_min: photosMin ?? 0,
      updated_at: new Date().toISOString(),
    })
    .eq("id", logementId);
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };

  await ecrireAuJournal({ activite: "ft", type: "modification_logement", entiteType: "logement", entiteId: logementId, decision: `Informations et tarifs de « ${nom} » modifiés`, auteur: "gerant" });
  revalidatePath(page(logementId));
  revalidatePath("/admin/logements");
  return { error: null, success: "Enregistré." };
}

/** Ajoute des photos à un logement (elles apparaissent aussi dans son livret voyageur). */
export async function ajouterPhotosLogement(logementId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (!UUID.test(logementId)) return { error: "Logement introuvable." };
  const fichiers = photosDuFormulaire(donnees);
  if (fichiers.length === 0) return { error: "Choisissez au moins une photo." };

  const supabase = await createClient();
  const { data: logement } = await supabase.from("logement").select("id").eq("id", logementId).maybeSingle();
  if (!logement) return { error: "Logement introuvable." };

  const erreur = await enregistrerPhotos("logement", logementId, fichiers, "gerant");
  if (erreur) return { error: erreur };
  revalidatePath(page(logementId));
  revalidatePath("/admin/logements");
  return { error: null, success: fichiers.length > 1 ? `${fichiers.length} photos ajoutées.` : "Photo ajoutée." };
}

/** Supprime une photo (de logement ou d'incident) depuis l'espace du Gérant. */
export async function supprimerPhoto(photoId: string, revalider: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(photoId)) return;
  await supprimerPhotoDuDepot(photoId);
  if (revalider.startsWith("/admin/")) revalidatePath(revalider);
}

/**
 * Renouvelle la clé d'un lien envoyé : le guide d'un logement, ou la page d'un
 * propriétaire. L'ancien lien cesse aussitôt de fonctionner.
 */
export async function renouvelerLien(cible: "guide" | "proprietaire", id: string): Promise<void> {
  await assertRole("admin");
  if (!/^[0-9a-f-]{36}$/i.test(id) || (cible !== "guide" && cible !== "proprietaire")) return;
  const supabase = await createClient();
  const jeton = randomBytes(32).toString("hex");
  const maintenant = new Date().toISOString();
  const { error } =
    cible === "guide"
      ? await supabase.from("logement").update({ jeton_guide: jeton, updated_at: maintenant }).eq("id", id)
      : await supabase.from("proprietaire").update({ jeton_acces: jeton, updated_at: maintenant }).eq("id", id);
  if (error) return;
  await ecrireAuJournal({
    activite: "ft",
    type: "lien_renouvele",
    entiteType: cible === "guide" ? "logement" : "proprietaire",
    entiteId: id,
    decision: cible === "guide" ? "Lien du guide voyageur renouvelé" : "Lien de la page du propriétaire renouvelé",
    auteur: "gerant",
  });
  revalidatePath("/admin/fiches", "layout");
}
