import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { completudeLogement, dernieresVersions } from "@/lib/agent/fiches-modele";
import { lirePhotos } from "@/server/gestion/photos";
import { VueLogement } from "./vue-logement";

export const metadata: Metadata = { title: "Logement" };

type LogementRow = {
  id: string;
  nom: string;
  adresse: string;
  capacite: number | null;
  statut: string;
  proprietaire: { id: string; nom: string; jeton_acces: string } | { id: string; nom: string; jeton_acces: string }[] | null;
  jeton_guide: string;
  heure_arrivee: string | null;
  heure_depart: string | null;
  duree_menage_minutes: number | null;
  checklist_menage: string | null;
  photos_menage_min: number;
  sejour_minimum: number | null;
  prix_nuit_base: string | null;
  prix_nuit_haute_saison: string | null;
  frais_menage: string | null;
  caution: string | null;
  annonce_airbnb_url: string | null;
  annonce_booking_url: string | null;
};
type IncidentRow = { id: string; type: string; gravite: string | null; statut: string; description: string; created_at: string };

type FicheRow = { section: string; contenu: string; version: number; created_at: string };

export default async function AdminLogementPage({ params }: PageProps<"/admin/fiches/ft/logements/[id]">) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [{ data: logement }, { data: fiches }, { data: incidents }] = await Promise.all([
    supabase
      .from("logement")
      .select(
        "id, nom, adresse, capacite, statut, jeton_guide, proprietaire:proprietaire_id(id, nom, jeton_acces), heure_arrivee, heure_depart, duree_menage_minutes, sejour_minimum, prix_nuit_base, prix_nuit_haute_saison, frais_menage, caution, annonce_airbnb_url, annonce_booking_url, checklist_menage, photos_menage_min",
      )
      .eq("id", id)
      .maybeSingle<LogementRow>(),
    supabase
      .from("fiche_connaissance")
      .select("section, contenu, version, created_at")
      .eq("logement_id", id)
      .returns<FicheRow[]>(),
    supabase
      .from("incident")
      .select("id, type, gravite, statut, description, created_at")
      .eq("logement_id", id)
      .neq("statut", "resolu")
      .order("created_at", { ascending: false })
      .returns<IncidentRow[]>(),
  ]);
  if (!logement) notFound();
  // Le rôle admin est déjà vérifié par le layout de l'espace : on peut lire le dépôt des photos.
  const photos = (await lirePhotos("logement", [id])).get(id) ?? [];
  const nombre = (v: string | null) => (v === null ? null : Number(v));

  const dernieres = dernieresVersions(fiches ?? []);
  const parSection = new Map(dernieres.map((f) => [f.section, f]));
  const completude = completudeLogement(dernieres);
  const proprietaire = Array.isArray(logement.proprietaire) ? logement.proprietaire[0] : logement.proprietaire;

  return (
    <VueLogement
      d={{
        logement: {
          id: logement.id,
          nom: logement.nom,
          adresse: logement.adresse,
          capacite: logement.capacite,
          statut: logement.statut,
          jetonGuide: logement.jeton_guide,
        },
        proprietaire: proprietaire ? { id: proprietaire.id, nom: proprietaire.nom, jetonAcces: proprietaire.jeton_acces } : null,
        sections: Object.fromEntries(parSection),
        completude,
        gestion: {
          // « 16:00:00 » en base → « 16:00 » pour le champ de saisie.
          heureArrivee: logement.heure_arrivee?.slice(0, 5) ?? null,
          heureDepart: logement.heure_depart?.slice(0, 5) ?? null,
          dureeMenage: logement.duree_menage_minutes,
          sejourMinimum: logement.sejour_minimum,
          prixNuitBase: nombre(logement.prix_nuit_base),
          prixNuitHauteSaison: nombre(logement.prix_nuit_haute_saison),
          fraisMenage: nombre(logement.frais_menage),
          caution: nombre(logement.caution),
          annonceAirbnbUrl: logement.annonce_airbnb_url,
          annonceBookingUrl: logement.annonce_booking_url,
          checklistMenage: logement.checklist_menage,
          photosMenageMin: logement.photos_menage_min,
        },
        photos,
        incidents: (incidents ?? []).map((i) => ({ id: i.id, type: i.type, gravite: i.gravite, statut: i.statut, description: i.description, createdAt: i.created_at })),
      }}
    />
  );
}
