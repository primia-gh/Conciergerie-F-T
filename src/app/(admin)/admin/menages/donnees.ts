/** Formes des données partagées par les écrans « Ménages » et « Équipe » (lues dans les page.tsx). */
export type LogementMenage = { id: string; nom: string; prestataireMenageId: string | null; /** Remplaçant proposé quand l'attitré ne confirme pas. */ prestataireRemplacantId: string | null };
export type PrestataireMenage = {
  id: string;
  nom: string;
  metier: string;
  telephone: string | null;
  email: string | null;
  zone: string | null;
  modeTarif: string;
  tarif: number | null;
  actif: boolean;
  jeton: string | null;
};
export type Mission = {
  id: string;
  logementId: string;
  reservationId: string | null;
  prestataireId: string | null;
  date: string;
  type: string;
  statut: string;
  montant: number | null;
  note: string | null;
  anomalie: string | null;
  payeLe: string | null;
  /** Avis du Gérant sur la qualité, de 1 à 5. */
  noteQualite: number | null;
  /** Points de la check-list que le prestataire a cochés en terminant. */
  pointsFaits: string[];
};

export type LigneMission = {
  id: string;
  logement_id: string;
  reservation_id: string | null;
  prestataire_id: string | null;
  date: string;
  type: string;
  statut: string;
  montant: string | null;
  note: string | null;
  anomalies_detectees: string | null;
  paye_le: string | null;
  note_qualite: number | null;
  checklist: unknown;
};
export const COLONNES_MISSION = "id, logement_id, reservation_id, prestataire_id, date, type, statut, montant, note, anomalies_detectees, paye_le, note_qualite, checklist";

/** Points cochés lus dans la colonne `checklist` (liste de `{ point, fait }`) : on ne garde que du texte, par prudence. */
export function pointsCoches(checklist: unknown): string[] {
  if (!Array.isArray(checklist)) return [];
  return checklist.flatMap((ligne) =>
    ligne && typeof ligne === "object" && (ligne as { fait?: unknown }).fait === true && typeof (ligne as { point?: unknown }).point === "string" ? [(ligne as { point: string }).point] : [],
  );
}

export const versMission = (m: LigneMission): Mission => ({
  id: m.id,
  logementId: m.logement_id,
  reservationId: m.reservation_id,
  prestataireId: m.prestataire_id,
  date: m.date,
  type: m.type,
  statut: m.statut,
  montant: m.montant === null ? null : Number(m.montant),
  note: m.note,
  anomalie: m.anomalies_detectees,
  payeLe: m.paye_le,
  noteQualite: m.note_qualite,
  pointsFaits: pointsCoches(m.checklist),
});

export type LignePrestataire = {
  id: string;
  nom: string;
  metier: string;
  telephone: string | null;
  email: string | null;
  zone: string | null;
  mode_tarif: string;
  tarif: string | null;
  actif: boolean;
  jeton: string | null;
};
export const COLONNES_PRESTATAIRE = "id, nom, metier, telephone, email, zone, mode_tarif, tarif, actif, jeton";

export const versPrestataire = (p: LignePrestataire): PrestataireMenage => ({
  id: p.id,
  nom: p.nom,
  metier: p.metier,
  telephone: p.telephone,
  email: p.email,
  zone: p.zone,
  modeTarif: p.mode_tarif,
  tarif: p.tarif === null ? null : Number(p.tarif),
  actif: p.actif,
  jeton: p.jeton,
});

export const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
