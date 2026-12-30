"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { plateformeDuLien } from "@/lib/adapters/pms/ical";
import { nombreDeNuits, aujourdhuiParis } from "@/lib/calendrier";
import { LIBELLE_CAUTION, estStatutCaution } from "@/lib/sejour";
import { mettreAJourMenages } from "./plan-menages";
import { synchroniserCalendriers } from "./synchronisation";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const PAGE = "/admin/calendrier";

const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);

/** Ajoute le lien de calendrier d'une annonce Airbnb ou Booking à un logement, puis le lit une première fois. */
export async function ajouterSource(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const logementId = texte(donnees, "logementId", 40);
  const url = texte(donnees, "url", 2000);
  if (!UUID.test(logementId)) return { error: "Choisissez un logement." };
  const plateforme = plateformeDuLien(url);
  if (!plateforme) {
    return { error: "Ce lien n'est pas reconnu. Collez le lien d'export de calendrier (https) fourni par Airbnb ou Booking." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("calendrier_source").insert({ logement_id: logementId, plateforme, url });
  if (error) {
    return { error: error.code === "23505" ? "Ce lien est déjà enregistré pour ce logement." : "Le lien n'a pas pu être enregistré." };
  }

  await ecrireAuJournal({
    activite: "ft",
    type: "ajout_lien_calendrier",
    entiteType: "logement",
    entiteId: logementId,
    decision: `Lien de calendrier ${plateforme} ajouté`,
    auteur: "gerant",
  });

  const bilan = await synchroniserCalendriers(supabase, logementId);
  await mettreAJourMenages(supabase);
  revalidatePath(PAGE);
  revalidatePath("/admin/menages");
  return bilan.enErreur > 0
    ? { error: null, success: "Lien enregistré, mais sa lecture a échoué : voyez le détail dans la liste des liens." }
    : { error: null, success: "Lien enregistré et calendrier lu." };
}

/** Retire un lien : ses séjours à venir sont annulés (avec leurs ménages) ; ceux en cours ou passés restent. */
export async function retirerSource(sourceId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(sourceId)) return;

  const supabase = await createClient();
  const { data: source } = await supabase
    .from("calendrier_source")
    .select("logement_id, plateforme")
    .eq("id", sourceId)
    .maybeSingle<{ logement_id: string; plateforme: string }>();
  if (!source) return;

  // Les séjours de ce lien qui n'ont pas commencé ne seront plus jamais mis à jour :
  // on les annule (avec leurs ménages) plutôt que de les laisser bloquer le calendrier.
  // Les séjours en cours et passés sont gardés tels quels.
  const maintenant = new Date().toISOString();
  await supabase
    .from("reservation")
    .update({ statut: "annulee", updated_at: maintenant })
    .eq("source_id", sourceId)
    .neq("statut", "annulee")
    .gt("date_arrivee", aujourdhuiParis());
  await supabase.from("calendrier_source").delete().eq("id", sourceId);
  await mettreAJourMenages(supabase);
  await ecrireAuJournal({
    activite: "ft",
    type: "retrait_lien_calendrier",
    entiteType: "logement",
    entiteId: source.logement_id,
    decision: `Lien de calendrier ${source.plateforme} retiré`,
    auteur: "gerant",
  });
  revalidatePath(PAGE);
  revalidatePath("/admin/menages");
}

/** Relit tout de suite tous les liens de calendrier (bouton « Synchroniser », et ouverture de la page). */
export async function synchroniserMaintenant(): Promise<EtatFormulaire> {
  await assertRole("admin");
  try {
    const supabase = await createClient();
    const bilan = await synchroniserCalendriers(supabase);
    await mettreAJourMenages(supabase);
    revalidatePath(PAGE);
    revalidatePath("/admin/menages");
    if (bilan.sources === 0) return { error: null, success: "Aucun lien de calendrier à lire pour l'instant." };
    return bilan.enErreur > 0
      ? { error: `${bilan.enErreur} calendrier(s) n'ont pas pu être lus : voyez le détail dans la liste des liens.` }
      : { error: null, success: `${bilan.lues} calendrier(s) à jour.` };
  } catch {
    return { error: "La synchronisation a échoué. Réessayez dans un instant." };
  }
}

/** Enregistre une réservation directe (ou des dates fermées) saisie par le Gérant. */
export async function creerReservationDirecte(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const logementId = texte(donnees, "logementId", 40);
  const dateArrivee = texte(donnees, "dateArrivee", 10);
  const dateDepart = texte(donnees, "dateDepart", 10);
  const type = donnees.get("type") === "blocage" ? "blocage" : "reservation";
  const nomVoyageur = texte(donnees, "nomVoyageur", 120);
  const note = texte(donnees, "note", 500);
  const personnes = Number.parseInt(texte(donnees, "nombrePersonnes", 3), 10);
  const montant = Number.parseFloat(texte(donnees, "montant", 12).replace(",", "."));

  if (!UUID.test(logementId)) return { error: "Choisissez un logement." };
  if (!JOUR.test(dateArrivee) || !JOUR.test(dateDepart) || Number.isNaN(Date.parse(dateArrivee)) || Number.isNaN(Date.parse(dateDepart))) {
    return { error: "Indiquez une date d'arrivée et une date de départ." };
  }
  const nuits = nombreDeNuits(dateArrivee, dateDepart);
  if (nuits < 1) return { error: "Le départ doit être après l'arrivée." };
  if (nuits > 365) return { error: "Un séjour ne peut pas dépasser un an." };
  if (type === "reservation" && !nomVoyageur) return { error: "Indiquez le nom du voyageur." };

  const supabase = await createClient();
  // Chevauchement : arrivée avant le départ de l'autre ET départ après son arrivée.
  const { data: chevauchements } = await supabase
    .from("reservation")
    .select("id")
    .eq("logement_id", logementId)
    .neq("statut", "annulee")
    .lt("date_arrivee", dateDepart)
    .gt("date_depart", dateArrivee)
    .limit(1);
  if (chevauchements && chevauchements.length > 0) {
    return { error: "Ces dates chevauchent un séjour ou des dates fermées déjà enregistrés pour ce logement." };
  }

  const { data: creee, error } = await supabase
    .from("reservation")
    .insert({
      logement_id: logementId,
      canal: "direct",
      type,
      statut: "confirmee",
      date_arrivee: dateArrivee,
      date_depart: dateDepart,
      nom_voyageur: type === "reservation" ? nomVoyageur : null,
      nombre_personnes: type === "reservation" && personnes > 0 && personnes <= 50 ? personnes : null,
      montant: type === "reservation" && montant >= 0 && montant < 1_000_000 ? montant.toFixed(2) : null,
      note: note || null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !creee) return { error: "L'enregistrement a échoué. Réessayez." };

  await ecrireAuJournal({
    activite: "ft",
    type: type === "blocage" ? "fermeture_dates" : "reservation_directe",
    entiteType: "reservation",
    entiteId: creee.id,
    decision: `${type === "blocage" ? "Dates fermées" : "Réservation directe"} du ${dateArrivee} au ${dateDepart} (${nuits} nuit${nuits > 1 ? "s" : ""})`,
    auteur: "gerant",
  });
  await mettreAJourMenages(supabase);
  revalidatePath(PAGE);
  revalidatePath("/admin/menages");
  return { error: null, success: type === "blocage" ? "Dates fermées enregistrées." : "Réservation enregistrée." };
}

/**
 * Complète un séjour venu d'Airbnb ou de Booking avec ce que leur lien de
 * calendrier ne donne pas : le voyageur, le nombre de personnes, le montant.
 * La lecture suivante des calendriers ne touche pas à ces champs.
 */
export async function completerSejour(reservationId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (!UUID.test(reservationId)) return { error: "Séjour introuvable." };

  const saisi = texte(donnees, "montant", 12);
  const montant = saisi ? Number.parseFloat(saisi.replace(",", ".")) : null;
  const personnes = texte(donnees, "nombrePersonnes", 3);
  const nombre = personnes ? Number(personnes) : null;
  if (montant !== null && !(Number.isFinite(montant) && montant >= 0 && montant < 1_000_000)) return { error: "Le montant doit être un nombre, par exemple 480 ou 480,50." };
  if (nombre !== null && !(Number.isInteger(nombre) && nombre >= 1 && nombre <= 50)) return { error: "Le nombre de personnes est un entier entre 1 et 50." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("reservation")
    .update({
      montant: montant === null ? null : montant.toFixed(2),
      nombre_personnes: nombre,
      nom_voyageur: texte(donnees, "nomVoyageur", 120) || null,
      note: texte(donnees, "note", 500) || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reservationId)
    .eq("type", "reservation");
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };
  revalidatePath(PAGE);
  revalidatePath("/admin/pilotage");
  return { error: null, success: "Enregistré." };
}

/** Annule une réservation directe ou rouvre des dates fermées par le Gérant (jamais une réservation de plateforme). */
export async function annulerReservationDirecte(reservationId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(reservationId)) return;

  const supabase = await createClient();
  const { data: annulee } = await supabase
    .from("reservation")
    .update({ statut: "annulee", updated_at: new Date().toISOString() })
    .eq("id", reservationId)
    .eq("canal", "direct")
    .neq("statut", "annulee")
    .select("id, date_arrivee, date_depart")
    .maybeSingle<{ id: string; date_arrivee: string; date_depart: string }>();
  if (!annulee) return;

  await ecrireAuJournal({
    activite: "ft",
    type: "annulation_reservation_directe",
    entiteType: "reservation",
    entiteId: annulee.id,
    decision: `Annulation du séjour du ${annulee.date_arrivee} au ${annulee.date_depart}`,
    auteur: "gerant",
  });
  await mettreAJourMenages(supabase);
  revalidatePath(PAGE);
  revalidatePath("/admin/menages");
}

/**
 * Crée (ou remplace) le lien de calendrier publié d'un logement. Remplacer le
 * lien coupe aussitôt l'ancien : il faut alors le recoller sur Airbnb et Booking.
 */
export async function creerLienPublie(logementId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(logementId)) return;
  const supabase = await createClient();
  await supabase
    .from("logement")
    .update({ jeton_calendrier: randomBytes(32).toString("hex"), updated_at: new Date().toISOString() })
    .eq("id", logementId);
  await ecrireAuJournal({ activite: "ft", type: "lien_calendrier_publie", entiteType: "logement", entiteId: logementId, decision: "Lien de calendrier publié créé ou renouvelé", auteur: "gerant" });
  revalidatePath(PAGE);
}

/**
 * Note où en est la caution d'un séjour (ou efface le suivi). C'est ce qui
 * débloque, sur la page de séjour du voyageur, l'adresse et le livret quand le
 * logement prévoit une caution.
 */
export async function noterCaution(reservationId: string, statut: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(reservationId) || (statut !== "" && !estStatutCaution(statut))) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("reservation")
    .update({ caution_statut: statut === "" ? null : statut, updated_at: new Date().toISOString() })
    .eq("id", reservationId)
    .eq("type", "reservation");
  if (error) return;
  await ecrireAuJournal({
    activite: "ft",
    type: "caution_sejour",
    entiteType: "reservation",
    entiteId: reservationId,
    decision: estStatutCaution(statut) ? `Caution notée : ${LIBELLE_CAUTION[statut].toLowerCase()}` : "Suivi de la caution effacé",
    auteur: "gerant",
  });
  revalidatePath(PAGE);
}

/** Renouvelle la clé de la page de séjour : le lien déjà envoyé au voyageur cesse aussitôt de fonctionner. */
export async function renouvelerLienSejour(reservationId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(reservationId)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("reservation")
    .update({ jeton_sejour: randomBytes(32).toString("hex"), updated_at: new Date().toISOString() })
    .eq("id", reservationId);
  if (error) return;
  await ecrireAuJournal({ activite: "ft", type: "lien_renouvele", entiteType: "reservation", entiteId: reservationId, decision: "Lien de la page de séjour renouvelé", auteur: "gerant" });
  revalidatePath(PAGE);
}
