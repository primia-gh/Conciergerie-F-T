import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { trierIncidents } from "@/lib/incidents";
import { lirePhotos } from "@/server/gestion/photos";
import { VueIncidents, type IncidentAffiche } from "./vue-incidents";

export const metadata: Metadata = { title: "Incidents" };

type Ligne = {
  id: string;
  logement_id: string;
  menage_id: string | null;
  type: string;
  gravite: string | null;
  statut: string;
  description: string;
  cout_estime: string | null;
  cout_reel: string | null;
  declare_par: string;
  created_at: string;
  resolu_le: string | null;
};

export default async function IncidentsPage() {
  const supabase = await createClient();
  const [{ data: logements }, { data: prestataires }, { data: lignes }] = await Promise.all([
    supabase.from("logement").select("id, nom").order("nom").returns<{ id: string; nom: string }[]>(),
    supabase.from("prestataire").select("id, nom, actif").order("nom").returns<{ id: string; nom: string; actif: boolean }[]>(),
    supabase
      .from("incident")
      .select("id, logement_id, menage_id, type, gravite, statut, description, cout_estime, cout_reel, declare_par, created_at, resolu_le")
      .order("created_at", { ascending: false })
      .limit(200)
      .returns<Ligne[]>(),
  ]);

  const incidents = lignes ?? [];
  // Le rôle admin est déjà vérifié par le layout de l'espace : on peut lire le dépôt des photos.
  // Un incident signalé en fin de ménage montre aussi les photos de cette mission.
  const [photosIncident, photosMenage] = await Promise.all([
    lirePhotos(
      "incident",
      incidents.map((i) => i.id),
    ),
    lirePhotos(
      "menage",
      incidents.flatMap((i) => (i.menage_id ? [i.menage_id] : [])),
    ),
  ]);
  const nomPrestataire = new Map((prestataires ?? []).map((p) => [p.id, p.nom]));
  const nombre = (v: string | null) => (v === null ? null : Number(v));

  const affiches = trierIncidents(
    incidents.map(
      (i): IncidentAffiche => ({
        id: i.id,
        logementId: i.logement_id,
        type: i.type,
        gravite: i.gravite,
        statut: i.statut,
        description: i.description,
        coutEstime: nombre(i.cout_estime),
        coutReel: nombre(i.cout_reel),
        // « prestataire:<id> » → son nom ; sinon le Gérant.
        declarePar: i.declare_par.startsWith("prestataire:") ? (nomPrestataire.get(i.declare_par.slice(12)) ?? "un prestataire") : null,
        createdAt: i.created_at,
        resoluLe: i.resolu_le,
        photos: [...(photosIncident.get(i.id) ?? []), ...(i.menage_id ? (photosMenage.get(i.menage_id) ?? []) : [])],
      }),
    ),
  );

  return <VueIncidents logements={logements ?? []} prestataires={(prestataires ?? []).filter((p) => p.actif)} incidents={affiches} />;
}
