import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ajouterJours, aujourdhuiParis, enchainements, joursDuMois, moisAffiche, nuitsIsolees, type Sejour } from "@/lib/calendrier";
import { lireMessagesPrets } from "@/server/gestion/messages-lecture";
import { VueCalendrier, type LogementCalendrier, type SejourCalendrier, type SourceCalendrier } from "./vue-calendrier";

export const metadata: Metadata = { title: "Calendrier" };

/** Masque le lien enregistré : on ne montre que le site, jamais la clé qu'il contient. */
function lienMasque(url: string): string {
  try {
    return `${new URL(url).hostname}/…`;
  } catch {
    return "lien illisible";
  }
}

export default async function CalendrierPage({ searchParams }: PageProps<"/admin/calendrier">) {
  const params = await searchParams;
  const aujourdhui = aujourdhuiParis();
  const mois = moisAffiche(typeof params.mois === "string" ? params.mois : undefined, aujourdhui);
  const jours = joursDuMois(mois);
  // Fenêtre lue : le mois affiché, élargie aux sept prochains jours (arrivées et départs à venir).
  const du = jours[0] < aujourdhui ? jours[0] : aujourdhui;
  const finMois = ajouterJours(jours[jours.length - 1], 1);
  const dans7Jours = ajouterJours(aujourdhui, 7);
  const au = finMois > dans7Jours ? finMois : dans7Jours;

  const supabase = await createClient();
  const [{ data: logements }, { data: reservations }, { data: sources }] = await Promise.all([
    supabase
      .from("logement")
      .select("id, nom, statut, jeton_calendrier")
      .order("nom")
      .returns<{ id: string; nom: string; statut: string; jeton_calendrier: string | null }[]>(),
    supabase
      .from("reservation")
      .select("id, logement_id, canal, type, statut, date_arrivee, date_depart, nom_voyageur, nombre_personnes, montant, note, jeton_sejour, caution_statut, arrivee_prevue, personnes_annoncees, message_voyageur, precheckin_le")
      .neq("statut", "annulee")
      .not("date_arrivee", "is", null)
      .not("date_depart", "is", null)
      .gt("date_depart", du)
      .lt("date_arrivee", au)
      .order("date_arrivee")
      .returns<
        {
          id: string;
          logement_id: string;
          canal: string | null;
          type: string;
          statut: string;
          date_arrivee: string;
          date_depart: string;
          jeton_sejour: string;
          caution_statut: string | null;
          arrivee_prevue: string | null;
          personnes_annoncees: number | null;
          message_voyageur: string | null;
          precheckin_le: string | null;
          nom_voyageur: string | null;
          nombre_personnes: number | null;
          montant: string | null;
          note: string | null;
        }[]
      >(),
    supabase
      .from("calendrier_source")
      .select("id, logement_id, plateforme, url, derniere_synchronisation, derniere_erreur")
      .order("created_at")
      .returns<
        { id: string; logement_id: string; plateforme: string; url: string; derniere_synchronisation: string | null; derniere_erreur: string | null }[]
      >(),
  ]);

  const sejours: SejourCalendrier[] = (reservations ?? []).map((r) => ({
    id: r.id,
    logementId: r.logement_id,
    canal: r.canal,
    type: r.type,
    statut: r.statut,
    dateArrivee: r.date_arrivee,
    dateDepart: r.date_depart,
    nomVoyageur: r.nom_voyageur,
    nombrePersonnes: r.nombre_personnes,
    montant: r.montant === null ? null : Number(r.montant),
    note: r.note,
    jetonSejour: r.jeton_sejour,
    cautionStatut: r.caution_statut,
    arriveePrevue: r.arrivee_prevue,
    personnesAnnoncees: r.personnes_annoncees,
    messageVoyageur: r.message_voyageur,
    precheckinLe: r.precheckin_le,
  })) satisfies Sejour[];

  // À surveiller : calculé sur les soixante prochains jours, quel que soit le mois affiché.
  const horizon = ajouterJours(aujourdhui, 60);
  const { data: prochains } = await supabase
    .from("reservation")
    .select("id, logement_id, canal, type, statut, date_arrivee, date_depart")
    .neq("statut", "annulee")
    .not("date_arrivee", "is", null)
    .not("date_depart", "is", null)
    .gte("date_depart", aujourdhui)
    .lte("date_arrivee", horizon)
    .limit(2000)
    .returns<{ id: string; logement_id: string; canal: string | null; type: string; statut: string; date_arrivee: string; date_depart: string }[]>();
  const aVenir: Sejour[] = (prochains ?? []).map((r) => ({ id: r.id, logementId: r.logement_id, canal: r.canal, type: r.type, statut: r.statut, dateArrivee: r.date_arrivee, dateDepart: r.date_depart }));
  const aSurveiller = { nuits: nuitsIsolees(aVenir, aujourdhui, horizon), memeJour: enchainements(aVenir, aujourdhui, ajouterJours(aujourdhui, 14)) };

  // Messages prêts pour le séjour ouvert : tous les modèles remplis, envoyés ou non.
  const idOuvert = typeof params.sejour === "string" && /^[0-9a-f-]{36}$/i.test(params.sejour) ? params.sejour : null;
  const messagesDuSejour = idOuvert ? await lireMessagesPrets(supabase, { sejourId: idOuvert }) : [];

  return (
    <VueCalendrier
      mois={mois}
      aujourdhui={aujourdhui}
      logements={(logements ?? []).map((l): LogementCalendrier => ({ id: l.id, nom: l.nom, statut: l.statut, jetonCalendrier: l.jeton_calendrier }))}
      sejours={sejours}
      sources={(sources ?? []).map(
        (s): SourceCalendrier => ({
          id: s.id,
          logementId: s.logement_id,
          plateforme: s.plateforme,
          lien: lienMasque(s.url),
          derniereSynchronisation: s.derniere_synchronisation,
          derniereErreur: s.derniere_erreur,
        }),
      )}
      sejourOuvert={typeof params.sejour === "string" ? params.sejour : undefined}
      messagesDuSejour={messagesDuSejour}
      aSurveiller={aSurveiller}
    />
  );
}
