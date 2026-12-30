"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { montantMission, STATUTS_MISSION, type StatutMission } from "@/lib/menages";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const PAGES = ["/admin/menages", "/admin/menages/equipe"];

const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);
const rafraichir = () => PAGES.forEach((p) => revalidatePath(p));
const nouveauJeton = () => randomBytes(32).toString("hex");

/** Montant saisi (« 45 », « 45,50 ») → texte pour la base, `null` si vide, `undefined` si illisible. */
function lireMontant(valeur: string): string | null | undefined {
  if (!valeur) return null;
  const n = Number.parseFloat(valeur.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n < 100_000 ? n.toFixed(2) : undefined;
}

// ───────────────────────── Prestataires ─────────────────────────

/** Ajoute un prestataire, ou modifie celui dont l'identifiant est fourni. */
export async function enregistrerPrestataire(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const id = texte(donnees, "id", 40);
  const nom = texte(donnees, "nom", 120);
  const metier = texte(donnees, "metier", 60) || "Ménage";
  const tarif = lireMontant(texte(donnees, "tarif", 12));
  if (!nom) return { error: "Indiquez le nom du prestataire." };
  if (tarif === undefined) return { error: "Le tarif doit être un nombre, par exemple 45 ou 45,50." };
  if (id && !UUID.test(id)) return { error: "Prestataire introuvable." };

  const fiche = {
    nom,
    metier,
    telephone: texte(donnees, "telephone", 30) || null,
    email: texte(donnees, "email", 160) || null,
    zone: texte(donnees, "zone", 120) || null,
    mode_tarif: donnees.get("modeTarif") === "horaire" ? "horaire" : "forfait",
    tarif,
    updated_at: new Date().toISOString(),
  };

  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("prestataire").update(fiche).eq("id", id);
    if (error) return { error: "La modification a échoué. Réessayez." };
  } else {
    const { data: cree, error } = await supabase.from("prestataire").insert({ ...fiche, jeton: nouveauJeton() }).select("id").single<{ id: string }>();
    if (error || !cree) return { error: "L'ajout a échoué. Réessayez." };
    await ecrireAuJournal({ activite: "ft", type: "ajout_prestataire", entiteType: "prestataire", entiteId: cree.id, decision: `Prestataire « ${nom} » ajouté (${metier})`, auteur: "gerant" });
  }
  rafraichir();
  return { error: null, success: id ? "Prestataire modifié." : "Prestataire ajouté." };
}

/** Un prestataire désactivé ne reçoit plus de mission d'office ; son historique reste. */
export async function activerPrestataire(prestataireId: string, actif: boolean): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(prestataireId)) return;
  const supabase = await createClient();
  await supabase.from("prestataire").update({ actif, updated_at: new Date().toISOString() }).eq("id", prestataireId);
  await ecrireAuJournal({ activite: "ft", type: actif ? "reactivation_prestataire" : "desactivation_prestataire", entiteType: "prestataire", entiteId: prestataireId, decision: actif ? "Prestataire réactivé" : "Prestataire désactivé", auteur: "gerant" });
  rafraichir();
}

/** Remplace le lien personnel du prestataire : l'ancien lien cesse aussitôt de fonctionner. */
export async function renouvelerLienPrestataire(prestataireId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(prestataireId)) return;
  const supabase = await createClient();
  await supabase.from("prestataire").update({ jeton: nouveauJeton(), updated_at: new Date().toISOString() }).eq("id", prestataireId);
  await ecrireAuJournal({ activite: "ft", type: "renouvellement_lien_prestataire", entiteType: "prestataire", entiteId: prestataireId, decision: "Lien personnel renouvelé", auteur: "gerant" });
  rafraichir();
}

/** Choisit le prestataire attitré d'un logement (ou aucun) : il sera proposé d'office pour ses prochains ménages. */
export async function choisirPrestataireAttitre(logementId: string, donnees: FormData): Promise<void> {
  await assertRole("admin");
  const prestataireId = texte(donnees, "prestataireId", 40);
  if (!UUID.test(logementId) || (prestataireId && !UUID.test(prestataireId))) return;
  const supabase = await createClient();
  await supabase.from("logement").update({ prestataire_menage_id: prestataireId || null, updated_at: new Date().toISOString() }).eq("id", logementId);
  rafraichir();
}

/** Choisit le remplaçant d'un logement (ou aucun) : il est proposé quand l'attitré n'a pas confirmé à temps. */
export async function choisirPrestataireRemplacant(logementId: string, donnees: FormData): Promise<void> {
  await assertRole("admin");
  const prestataireId = texte(donnees, "prestataireId", 40);
  if (!UUID.test(logementId) || (prestataireId && !UUID.test(prestataireId))) return;
  const supabase = await createClient();
  await supabase.from("logement").update({ prestataire_remplacant_id: prestataireId || null, updated_at: new Date().toISOString() }).eq("id", logementId);
  rafraichir();
}

// ───────────────────────── Missions ─────────────────────────

type MissionLue = { id: string; statut: string; prestataire_id: string | null; logement_id: string; date: string };

async function lireMission(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const { data } = await supabase.from("menage").select("id, statut, prestataire_id, logement_id, date").eq("id", id).maybeSingle<MissionLue>();
  return data;
}

/** Attribue une mission à un prestataire (ou la remet « à attribuer ») et recalcule son montant. */
export async function attribuerMission(missionId: string, donnees: FormData): Promise<void> {
  await assertRole("admin");
  const prestataireId = texte(donnees, "prestataireId", 40);
  if (!UUID.test(missionId) || (prestataireId && !UUID.test(prestataireId))) return;

  const supabase = await createClient();
  const mission = await lireMission(supabase, missionId);
  if (!mission || mission.statut === "termine" || mission.statut === "annule" || mission.prestataire_id === (prestataireId || null)) return;

  let montant: string | null = null;
  if (prestataireId) {
    const [{ data: p }, { data: l }] = await Promise.all([
      supabase.from("prestataire").select("id, actif, mode_tarif, tarif").eq("id", prestataireId).maybeSingle<{ id: string; actif: boolean; mode_tarif: string; tarif: string | null }>(),
      supabase.from("logement").select("duree_menage_minutes").eq("id", mission.logement_id).maybeSingle<{ duree_menage_minutes: number | null }>(),
    ]);
    if (!p) return;
    const calcule = montantMission({ id: p.id, actif: p.actif, modeTarif: p.mode_tarif, tarif: p.tarif === null ? null : Number(p.tarif) }, l?.duree_menage_minutes ?? null);
    montant = calcule === null ? null : calcule.toFixed(2);
  }

  // Changer de prestataire remet la mission à confirmer.
  await supabase
    .from("menage")
    .update({ prestataire_id: prestataireId || null, montant, statut: "planifie", confirme_le: null, updated_at: new Date().toISOString() })
    .eq("id", missionId);
  await ecrireAuJournal({ activite: "ft", type: "attribution_mission", entiteType: "menage", entiteId: missionId, decision: prestataireId ? `Mission du ${mission.date} attribuée` : `Mission du ${mission.date} remise à attribuer`, auteur: "gerant" });
  rafraichir();
}

/** Change le statut d'une mission depuis l'espace du Gérant (terminer, annuler, rouvrir). */
export async function changerStatutMission(missionId: string, statut: StatutMission): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(missionId) || !STATUTS_MISSION.includes(statut)) return;

  const supabase = await createClient();
  const mission = await lireMission(supabase, missionId);
  if (!mission || mission.statut === statut) return;

  const maintenant = new Date().toISOString();
  await supabase
    .from("menage")
    .update({
      statut,
      termine_le: statut === "termine" ? maintenant : null,
      ...(statut === "planifie" ? { confirme_le: null } : {}),
      // Décision du Gérant : le site ne rétablira pas tout seul une mission qu'il a annulée lui-même.
      annulation_auto: false,
      updated_at: maintenant,
    })
    .eq("id", missionId);
  await ecrireAuJournal({ activite: "ft", type: "statut_mission", entiteType: "menage", entiteId: missionId, decision: `Mission du ${mission.date} : ${mission.statut} → ${statut}`, auteur: "gerant" });
  rafraichir();
}

/** Corrige le montant et les consignes d'une mission. */
export async function modifierMission(missionId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (!UUID.test(missionId)) return { error: "Mission introuvable." };
  const montant = lireMontant(texte(donnees, "montant", 12));
  if (montant === undefined) return { error: "Le montant doit être un nombre, par exemple 45 ou 45,50." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("menage")
    .update({ montant, note: texte(donnees, "note", 600) || null, updated_at: new Date().toISOString() })
    .eq("id", missionId);
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };
  rafraichir();
  return { error: null, success: "Enregistré." };
}

/** Marque une mission terminée comme payée au prestataire (ou annule ce marquage). */
export async function marquerPayee(missionId: string, payee: boolean): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(missionId)) return;
  const supabase = await createClient();
  const mission = await lireMission(supabase, missionId);
  if (!mission || mission.statut !== "termine") return;
  await supabase.from("menage").update({ paye_le: payee ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", missionId);
  await ecrireAuJournal({ activite: "ft", type: "paiement_mission", entiteType: "menage", entiteId: missionId, decision: payee ? `Mission du ${mission.date} marquée payée` : `Mission du ${mission.date} : paiement démarqué`, auteur: "gerant" });
  rafraichir();
}

/** Ajoute une mission à la main : un ménage hors séjour, ou une intervention (réparation, livraison de linge…). */
export async function creerMission(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const logementId = texte(donnees, "logementId", 40);
  const date = texte(donnees, "date", 10);
  const prestataireId = texte(donnees, "prestataireId", 40);
  const type = donnees.get("type") === "intervention" ? "intervention" : "menage";
  const montant = lireMontant(texte(donnees, "montant", 12));
  if (!UUID.test(logementId)) return { error: "Choisissez un logement." };
  if (!JOUR.test(date) || Number.isNaN(Date.parse(date))) return { error: "Indiquez la date de la mission." };
  if (prestataireId && !UUID.test(prestataireId)) return { error: "Prestataire introuvable." };
  if (montant === undefined) return { error: "Le montant doit être un nombre, par exemple 45 ou 45,50." };

  const supabase = await createClient();
  const { data: creee, error } = await supabase
    .from("menage")
    .insert({ logement_id: logementId, date, type, prestataire_id: prestataireId || null, montant, note: texte(donnees, "note", 600) || null, statut: "planifie" })
    .select("id")
    .single<{ id: string }>();
  if (error || !creee) return { error: "L'enregistrement a échoué. Réessayez." };

  await ecrireAuJournal({ activite: "ft", type: "creation_mission", entiteType: "menage", entiteId: creee.id, decision: `${type === "intervention" ? "Intervention" : "Ménage"} ajouté pour le ${date}`, auteur: "gerant" });
  rafraichir();
  return { error: null, success: "Mission ajoutée." };
}

/**
 * Confie une mission non confirmée au remplaçant du logement. C'est le Gérant
 * qui le décide, en un clic : le site ne bascule jamais tout seul, car le
 * prestataire écarté n'en serait pas prévenu.
 */
export async function confierAuRemplacant(missionId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(missionId)) return;
  const supabase = await createClient();
  const mission = await lireMission(supabase, missionId);
  if (!mission || mission.statut !== "planifie") return;
  const { data: logement } = await supabase
    .from("logement")
    .select("prestataire_remplacant_id")
    .eq("id", mission.logement_id)
    .maybeSingle<{ prestataire_remplacant_id: string | null }>();
  const remplacant = logement?.prestataire_remplacant_id;
  if (!remplacant || remplacant === mission.prestataire_id) return;
  const { data: actif } = await supabase.from("prestataire").select("id").eq("id", remplacant).eq("actif", true).maybeSingle<{ id: string }>();
  if (!actif) return;
  // Même chemin qu'une attribution à la main : montant recalculé, mission remise à confirmer, journal.
  const donnees = new FormData();
  donnees.set("prestataireId", remplacant);
  await attribuerMission(missionId, donnees);
}
