import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { aujourdhuiParis } from "@/lib/calendrier";
import { VueRecurrentes } from "./vue-recurrentes";

export const metadata: Metadata = { title: "Tâches récurrentes" };

export default async function TachesRecurrentesPage() {
  const supabase = await createClient();
  const [{ data: logements }, { data: prestataires }, { data: taches }] = await Promise.all([
    supabase.from("logement").select("id, nom").order("nom").returns<{ id: string; nom: string }[]>(),
    supabase.from("prestataire").select("id, nom, actif").order("nom").returns<{ id: string; nom: string; actif: boolean }[]>(),
    supabase
      .from("tache_recurrente")
      .select("id, logement_id, prestataire_id, nom, intervalle, unite, prochaine_date, montant, consignes, actif")
      .order("prochaine_date")
      .returns<
        { id: string; logement_id: string; prestataire_id: string | null; nom: string; intervalle: number; unite: string; prochaine_date: string; montant: string | null; consignes: string | null; actif: boolean }[]
      >(),
  ]);
  return (
    <VueRecurrentes
      aujourdhui={aujourdhuiParis()}
      logements={logements ?? []}
      prestataires={(prestataires ?? []).filter((p) => p.actif).map((p) => ({ id: p.id, nom: p.nom }))}
      taches={(taches ?? []).map((t) => ({
        id: t.id,
        logementId: t.logement_id,
        prestataireId: t.prestataire_id,
        nom: t.nom,
        intervalle: t.intervalle,
        unite: t.unite,
        prochaineDate: t.prochaine_date,
        montant: t.montant === null ? null : Number(t.montant),
        consignes: t.consignes,
        actif: t.actif,
      }))}
    />
  );
}
