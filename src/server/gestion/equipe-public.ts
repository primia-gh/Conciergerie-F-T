"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { JETON, erreurFinMenage, lignesChecklist } from "@/lib/menages";
import { enregistrerPhotos, photosDuFormulaire } from "./photos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EtatMission = { error: string | null; success?: string };

/**
 * Actions de la page du prestataire (/equipe/<jeton>), SANS connexion : le
 * seul contrôle est le jeton de son lien personnel. Chaque action revérifie
 * donc que le jeton désigne un prestataire actif ET que la mission est bien à
 * lui. Elle ne peut que confirmer ou terminer SA mission, y joindre des
 * photos et y signaler un problème : jamais lire ni modifier autre chose.
 */
async function missionDuPrestataire(jeton: string, missionId: string) {
  if (!JETON.test(jeton) || !UUID.test(missionId)) return null;
  const supabase = createServiceClient();
  const { data: prestataire } = await supabase.from("prestataire").select("id").eq("jeton", jeton).eq("actif", true).maybeSingle<{ id: string }>();
  if (!prestataire) return null;
  const { data: mission } = await supabase
    .from("menage")
    .select("id, statut, date, type, logement_id")
    .eq("id", missionId)
    .eq("prestataire_id", prestataire.id)
    .maybeSingle<{ id: string; statut: string; date: string; type: string; logement_id: string }>();
  return mission ? { supabase, prestataire, mission } : null;
}

/** Le prestataire confirme qu'il fera la mission. */
export async function confirmerMission(jeton: string, missionId: string): Promise<void> {
  const acces = await missionDuPrestataire(jeton, missionId);
  if (!acces || acces.mission.statut !== "planifie") return;
  const maintenant = new Date().toISOString();
  await acces.supabase.from("menage").update({ statut: "confirme", confirme_le: maintenant, updated_at: maintenant }).eq("id", missionId).eq("statut", "planifie");
  await ecrireAuJournal({ activite: "ft", type: "confirmation_mission", entiteType: "menage", entiteId: missionId, decision: `Mission du ${acces.mission.date} confirmée`, auteur: `prestataire:${acces.prestataire.id}` });
  revalidatePath(`/equipe/${jeton}`);
  revalidatePath("/admin/menages");
}

/**
 * Le prestataire déclare la mission terminée, avec ses photos et un éventuel
 * problème à signaler. Un problème signalé ouvre un incident pour le Gérant.
 */
export async function terminerMission(jeton: string, missionId: string, _avant: EtatMission, donnees: FormData): Promise<EtatMission> {
  const acces = await missionDuPrestataire(jeton, missionId);
  if (!acces) return { error: "Ce lien n'est plus valable. Demandez-en un nouveau à la conciergerie." };
  if (acces.mission.statut !== "planifie" && acces.mission.statut !== "confirme") return { error: "Cette mission est déjà terminée ou annulée." };

  const anomalie = String(donnees.get("anomalie") ?? "").trim().slice(0, 1000);
  const auteur = `prestataire:${acces.prestataire.id}`;

  // Check-list et photos exigées du logement : revérifiées ici, côté serveur (le
  // formulaire les demande déjà, mais il ne fait pas foi). Elles ne concernent
  // que les ménages, pas les interventions.
  const photos = photosDuFormulaire(donnees);
  let pointsFaits: string[] = [];
  if (acces.mission.type === "menage") {
    const { data: logement } = await acces.supabase
      .from("logement")
      .select("checklist_menage, photos_menage_min")
      .eq("id", acces.mission.logement_id)
      .maybeSingle<{ checklist_menage: string | null; photos_menage_min: number }>();
    const points = lignesChecklist(logement?.checklist_menage ?? null);
    const coches = donnees.getAll("fait").map((v) => Number(String(v)));
    const erreur = erreurFinMenage(points, coches, logement?.photos_menage_min ?? 0, photos.length);
    if (erreur) return { error: erreur };
    pointsFaits = points;
  }
  // Les photos d'abord : si l'une est refusée, la mission reste ouverte et il peut réessayer.
  const erreurPhotos = await enregistrerPhotos("menage", missionId, photos, auteur);
  if (erreurPhotos) return { error: erreurPhotos };

  const maintenant = new Date().toISOString();
  const { error } = await acces.supabase
    .from("menage")
    .update({ statut: "termine", termine_le: maintenant, anomalies_detectees: anomalie || null, checklist: pointsFaits.map((point) => ({ point, fait: true })), updated_at: maintenant })
    .eq("id", missionId)
    .in("statut", ["planifie", "confirme"]);
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };

  if (anomalie) {
    // Texte libre écrit par le prestataire : enregistré tel quel comme une donnée, jamais interprété.
    await acces.supabase.from("incident").insert({
      logement_id: acces.mission.logement_id,
      menage_id: missionId,
      type: "autre",
      description: anomalie,
      statut: "ouvert",
      declare_par: auteur,
    });
  }

  await ecrireAuJournal({
    activite: "ft",
    type: "fin_mission",
    entiteType: "menage",
    entiteId: missionId,
    decision: `Mission du ${acces.mission.date} terminée${anomalie ? ", avec un problème signalé" : ""}`,
    auteur,
  });
  revalidatePath(`/equipe/${jeton}`);
  revalidatePath("/admin/menages");
  revalidatePath("/admin/incidents");
  return { error: null, success: "Merci, c'est noté." };
}
