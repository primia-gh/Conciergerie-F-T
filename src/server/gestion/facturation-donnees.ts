import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { ajouterJours, joursDuMois } from "@/lib/calendrier";
import { relevePrestataire, releveProprietaire, type Emetteur, type FraisFacture, type RelevePrestataire, type ReleveProprietaire, type SejourFacture } from "@/lib/facturation";

/**
 * Lecture et calcul de la facturation d'un mois. Une seule fonction pour
 * l'écran ET pour l'émission : ce que le Gérant voit est exactement ce qui
 * sera figé dans le document.
 */

export const EMETTEUR_VIDE: Emetteur = {
  raisonSociale: null,
  adresse: null,
  siret: null,
  email: null,
  telephone: null,
  regimeTva: null,
  tauxTva: 20,
  refacturerMenages: false,
  refacturerIncidents: false,
  conditionsPaiement: null,
};

type LigneParametres = {
  raison_sociale: string | null;
  adresse: string | null;
  siret: string | null;
  email: string | null;
  telephone: string | null;
  regime_tva: string | null;
  taux_tva: string;
  refacturer_menages: boolean;
  refacturer_incidents: boolean;
  conditions_paiement: string | null;
};

export async function lireEmetteur(supabase: SupabaseClient): Promise<Emetteur> {
  const { data } = await supabase
    .from("parametre_facturation")
    .select("raison_sociale, adresse, siret, email, telephone, regime_tva, taux_tva, refacturer_menages, refacturer_incidents, conditions_paiement")
    .eq("id", 1)
    .maybeSingle<LigneParametres>();
  if (!data) return EMETTEUR_VIDE;
  return {
    raisonSociale: data.raison_sociale,
    adresse: data.adresse,
    siret: data.siret,
    email: data.email,
    telephone: data.telephone,
    regimeTva: data.regime_tva === "franchise" || data.regime_tva === "assujetti" ? data.regime_tva : null,
    tauxTva: Number(data.taux_tva),
    refacturerMenages: data.refacturer_menages,
    refacturerIncidents: data.refacturer_incidents,
    conditionsPaiement: data.conditions_paiement,
  };
}

export type ProprietaireFacture = { id: string; nom: string; ville: string | null; tauxCommission: number | null; nombreLogements: number; releve: ReleveProprietaire };
export type PrestataireFacture = { id: string; nom: string; releve: RelevePrestataire };
export type DocumentEmis = { id: string; type: string; numero: string; proprietaireId: string | null; prestataireId: string | null; total: number; emisLe: string; payeLe: string | null };

export type FacturationDuMois = {
  emetteur: Emetteur;
  proprietaires: ProprietaireFacture[];
  prestataires: PrestataireFacture[];
  documents: DocumentEmis[];
};

const nombre = (v: string | null) => (v === null ? null : Number(v));

export async function facturationDuMois(supabase: SupabaseClient, mois: string): Promise<FacturationDuMois> {
  const jours = joursDuMois(mois);
  const debut = jours[0];
  const fin = ajouterJours(jours[jours.length - 1], 1);

  const emetteur = await lireEmetteur(supabase);
  const [{ data: proprietaires }, { data: logements }, { data: reservations }, { data: missions }, { data: incidents }, { data: prestataires }, { data: documents }] = await Promise.all([
    supabase.from("proprietaire").select("id, nom, ville, taux_commission").order("nom").returns<{ id: string; nom: string; ville: string | null; taux_commission: string | null }[]>(),
    supabase.from("logement").select("id, nom, proprietaire_id").returns<{ id: string; nom: string; proprietaire_id: string }[]>(),
    supabase
      .from("reservation")
      .select("logement_id, canal, date_arrivee, date_depart, montant")
      .eq("type", "reservation")
      .neq("statut", "annulee")
      .not("date_arrivee", "is", null)
      .gte("date_depart", debut)
      .lt("date_depart", fin)
      .returns<{ logement_id: string; canal: string | null; date_arrivee: string; date_depart: string; montant: string | null }[]>(),
    supabase
      .from("menage")
      .select("id, logement_id, prestataire_id, date, type, montant")
      .eq("statut", "termine")
      .gte("date", debut)
      .lt("date", fin)
      .returns<{ id: string; logement_id: string; prestataire_id: string | null; date: string; type: string; montant: string | null }[]>(),
    emetteur.refacturerIncidents
      ? supabase
          .from("incident")
          .select("logement_id, description, cout_reel, resolu_le")
          .eq("statut", "resolu")
          .not("cout_reel", "is", null)
          .gte("resolu_le", debut)
          .lt("resolu_le", fin)
          .returns<{ logement_id: string; description: string; cout_reel: string | null; resolu_le: string }[]>()
      : Promise.resolve({ data: [] as { logement_id: string; description: string; cout_reel: string | null; resolu_le: string }[] }),
    supabase.from("prestataire").select("id, nom").order("nom").returns<{ id: string; nom: string }[]>(),
    supabase
      .from("document_facturation")
      .select("id, type, numero, proprietaire_id, prestataire_id, total, emis_le, paye_le")
      .eq("periode", mois)
      .order("emis_le")
      .returns<{ id: string; type: string; numero: string; proprietaire_id: string | null; prestataire_id: string | null; total: string; emis_le: string; paye_le: string | null }[]>(),
  ]);

  const logement = new Map((logements ?? []).map((l) => [l.id, l]));
  const jourCourt = (jour: string) => `${jour.slice(8, 10)}/${jour.slice(5, 7)}`;

  const listeProprietaires = (proprietaires ?? [])
    .map((p): ProprietaireFacture => {
      const siens = (logements ?? []).filter((l) => l.proprietaire_id === p.id);
      const ids = new Set(siens.map((l) => l.id));
      const sejours: SejourFacture[] = (reservations ?? [])
        .filter((r) => ids.has(r.logement_id))
        .map((r) => ({ logementNom: logement.get(r.logement_id)?.nom ?? "Logement", canal: r.canal, dateArrivee: r.date_arrivee, dateDepart: r.date_depart, montant: nombre(r.montant) }));
      const frais: FraisFacture[] = [
        ...(emetteur.refacturerMenages
          ? (missions ?? [])
              .filter((m) => ids.has(m.logement_id))
              .map((m) => ({ libelle: `${m.type === "intervention" ? "Intervention" : "Ménage"} · ${logement.get(m.logement_id)?.nom ?? "Logement"}`, detail: `le ${jourCourt(m.date)}`, montant: nombre(m.montant) }))
          : []),
        ...(incidents ?? [])
          .filter((i) => ids.has(i.logement_id))
          .map((i) => ({ libelle: `Incident · ${logement.get(i.logement_id)?.nom ?? "Logement"}`, detail: i.description.slice(0, 80), montant: nombre(i.cout_reel) })),
      ];
      const taux = nombre(p.taux_commission);
      return { id: p.id, nom: p.nom, ville: p.ville, tauxCommission: taux, nombreLogements: siens.length, releve: releveProprietaire(sejours, frais, taux, emetteur, mois) };
    })
    // Seuls les propriétaires qui ont des logements sont concernés (pas les simples prospects).
    .filter((p) => p.nombreLogements > 0);

  const listePrestataires = (prestataires ?? [])
    .map((p): PrestataireFacture => ({
      id: p.id,
      nom: p.nom,
      releve: relevePrestataire(
        (missions ?? [])
          .filter((m) => m.prestataire_id === p.id)
          .map((m) => ({ id: m.id, logementNom: logement.get(m.logement_id)?.nom ?? "Logement", date: m.date, type: m.type, montant: nombre(m.montant) })),
        mois,
      ),
    }))
    .filter((p) => p.releve.missions.length > 0 || p.releve.blocages.some((b) => b.includes("sans montant")));

  return {
    emetteur,
    proprietaires: listeProprietaires,
    prestataires: listePrestataires,
    documents: (documents ?? []).map((d) => ({ id: d.id, type: d.type, numero: d.numero, proprietaireId: d.proprietaire_id, prestataireId: d.prestataire_id, total: Number(d.total), emisLe: d.emis_le, payeLe: d.paye_le })),
  };
}
