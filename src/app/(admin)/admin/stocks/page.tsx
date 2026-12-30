import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { VueStocks } from "./vue-stocks";

export const metadata: Metadata = { title: "Stocks" };

export default async function StocksPage() {
  const supabase = await createClient();
  const [{ data: logements }, { data: articles }] = await Promise.all([
    supabase.from("logement").select("id, nom").order("nom").returns<{ id: string; nom: string }[]>(),
    supabase
      .from("stock_article")
      .select("id, logement_id, nom, categorie, quantite, seuil_alerte")
      .order("nom")
      .returns<{ id: string; logement_id: string | null; nom: string; categorie: string; quantite: number; seuil_alerte: number }[]>(),
  ]);
  return (
    <VueStocks
      logements={logements ?? []}
      articles={(articles ?? []).map((a) => ({ id: a.id, logementId: a.logement_id, nom: a.nom, categorie: a.categorie, quantite: a.quantite, seuilAlerte: a.seuil_alerte }))}
    />
  );
}
