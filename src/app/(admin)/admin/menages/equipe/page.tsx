import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { COLONNES_MISSION, COLONNES_PRESTATAIRE, versMission, versPrestataire, type LigneMission, type LignePrestataire } from "../donnees";
import { VueEquipe } from "./vue-equipe";

export const metadata: Metadata = { title: "Équipe et paiements" };

export default async function EquipePage() {
  const supabase = await createClient();
  const [{ data: logements }, { data: prestataires }, { data: terminees }] = await Promise.all([
    supabase.from("logement").select("id, nom, prestataire_menage_id, prestataire_remplacant_id").order("nom").returns<{ id: string; nom: string; prestataire_menage_id: string | null; prestataire_remplacant_id: string | null }[]>(),
    supabase.from("prestataire").select(COLONNES_PRESTATAIRE).order("nom").returns<LignePrestataire[]>(),
    // Toutes les missions terminées : sert au total dû à chaque prestataire.
    supabase.from("menage").select(COLONNES_MISSION).eq("statut", "termine").order("date", { ascending: false }).limit(2000).returns<LigneMission[]>(),
  ]);

  return (
    <VueEquipe
      logements={(logements ?? []).map((l) => ({ id: l.id, nom: l.nom, prestataireMenageId: l.prestataire_menage_id, prestataireRemplacantId: l.prestataire_remplacant_id }))}
      prestataires={(prestataires ?? []).map(versPrestataire)}
      terminees={(terminees ?? []).map(versMission)}
    />
  );
}
