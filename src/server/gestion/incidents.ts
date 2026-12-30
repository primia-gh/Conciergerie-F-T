"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { estGravite, estStatut, estType, STATUTS_INCIDENT, type StatutIncident } from "@/lib/incidents";
import { enregistrerPhotos, photosDuFormulaire } from "./photos";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const PAGE = "/admin/incidents";

const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);

function montant(valeur: string): string | null | undefined {
  if (!valeur) return null;
  const n = Number.parseFloat(valeur.replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n < 1_000_000 ? n.toFixed(2) : undefined;
}

function rafraichir(logementId?: string) {
  revalidatePath(PAGE);
  revalidatePath("/admin/dashboard");
  if (logementId) revalidatePath(`/admin/fiches/ft/logements/${logementId}`);
}

/** Déclare un incident sur un logement, avec ses photos. */
export async function declarerIncident(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const logementId = texte(donnees, "logementId", 40);
  const type = donnees.get("type");
  const gravite = donnees.get("gravite");
  const description = texte(donnees, "description", 2000);
  if (!UUID.test(logementId)) return { error: "Choisissez un logement." };
  if (!estType(type) || !estGravite(gravite)) return { error: "Choisissez la nature et la gravité." };
  if (description.length < 5) return { error: "Décrivez le problème en quelques mots." };

  const supabase = await createClient();
  const { data: cree, error } = await supabase
    .from("incident")
    .insert({ logement_id: logementId, type, gravite, description, statut: "ouvert", declare_par: "gerant" })
    .select("id")
    .single<{ id: string }>();
  if (error || !cree) return { error: "L'enregistrement a échoué. Réessayez." };

  await ecrireAuJournal({ activite: "ft", type: "declaration_incident", entiteType: "incident", entiteId: cree.id, decision: `Incident déclaré (${type}, gravité ${gravite})`, auteur: "gerant" });

  const erreurPhotos = await enregistrerPhotos("incident", cree.id, photosDuFormulaire(donnees), "gerant");
  rafraichir(logementId);
  return erreurPhotos ? { error: null, success: `Incident enregistré, mais sans ses photos : ${erreurPhotos}` } : { error: null, success: "Incident enregistré." };
}

/** Fait avancer un incident : ouvert, en cours, résolu. */
export async function changerStatutIncident(incidentId: string, statut: StatutIncident): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(incidentId) || !estStatut(statut)) return;

  const supabase = await createClient();
  const { data: avant } = await supabase.from("incident").select("statut, logement_id").eq("id", incidentId).maybeSingle<{ statut: string; logement_id: string }>();
  if (!avant || avant.statut === statut) return;

  const maintenant = new Date().toISOString();
  await supabase
    .from("incident")
    .update({ statut, resolu_le: statut === "resolu" ? maintenant : null, updated_at: maintenant })
    .eq("id", incidentId);
  await ecrireAuJournal({
    activite: "ft",
    type: "statut_incident",
    entiteType: "incident",
    entiteId: incidentId,
    decision: `Incident : ${STATUTS_INCIDENT[avant.statut as StatutIncident] ?? avant.statut} → ${STATUTS_INCIDENT[statut]}`,
    auteur: "gerant",
  });
  rafraichir(avant.logement_id);
}

/** Suivi d'un incident : gravité, coûts, et photos ajoutées après coup. */
export async function suivreIncident(incidentId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (!UUID.test(incidentId)) return { error: "Incident introuvable." };

  const gravite = donnees.get("gravite");
  const coutEstime = montant(texte(donnees, "coutEstime", 12));
  const coutReel = montant(texte(donnees, "coutReel", 12));
  if (!estGravite(gravite)) return { error: "Choisissez la gravité." };
  if (coutEstime === undefined || coutReel === undefined) return { error: "Les coûts doivent être des nombres, par exemple 120 ou 120,50." };

  const supabase = await createClient();
  const { data: incident } = await supabase.from("incident").select("logement_id").eq("id", incidentId).maybeSingle<{ logement_id: string }>();
  if (!incident) return { error: "Incident introuvable." };

  const { error } = await supabase
    .from("incident")
    .update({ gravite, cout_estime: coutEstime, cout_reel: coutReel, updated_at: new Date().toISOString() })
    .eq("id", incidentId);
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };

  const erreurPhotos = await enregistrerPhotos("incident", incidentId, photosDuFormulaire(donnees), "gerant");
  rafraichir(incident.logement_id);
  return erreurPhotos ? { error: erreurPhotos } : { error: null, success: "Enregistré." };
}

/** Crée une intervention (mission pour un prestataire) à partir d'un incident, qui passe « en cours ». */
export async function planifierIntervention(incidentId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  const date = texte(donnees, "date", 10);
  const prestataireId = texte(donnees, "prestataireId", 40);
  if (!UUID.test(incidentId)) return { error: "Incident introuvable." };
  if (!JOUR.test(date) || Number.isNaN(Date.parse(date))) return { error: "Indiquez la date de l'intervention." };
  if (prestataireId && !UUID.test(prestataireId)) return { error: "Prestataire introuvable." };

  const supabase = await createClient();
  const { data: incident } = await supabase
    .from("incident")
    .select("logement_id, description, statut")
    .eq("id", incidentId)
    .maybeSingle<{ logement_id: string; description: string; statut: string }>();
  if (!incident) return { error: "Incident introuvable." };

  const { data: mission, error } = await supabase
    .from("menage")
    .insert({
      logement_id: incident.logement_id,
      date,
      type: "intervention",
      statut: "planifie",
      prestataire_id: prestataireId || null,
      // Le prestataire lit cette consigne sur sa page : la description de l'incident, tronquée.
      note: incident.description.slice(0, 600),
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !mission) return { error: "L'intervention n'a pas pu être créée. Réessayez." };

  await supabase
    .from("incident")
    .update({ prestataire_id: prestataireId || null, statut: incident.statut === "ouvert" ? "en_cours" : incident.statut, updated_at: new Date().toISOString() })
    .eq("id", incidentId);
  await ecrireAuJournal({ activite: "ft", type: "intervention_incident", entiteType: "incident", entiteId: incidentId, decision: `Intervention planifiée le ${date}`, auteur: "gerant" });
  rafraichir(incident.logement_id);
  revalidatePath("/admin/menages");
  return { error: null, success: "Intervention ajoutée aux missions." };
}
