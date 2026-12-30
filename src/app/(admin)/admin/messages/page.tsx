import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { lireMessagesPrets } from "@/server/gestion/messages-lecture";
import { VueMessages } from "./vue-messages";

export const metadata: Metadata = { title: "Messages aux voyageurs" };

export default async function MessagesPage() {
  const supabase = await createClient();
  const [{ data: modeles }, aEnvoyer] = await Promise.all([
    supabase
      .from("modele_message")
      .select("id, nom, contenu, declencheur, decalage_jours, heure, actif")
      .order("ordre")
      .returns<{ id: string; nom: string; contenu: string; declencheur: string; decalage_jours: number; heure: number; actif: boolean }[]>(),
    lireMessagesPrets(supabase),
  ]);
  return (
    <VueMessages
      modeles={(modeles ?? []).map((m) => ({ id: m.id, nom: m.nom, contenu: m.contenu, declencheur: m.declencheur, decalageJours: m.decalage_jours, heure: m.heure, actif: m.actif }))}
      aEnvoyer={aEnvoyer}
    />
  );
}
