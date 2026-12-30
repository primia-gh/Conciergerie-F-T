import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/service";
import { ajouterJours, aujourdhuiParis } from "@/lib/calendrier";
import { JETON, lignesChecklist } from "@/lib/menages";
import { VueEquipier, type MissionEquipier } from "./vue-equipier";

export const metadata: Metadata = {
  title: { absolute: "Mes missions — Conciergerie F&T" },
  robots: { index: false, follow: false },
};

/**
 * Page du prestataire, SANS connexion : son lien personnel contient un jeton
 * long et aléatoire, seul contrôle d'accès (même principe que /guide/[id]).
 * Lue avec la clé de service, donc on ne sélectionne que ce qu'il a besoin de
 * voir : ses missions, le nom et l'adresse du logement, les consignes. Jamais
 * un code d'accès, un autre prestataire, un voyageur ni un revenu.
 */
export default async function EquipierPage({ params }: PageProps<"/equipe/[jeton]">) {
  const { jeton } = await params;
  if (!JETON.test(jeton)) notFound();

  const supabase = createServiceClient();
  const { data: prestataire } = await supabase.from("prestataire").select("id, nom").eq("jeton", jeton).eq("actif", true).maybeSingle<{ id: string; nom: string }>();
  if (!prestataire) notFound();

  const aujourdhui = aujourdhuiParis();
  const { data: missions } = await supabase
    .from("menage")
    .select("id, logement_id, date, type, statut, montant, note, anomalies_detectees, logement:logement_id(nom, adresse, checklist_menage, photos_menage_min)")
    .eq("prestataire_id", prestataire.id)
    .neq("statut", "annule")
    .gte("date", ajouterJours(aujourdhui, -7))
    .lte("date", ajouterJours(aujourdhui, 30))
    .order("date")
    .returns<
      {
        id: string;
        logement_id: string;
        date: string;
        type: string;
        statut: string;
        montant: string | null;
        note: string | null;
        anomalies_detectees: string | null;
        logement: { nom: string; adresse: string; checklist_menage: string | null; photos_menage_min: number } | null;
      }[]
    >();

  // Une arrivée le jour de la mission : il faut avoir fini avant.
  const logementIds = [...new Set((missions ?? []).map((m) => m.logement_id))];
  const { data: arrivees } =
    logementIds.length > 0
      ? await supabase
          .from("reservation")
          .select("logement_id, date_arrivee")
          .in("logement_id", logementIds)
          .eq("type", "reservation")
          .neq("statut", "annulee")
          .gte("date_arrivee", aujourdhui)
          .returns<{ logement_id: string; date_arrivee: string }[]>()
      : { data: [] };
  const jourDArrivee = new Set((arrivees ?? []).map((a) => `${a.logement_id}|${a.date_arrivee}`));

  return (
    <VueEquipier
      jeton={jeton}
      nom={prestataire.nom}
      aujourdhui={aujourdhui}
      missions={(missions ?? []).map(
        (m): MissionEquipier => ({
          id: m.id,
          date: m.date,
          type: m.type,
          statut: m.statut,
          montant: m.montant === null ? null : Number(m.montant),
          consignes: m.note,
          signalement: m.anomalies_detectees,
          logement: m.logement?.nom ?? "Logement",
          adresse: m.logement?.adresse ?? "",
          arriveeLeMemeJour: jourDArrivee.has(`${m.logement_id}|${m.date}`),
          // Check-list et photos demandées : pour un ménage seulement, pas pour une intervention.
          checklist: m.type === "menage" ? lignesChecklist(m.logement?.checklist_menage ?? null) : [],
          photosDemandees: m.type === "menage" ? (m.logement?.photos_menage_min ?? 0) : 0,
        }),
      )}
    />
  );
}
