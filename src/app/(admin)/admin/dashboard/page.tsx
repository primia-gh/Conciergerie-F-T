import type { Metadata } from "next";
import { getCurrentProfile } from "@/server/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ajouterJours, aujourdhuiParis, decalerMois, enchainements, joursDuMois, libelleMois, nuitsIsolees, trouverConflits, type Sejour } from "@/lib/calendrier";
import { missionsNonConfirmees } from "@/lib/menages";
import { mentionsManquantes } from "@/lib/facturation";
import { enAlerte } from "@/lib/pilotage";
import { lireEmetteur } from "@/server/gestion/facturation-donnees";
import { lireMessagesPrets } from "@/server/gestion/messages-lecture";
import { VueGerant, type MissionDuJour, type MouvementDuJour } from "./vue-gerant";

export const metadata: Metadata = { title: "Aujourd'hui" };

export default async function AdminDashboardPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const aujourdhui = aujourdhuiParis();
  const demain = ajouterJours(aujourdhui, 1);
  const moisDernier = decalerMois(aujourdhui.slice(0, 7), -1);
  const joursMoisDernier = joursDuMois(moisDernier);

  const [
    { count: escalades },
    { count: escaladesUrgentes },
    { count: brouillons },
    { count: prospects },
    { data: reglesAutonomes },
    { data: logements },
    { data: reservations },
    { data: missions },
    { data: incidents },
    { data: articles },
    { data: prestataires },
    { data: sources },
    { data: proprietaires },
    { count: sejoursMoisDernier },
    { count: documentsMoisDernier },
    emetteur,
    messages,
  ] = await Promise.all([
    // Boîte de réception : ce qui attend le Gérant.
    supabase.from("demande").select("id", { count: "exact", head: true }).eq("statut", "escalade").is("traite_le", null),
    supabase.from("demande").select("id", { count: "exact", head: true }).eq("statut", "escalade").eq("escalade_urgente", true).is("traite_le", null),
    supabase.from("demande").select("id", { count: "exact", head: true }).eq("statut", "brouillon_pret").is("traite_le", null),
    supabase.from("proprietaire").select("id", { count: "exact", head: true }).eq("statut", "prospect"),
    // Tâches de l'assistant qui peuvent agir sans clic du Gérant (celles de /admin/ft/regles).
    supabase.from("regle").select("tache, niveau_autonomie").eq("activite", "ft").eq("actif", true).neq("niveau_autonomie", "propose").returns<{ tache: string; niveau_autonomie: string }[]>(),
    supabase.from("logement").select("id, nom, statut, proprietaire_id").returns<{ id: string; nom: string; statut: string; proprietaire_id: string }[]>(),
    // Séjours en cours ou à venir dans les trente jours : mouvements d'aujourd'hui et de demain, et conflits.
    supabase
      .from("reservation")
      .select("id, logement_id, canal, type, statut, date_arrivee, date_depart, nom_voyageur")
      .neq("statut", "annulee")
      .not("date_arrivee", "is", null)
      .gte("date_depart", aujourdhui)
      .lte("date_arrivee", ajouterJours(aujourdhui, 30))
      .returns<{ id: string; logement_id: string; canal: string | null; type: string; statut: string; date_arrivee: string; date_depart: string; nom_voyageur: string | null }[]>(),
    // Missions ouvertes : en retard, du jour, de demain, et à attribuer dans les trois semaines.
    supabase
      .from("menage")
      .select("id, logement_id, prestataire_id, date, type, statut")
      .in("statut", ["planifie", "confirme"])
      .lte("date", ajouterJours(aujourdhui, 21))
      .order("date")
      .returns<{ id: string; logement_id: string; prestataire_id: string | null; date: string; type: string; statut: string }[]>(),
    supabase.from("incident").select("gravite").neq("statut", "resolu").returns<{ gravite: string | null }[]>(),
    supabase.from("stock_article").select("quantite, seuil_alerte").returns<{ quantite: number; seuil_alerte: number }[]>(),
    supabase.from("prestataire").select("id, nom").returns<{ id: string; nom: string }[]>(),
    supabase.from("calendrier_source").select("derniere_erreur").returns<{ derniere_erreur: string | null }[]>(),
    supabase.from("proprietaire").select("id, taux_commission").returns<{ id: string; taux_commission: string | null }[]>(),
    // Facturation du mois dernier : y a-t-il des séjours terminés, et des documents déjà émis ?
    supabase
      .from("reservation")
      .select("id", { count: "exact", head: true })
      .eq("type", "reservation")
      .neq("statut", "annulee")
      .gte("date_depart", joursMoisDernier[0])
      .lte("date_depart", joursMoisDernier[joursMoisDernier.length - 1]),
    supabase.from("document_facturation").select("id", { count: "exact", head: true }).eq("periode", moisDernier),
    lireEmetteur(supabase),
    // Messages aux voyageurs dus maintenant (rien ne part tout seul : le Gérant les copie).
    lireMessagesPrets(supabase),
  ]);

  const nomLogement = new Map((logements ?? []).map((l) => [l.id, l.nom]));
  const nomPrestataire = new Map((prestataires ?? []).map((p) => [p.id, p.nom]));
  const sejours: Sejour[] = (reservations ?? []).map((r) => ({ id: r.id, logementId: r.logement_id, canal: r.canal, type: r.type, statut: r.statut, dateArrivee: r.date_arrivee, dateDepart: r.date_depart }));

  const mouvementsDu = (jour: string): MouvementDuJour[] =>
    (reservations ?? [])
      .filter((r) => r.type === "reservation")
      .flatMap((r) => [
        ...(r.date_depart === jour ? [{ sens: "depart" as const, logement: nomLogement.get(r.logement_id) ?? "Logement", qui: r.nom_voyageur, canal: r.canal }] : []),
        ...(r.date_arrivee === jour ? [{ sens: "arrivee" as const, logement: nomLogement.get(r.logement_id) ?? "Logement", qui: r.nom_voyageur, canal: r.canal }] : []),
      ])
      // Les départs d'abord : le ménage se fait entre les deux.
      .sort((a, b) => (a.sens === b.sens ? a.logement.localeCompare(b.logement) : a.sens === "depart" ? -1 : 1));
  const missionsDu = (jour: string): MissionDuJour[] =>
    (missions ?? [])
      .filter((m) => m.date === jour)
      .map((m) => ({ id: m.id, type: m.type, statut: m.statut, logement: nomLogement.get(m.logement_id) ?? "Logement", prestataire: m.prestataire_id ? (nomPrestataire.get(m.prestataire_id) ?? null) : null }));

  const avecLogement = new Set((logements ?? []).map((l) => l.proprietaire_id));
  const sansTaux = (proprietaires ?? []).filter((p) => avecLogement.has(p.id) && p.taux_commission === null).length;

  return (
    <VueGerant
      d={{
        prenom: profile?.first_name ?? null,
        messages,
        aujourdhui,
        demain,
        aTraiter: {
          conflits: trouverConflits(sejours).size,
          sansPrestataire: (missions ?? []).filter((m) => !m.prestataire_id && m.date >= aujourdhui).length,
          enRetard: (missions ?? []).filter((m) => m.date < aujourdhui).length,
          // Attribuées mais pas confirmées à deux jours ou moins (les retards ont déjà leur carte).
          nonConfirmees: missionsNonConfirmees(
            (missions ?? []).filter((m) => m.date >= aujourdhui).map((m) => ({ id: m.id, statut: m.statut, date: m.date, prestataireId: m.prestataire_id })),
            aujourdhui,
          ).length,
          // Calendrier : petits trous entre deux séjours, et départ et arrivée le même jour.
          nuitsIsolees: nuitsIsolees(sejours, aujourdhui, ajouterJours(aujourdhui, 30)).length,
          enchainements: enchainements(sejours, aujourdhui, ajouterJours(aujourdhui, 7)).length,
          incidents: incidents?.length ?? 0,
          incidentsGraves: (incidents ?? []).filter((i) => i.gravite === "haute").length,
          stocks: (articles ?? []).filter((a) => enAlerte({ quantite: a.quantite, seuilAlerte: a.seuil_alerte })).length,
          escalades: escalades ?? 0,
          escaladesUrgentes: escaladesUrgentes ?? 0,
          brouillons: brouillons ?? 0,
          prospects: prospects ?? 0,
        },
        calendriersEnErreur: (sources ?? []).filter((s) => s.derniere_erreur).length,
        reglesAutonomes: (reglesAutonomes ?? []).map((r) => ({ tache: r.tache, niveau: r.niveau_autonomie })),
        jours: [
          { jour: aujourdhui, mouvements: mouvementsDu(aujourdhui), missions: missionsDu(aujourdhui) },
          { jour: demain, mouvements: mouvementsDu(demain), missions: missionsDu(demain) },
        ],
        facturation: (sejoursMoisDernier ?? 0) > 0 && (documentsMoisDernier ?? 0) === 0 ? { mois: moisDernier, libelle: libelleMois(moisDernier).toLowerCase(), sejours: sejoursMoisDernier ?? 0 } : null,
        demarrage: {
          logement: (logements?.length ?? 0) > 0,
          calendrier: (sources?.length ?? 0) > 0,
          prestataire: (prestataires?.length ?? 0) > 0,
          taux: (logements?.length ?? 0) > 0 && sansTaux === 0,
          mentions: mentionsManquantes(emetteur).length === 0,
        },
        logements: logements?.length ?? 0,
        logementsActifs: (logements ?? []).filter((l) => l.statut === "actif").length,
      }}
    />
  );
}
