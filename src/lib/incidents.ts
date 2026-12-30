/** Vocabulaire des incidents (lot 3) : types, gravités, statuts, et leur ordre d'affichage. */

export const TYPES_INCIDENT = {
  panne: "Panne",
  degat: "Dégât ou casse",
  proprete: "Propreté",
  manque: "Objet ou linge manquant",
  nuisance: "Nuisance ou voisinage",
  autre: "Autre",
} as const;
export type TypeIncident = keyof typeof TYPES_INCIDENT;

export const GRAVITES = { faible: "Faible", moyenne: "Moyenne", haute: "Haute" } as const;
export type Gravite = keyof typeof GRAVITES;

export const STATUTS_INCIDENT = { ouvert: "Ouvert", en_cours: "En cours", resolu: "Résolu" } as const;
export type StatutIncident = keyof typeof STATUTS_INCIDENT;

export const estType = (v: unknown): v is TypeIncident => typeof v === "string" && v in TYPES_INCIDENT;
export const estGravite = (v: unknown): v is Gravite => typeof v === "string" && v in GRAVITES;
export const estStatut = (v: unknown): v is StatutIncident => typeof v === "string" && v in STATUTS_INCIDENT;

const RANG_STATUT: Record<string, number> = { ouvert: 0, en_cours: 1, resolu: 2 };
const RANG_GRAVITE: Record<string, number> = { haute: 0, moyenne: 1, faible: 2 };

/** Ordre de traitement : non résolus d'abord, puis les plus graves, puis les plus récents. */
export function trierIncidents<T extends { statut: string; gravite: string | null; createdAt: string }>(incidents: T[]): T[] {
  return [...incidents].sort(
    (a, b) =>
      (RANG_STATUT[a.statut] ?? 3) - (RANG_STATUT[b.statut] ?? 3) ||
      (RANG_GRAVITE[a.gravite ?? ""] ?? 3) - (RANG_GRAVITE[b.gravite ?? ""] ?? 3) ||
      b.createdAt.localeCompare(a.createdAt),
  );
}
