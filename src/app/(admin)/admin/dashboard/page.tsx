import type { Metadata } from "next";
import { getCurrentProfile } from "@/server/auth/session";
import { createClient } from "@/lib/supabase/server";
import { VueGerant } from "./vue-gerant";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function AdminDashboardPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const [
    { count: escalades },
    { count: escaladesUrgentes },
    { count: brouillons },
    { count: prospects },
    { count: prospectsTotal },
    { data: reglesAutonomes },
    { data: logements },
  ] = await Promise.all([
    // Boîte de réception : ce qui attend le Gérant.
    supabase.from("demande").select("id", { count: "exact", head: true }).eq("statut", "escalade").is("traite_le", null),
    supabase
      .from("demande")
      .select("id", { count: "exact", head: true })
      .eq("statut", "escalade")
      .eq("escalade_urgente", true)
      .is("traite_le", null),
    supabase.from("demande").select("id", { count: "exact", head: true }).eq("statut", "brouillon_pret").is("traite_le", null),
    supabase.from("proprietaire").select("id", { count: "exact", head: true }).eq("statut", "prospect"),
    supabase.from("bien_prospect").select("id", { count: "exact", head: true }),
    // Tâches de l'assistant qui peuvent agir sans clic du Gérant (celles de /admin/ft/regles).
    supabase
      .from("regle")
      .select("tache, niveau_autonomie")
      .eq("activite", "ft")
      .eq("actif", true)
      .neq("niveau_autonomie", "propose")
      .returns<{ tache: string; niveau_autonomie: string }[]>(),
    supabase.from("logement").select("statut").returns<{ statut: string }[]>(),
  ]);

  return (
    <VueGerant
      d={{
        prenom: profile?.first_name ?? null,
        aTraiter: {
          escalades: escalades ?? 0,
          escaladesUrgentes: escaladesUrgentes ?? 0,
          brouillons: brouillons ?? 0,
          prospects: prospects ?? 0,
        },
        reglesAutonomes: (reglesAutonomes ?? []).map((r) => ({ tache: r.tache, niveau: r.niveau_autonomie })),
        ft: {
          logements: logements?.length ?? 0,
          logementsActifs: (logements ?? []).filter((l) => l.statut === "actif").length,
          prospectsTotal: prospectsTotal ?? 0,
        },
      }}
    />
  );
}
