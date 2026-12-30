/**
 * Tâches récurrentes : une inspection ou un entretien à refaire à intervalle
 * régulier dans un logement. Ces fonctions disent quelles missions créer et
 * quand revenir. Fonctions pures (aucun accès base), donc testables.
 */
import { ajouterJours } from "@/lib/calendrier";

export const UNITES = ["jour", "semaine", "mois"] as const;
export type Unite = (typeof UNITES)[number];
export const estUnite = (v: unknown): v is Unite => typeof v === "string" && (UNITES as readonly string[]).includes(v);

/** Les missions sont créées ce nombre de jours avant leur date : assez tôt pour les attribuer. */
export const HORIZON_JOURS = 30;
/** Garde-fou : jamais plus de missions créées d'un coup pour une même tâche (« tous les jours » sur trente jours). */
const CREATIONS_MAX = 31;

/**
 * Date qui suit, un intervalle plus tard. Pour les mois, le jour est gardé
 * quand il existe, sinon ramené au dernier jour du mois (le 31 janvier plus un
 * mois donne le 28 ou le 29 février).
 */
export function dateSuivante(jour: string, intervalle: number, unite: Unite): string {
  if (unite === "jour") return ajouterJours(jour, intervalle);
  if (unite === "semaine") return ajouterJours(jour, intervalle * 7);
  const [annee, mois, quantieme] = jour.split("-").map(Number);
  const cible = new Date(Date.UTC(annee, mois - 1 + intervalle, 1));
  const dernier = new Date(Date.UTC(cible.getUTCFullYear(), cible.getUTCMonth() + 1, 0)).getUTCDate();
  cible.setUTCDate(Math.min(quantieme, dernier));
  return cible.toISOString().slice(0, 10);
}

/**
 * Missions à créer maintenant pour une tâche : toutes ses échéances jusqu'à
 * trente jours d'ici, et la date à laquelle la tâche devra revenir ensuite.
 * Une échéance déjà passée (tâche restée en pause, par exemple) n'est pas
 * rattrapée : on ne crée jamais de mission dans le passé.
 */
export function echeancesACreer(
  tache: { prochaineDate: string; intervalle: number; unite: Unite },
  aujourdhui: string,
  horizonJours = HORIZON_JOURS,
): { dates: string[]; prochaineDate: string } {
  const limite = ajouterJours(aujourdhui, horizonJours);
  const dates: string[] = [];
  let date = tache.prochaineDate;
  // Deux bornes : le nombre de créations, et le nombre de pas (une vieille date en « tous les jours »).
  for (let pas = 0; pas < 5000 && date <= limite && dates.length < CREATIONS_MAX; pas++) {
    if (date >= aujourdhui) dates.push(date);
    date = dateSuivante(date, tache.intervalle, tache.unite);
  }
  return { dates, prochaineDate: date };
}

/** « Tous les 3 mois », « Chaque semaine »… pour l'écran. */
export function frequenceLisible(intervalle: number, unite: Unite): string {
  if (intervalle === 1) return unite === "jour" ? "Tous les jours" : unite === "semaine" ? "Chaque semaine" : "Chaque mois";
  return unite === "semaine" ? `Toutes les ${intervalle} semaines` : `Tous les ${intervalle} ${unite === "jour" ? "jours" : "mois"}`;
}
