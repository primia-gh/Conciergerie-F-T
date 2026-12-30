/**
 * Règles de la page de séjour envoyée au voyageur (/sejour/<jeton>) : quand
 * elle s'ouvre, quand elle se ferme, et ce qu'elle montre selon la caution.
 * Fonctions pures (aucun accès base), donc testables.
 */
import { ajouterJours } from "@/lib/calendrier";

/** La page s'ouvre ce nombre de jours avant l'arrivée (décision du Gérant, 2026-12-30). */
export const JOURS_OUVERTURE = 3;

export const STATUTS_CAUTION = ["demandee", "recue", "rendue", "retenue"] as const;
export type StatutCaution = (typeof STATUTS_CAUTION)[number];
export const LIBELLE_CAUTION: Record<StatutCaution, string> = {
  demandee: "Demandée",
  recue: "Reçue",
  rendue: "Rendue",
  retenue: "Retenue",
};
export const estStatutCaution = (v: unknown): v is StatutCaution => typeof v === "string" && (STATUTS_CAUTION as readonly string[]).includes(v);

/** Heure au format 24 h, « 16:30 ». */
export const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

export type EtatPage = "avant" | "ouverte" | "fermee";

/**
 * État de la page un jour donné (dates « AAAA-MM-JJ », heure de Paris) :
 * - « avant » jusqu'à la veille de l'ouverture ;
 * - « ouverte » de l'ouverture au jour du départ inclus ;
 * - « fermee » dès le lendemain du départ.
 */
export function etatPageSejour(aujourdhui: string, dateArrivee: string, dateDepart: string): { etat: EtatPage; ouvreLe: string; joursAvantOuverture: number } {
  const ouvreLe = ajouterJours(dateArrivee, -JOURS_OUVERTURE);
  if (aujourdhui > dateDepart) return { etat: "fermee", ouvreLe, joursAvantOuverture: 0 };
  if (aujourdhui >= ouvreLe) return { etat: "ouverte", ouvreLe, joursAvantOuverture: 0 };
  const jours = Math.round((Date.parse(`${ouvreLe}T00:00:00Z`) - Date.parse(`${aujourdhui}T00:00:00Z`)) / 86_400_000);
  return { etat: "avant", ouvreLe, joursAvantOuverture: jours };
}

/**
 * Les informations pratiques (adresse, livret, photos) ne s'affichent que si la
 * page est ouverte ET, lorsqu'une caution est prévue pour le logement, une fois
 * que le Gérant l'a notée reçue (ou, plus tard, rendue ou retenue).
 */
export function infosVisibles(etat: EtatPage, cautionDuLogement: number | null, cautionStatut: string | null): boolean {
  if (etat !== "ouverte") return false;
  if (!cautionDuLogement || cautionDuLogement <= 0) return true;
  return cautionStatut === "recue" || cautionStatut === "rendue" || cautionStatut === "retenue";
}
