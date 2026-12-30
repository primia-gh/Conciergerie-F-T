import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { aujourdhuiParis, decalerMois, moisAffiche } from "@/lib/calendrier";
import { facturationDuMois } from "@/server/gestion/facturation-donnees";
import { VueFacturation } from "./vue-facturation";

export const metadata: Metadata = { title: "Facturation" };

export default async function FacturationPage({ searchParams }: PageProps<"/admin/facturation">) {
  const params = await searchParams;
  const aujourdhui = aujourdhuiParis();
  // Par défaut, le dernier mois terminé : c'est celui qu'on facture.
  const moisPrecedent = decalerMois(aujourdhui.slice(0, 7), -1);
  const mois = moisAffiche(typeof params.mois === "string" ? params.mois : moisPrecedent, aujourdhui);
  const donnees = await facturationDuMois(await createClient(), mois);
  return <VueFacturation mois={mois} moisPrecedent={moisPrecedent} termine={mois < aujourdhui.slice(0, 7)} donnees={donnees} />;
}
