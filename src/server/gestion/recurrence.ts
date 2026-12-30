"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { aujourdhuiParis } from "@/lib/calendrier";
import { estUnite, frequenceLisible } from "@/lib/recurrence";
import { genererMissionsRecurrentes } from "./recurrence-generation";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);

function rafraichir() {
  for (const page of ["/admin/menages/recurrentes", "/admin/menages", "/admin/dashboard"]) revalidatePath(page);
}

/**
 * Crée une tâche récurrente (identifiant vide) ou enregistre ses changements,
 * puis crée tout de suite les missions qui tombent dans les trente jours.
 */
export async function enregistrerTache(tacheId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (tacheId !== "" && !UUID.test(tacheId)) return { error: "Tâche introuvable." };

  const nom = texte(donnees, "nom", 100);
  const logementId = texte(donnees, "logementId", 40);
  const prestataireId = texte(donnees, "prestataireId", 40);
  const intervalle = Number(texte(donnees, "intervalle", 4));
  const unite = texte(donnees, "unite", 10);
  const prochaineDate = texte(donnees, "prochaineDate", 10);
  const saisi = texte(donnees, "montant", 12);
  const montant = saisi ? Number.parseFloat(saisi.replace(",", ".")) : null;
  const consignes = texte(donnees, "consignes", 600);
  const actif = donnees.get("actif") === "on";

  if (!nom) return { error: "Donnez un nom à la tâche, par exemple « Inspection »." };
  if (!UUID.test(logementId)) return { error: "Choisissez le logement." };
  if (prestataireId && !UUID.test(prestataireId)) return { error: "Prestataire introuvable." };
  if (!(Number.isInteger(intervalle) && intervalle >= 1 && intervalle <= 365) || !estUnite(unite)) return { error: "Indiquez la fréquence, par exemple tous les 3 mois." };
  if (!JOUR.test(prochaineDate) || Number.isNaN(Date.parse(`${prochaineDate}T00:00:00Z`))) return { error: "Indiquez la date de la prochaine fois." };
  if (prochaineDate < aujourdhuiParis()) return { error: "La prochaine date ne peut pas être dans le passé." };
  if (montant !== null && !(Number.isFinite(montant) && montant >= 0 && montant < 100_000)) return { error: "Le montant doit être un nombre, par exemple 60 ou 60,50." };

  const supabase = await createClient();
  const ligne = {
    nom,
    logement_id: logementId,
    prestataire_id: prestataireId || null,
    intervalle,
    unite,
    prochaine_date: prochaineDate,
    montant: montant === null ? null : montant.toFixed(2),
    consignes: consignes || null,
    actif,
    updated_at: new Date().toISOString(),
  };
  let id = tacheId;
  if (tacheId === "") {
    const { count } = await supabase.from("tache_recurrente").select("id", { count: "exact", head: true });
    if ((count ?? 0) >= 200) return { error: "Deux cents tâches récurrentes au plus : supprimez-en une avant d'en ajouter." };
    const { data, error } = await supabase.from("tache_recurrente").insert(ligne).select("id").single<{ id: string }>();
    if (error || !data) return { error: "L'enregistrement a échoué. Réessayez." };
    id = data.id;
  } else {
    const { error } = await supabase.from("tache_recurrente").update(ligne).eq("id", tacheId);
    if (error) return { error: "L'enregistrement a échoué. Réessayez." };
  }

  await ecrireAuJournal({
    activite: "ft",
    type: "tache_recurrente",
    entiteType: "tache_recurrente",
    entiteId: id,
    decision: `Tâche « ${nom} » ${tacheId === "" ? "créée" : "modifiée"} : ${frequenceLisible(intervalle, unite).toLowerCase()}, prochaine fois le ${prochaineDate}${actif ? "" : ", en pause"}`,
    auteur: "gerant",
  });
  const { creees, erreurs } = actif ? await genererMissionsRecurrentes(supabase, id) : { creees: 0, erreurs: 0 };
  rafraichir();
  if (erreurs > 0) return { error: null, success: "Tâche enregistrée, mais ses missions n'ont pas pu être créées : elles le seront au prochain passage quotidien." };
  const suite = creees === 0 ? "" : creees === 1 ? " Une mission a été créée dans « Ménages »." : ` ${creees} missions ont été créées dans « Ménages ».`;
  return { error: null, success: `${tacheId === "" ? "Tâche ajoutée." : "Enregistré."}${suite}` };
}

/** Supprime une tâche récurrente. Les missions déjà créées restent dans « Ménages ». */
export async function supprimerTache(tacheId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(tacheId)) return;
  const supabase = await createClient();
  const { data: tache } = await supabase.from("tache_recurrente").select("nom").eq("id", tacheId).maybeSingle<{ nom: string }>();
  if (!tache) return;
  const { error } = await supabase.from("tache_recurrente").delete().eq("id", tacheId);
  if (error) return;
  await ecrireAuJournal({ activite: "ft", type: "tache_recurrente", entiteType: "tache_recurrente", entiteId: tacheId, decision: `Tâche « ${tache.nom} » supprimée`, auteur: "gerant" });
  rafraichir();
}
