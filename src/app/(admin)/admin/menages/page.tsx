import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ajouterJours, aujourdhuiParis } from "@/lib/calendrier";
import type { ReservationPourMenage } from "@/lib/menages";
import { lirePhotos } from "@/server/gestion/photos";
import { COLONNES_MISSION, COLONNES_PRESTATAIRE, versMission, versPrestataire, type LigneMission, type LignePrestataire } from "./donnees";
import { VueMenages } from "./vue-menages";

export const metadata: Metadata = { title: "Ménages" };

export default async function MenagesPage() {
  const aujourdhui = aujourdhuiParis();
  const depuis = ajouterJours(aujourdhui, -7);
  const jusqua = ajouterJours(aujourdhui, 21);

  const supabase = await createClient();
  const [{ data: logements }, { data: prestataires }, { data: missions }, { data: reservations }] = await Promise.all([
    supabase.from("logement").select("id, nom, prestataire_menage_id, prestataire_remplacant_id").order("nom").returns<{ id: string; nom: string; prestataire_menage_id: string | null; prestataire_remplacant_id: string | null }[]>(),
    supabase.from("prestataire").select(COLONNES_PRESTATAIRE).order("nom").returns<LignePrestataire[]>(),
    // Les missions de la période, plus toute mission plus ancienne restée ouverte :
    // un retard ne doit jamais disparaître de l'écran.
    supabase
      .from("menage")
      .select(COLONNES_MISSION)
      .or(`and(date.gte.${depuis},date.lte.${jusqua}),and(date.lt.${depuis},statut.in.(planifie,confirme))`)
      .order("date")
      .returns<LigneMission[]>(),
    // Séjours qui arrivent ou partent dans la période : rotations du jour et « arrivée le même jour ».
    supabase
      .from("reservation")
      .select("id, logement_id, type, statut, date_arrivee, date_depart")
      .neq("statut", "annulee")
      .not("date_arrivee", "is", null)
      .gte("date_depart", aujourdhui)
      .lte("date_arrivee", jusqua)
      .returns<{ id: string; logement_id: string; type: string; statut: string; date_arrivee: string; date_depart: string }[]>(),
  ]);

  // Photos envoyées par les prestataires en fin de mission (le rôle admin est vérifié par le layout).
  const photos = await lirePhotos(
    "menage",
    (missions ?? []).filter((m) => m.statut === "termine").map((m) => m.id),
  );

  return (
    <VueMenages
      photos={Object.fromEntries(photos)}
      aujourdhui={aujourdhui}
      logements={(logements ?? []).map((l) => ({ id: l.id, nom: l.nom, prestataireMenageId: l.prestataire_menage_id, prestataireRemplacantId: l.prestataire_remplacant_id }))}
      prestataires={(prestataires ?? []).map(versPrestataire)}
      missions={(missions ?? []).map(versMission)}
      reservations={(reservations ?? []).map(
        (r): ReservationPourMenage => ({ id: r.id, logementId: r.logement_id, type: r.type, statut: r.statut, dateArrivee: r.date_arrivee, dateDepart: r.date_depart }),
      )}
    />
  );
}
