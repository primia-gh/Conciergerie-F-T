/**
 * Règles des missions de ménage : ce qu'il faut créer, déplacer ou annuler
 * quand les réservations changent, le montant d'une mission, les rotations
 * d'une journée. Fonctions pures (aucun accès base), donc testables.
 */

export const STATUTS_MISSION = ["planifie", "confirme", "termine", "annule"] as const;
export type StatutMission = (typeof STATUTS_MISSION)[number];

export const LIBELLE_STATUT: Record<StatutMission, string> = {
  planifie: "Planifié",
  confirme: "Confirmé",
  termine: "Terminé",
  annule: "Annulé",
};

export const LIBELLE_TYPE: Record<string, string> = { menage: "Ménage", intervention: "Intervention" };

export type ReservationPourMenage = {
  id: string;
  logementId: string;
  type: string;
  statut: string;
  dateArrivee: string;
  dateDepart: string;
};
export type MissionExistante = { id: string; reservationId: string | null; date: string; statut: string; /** Annulée par le site (séjour annulé), et non par le Gérant. */ annulationAuto?: boolean };
export type LogementPourMenage = { id: string; prestataireMenageId: string | null; dureeMenageMinutes: number | null };
export type PrestatairePourMenage = { id: string; actif: boolean; modeTarif: string; tarif: number | null };

/**
 * Montant proposé pour une mission : le forfait du prestataire, ou son tarif
 * horaire multiplié par la durée de ménage du logement. `null` si une
 * information manque (le Gérant le saisit alors lui-même).
 */
export function montantMission(prestataire: PrestatairePourMenage | undefined, dureeMinutes: number | null): number | null {
  if (!prestataire || prestataire.tarif === null) return null;
  if (prestataire.modeTarif !== "horaire") return prestataire.tarif;
  if (!dureeMinutes) return null;
  return Math.round(prestataire.tarif * (dureeMinutes / 60) * 100) / 100;
}

export type PlanMenages = {
  aCreer: { reservationId: string; logementId: string; date: string; prestataireId: string | null; montant: number | null }[];
  aDeplacer: { id: string; date: string }[];
  aAnnuler: string[];
  /** Missions annulées par le site dont le séjour est revenu : à remettre « planifié ». */
  aRetablir: { id: string; date: string }[];
};

/**
 * Compare les séjours et les ménages existants :
 * - chaque séjour à venir sans ménage en reçoit un, le jour du départ, attribué
 *   d'office au prestataire attitré du logement s'il est actif ;
 * - un ménage dont le séjour a changé de date de départ suit cette date ;
 * - un ménage dont le séjour est annulé est annulé.
 * - un ménage que le site avait annulé avec son séjour est rétabli si le séjour
 *   revient (une plateforme peut renvoyer un calendrier incomplet, puis complet).
 * Un ménage terminé, ou annulé par le Gérant lui-même, n'est jamais touché, et
 * les dates fermées (blocages) ne créent pas de ménage.
 */
export function planifierMenages(
  reservations: ReservationPourMenage[],
  missions: MissionExistante[],
  logements: LogementPourMenage[],
  prestataires: PrestatairePourMenage[],
  aujourdhui: string,
): PlanMenages {
  const plan: PlanMenages = { aCreer: [], aDeplacer: [], aAnnuler: [], aRetablir: [] };
  const parReservation = new Map(missions.filter((m) => m.reservationId).map((m) => [m.reservationId as string, m]));
  const logement = new Map(logements.map((l) => [l.id, l]));
  const prestataire = new Map(prestataires.map((p) => [p.id, p]));

  for (const r of reservations) {
    const mission = parReservation.get(r.id);
    const active = r.statut !== "annulee" && r.type === "reservation";

    if (!mission) {
      if (!active || r.dateDepart < aujourdhui) continue;
      const l = logement.get(r.logementId);
      const attitre = l?.prestataireMenageId ? prestataire.get(l.prestataireMenageId) : undefined;
      const retenu = attitre?.actif ? attitre : undefined;
      plan.aCreer.push({
        reservationId: r.id,
        logementId: r.logementId,
        date: r.dateDepart,
        prestataireId: retenu?.id ?? null,
        montant: montantMission(retenu, l?.dureeMenageMinutes ?? null),
      });
      continue;
    }
    if (mission.statut === "annule") {
      if (mission.annulationAuto && active && r.dateDepart >= aujourdhui) plan.aRetablir.push({ id: mission.id, date: r.dateDepart });
      continue;
    }
    if (mission.statut === "termine") continue;
    if (!active) plan.aAnnuler.push(mission.id);
    else if (mission.date !== r.dateDepart) plan.aDeplacer.push({ id: mission.id, date: r.dateDepart });
  }
  return plan;
}

export type Rotation = {
  logementId: string;
  /** Un séjour se termine ce jour-là. */
  depart: boolean;
  /** Un séjour commence ce jour-là : le ménage doit être fini avant l'arrivée. */
  arrivee: boolean;
};

/** Logements où il se passe quelque chose un jour donné (départ, arrivée, ou les deux). */
export function rotationsDuJour(reservations: ReservationPourMenage[], jour: string): Rotation[] {
  const parLogement = new Map<string, Rotation>();
  for (const r of reservations) {
    if (r.statut === "annulee" || r.type !== "reservation") continue;
    const depart = r.dateDepart === jour;
    const arrivee = r.dateArrivee === jour;
    if (!depart && !arrivee) continue;
    const rotation = parLogement.get(r.logementId) ?? { logementId: r.logementId, depart: false, arrivee: false };
    rotation.depart ||= depart;
    rotation.arrivee ||= arrivee;
    parLogement.set(r.logementId, rotation);
  }
  // Les enchaînements (départ et arrivée le même jour) d'abord : ce sont les plus serrés.
  return [...parLogement.values()].sort((a, b) => Number(b.depart && b.arrivee) - Number(a.depart && a.arrivee));
}

export type MissionPourBilan = { prestataireId: string | null; statut: string; montant: number | null; payeLe: string | null };

/** Par prestataire : missions terminées, total dû, et ce qui reste à payer. */
export function bilanPrestataires(missions: MissionPourBilan[]): Map<string, { terminees: number; total: number; restantDu: number; sansMontant: number }> {
  const bilan = new Map<string, { terminees: number; total: number; restantDu: number; sansMontant: number }>();
  for (const m of missions) {
    if (!m.prestataireId || m.statut !== "termine") continue;
    const ligne = bilan.get(m.prestataireId) ?? { terminees: 0, total: 0, restantDu: 0, sansMontant: 0 };
    ligne.terminees += 1;
    if (m.montant === null) ligne.sansMontant += 1;
    else {
      ligne.total += m.montant;
      if (!m.payeLe) ligne.restantDu += m.montant;
    }
    bilan.set(m.prestataireId, ligne);
  }
  for (const ligne of bilan.values()) {
    ligne.total = Math.round(ligne.total * 100) / 100;
    ligne.restantDu = Math.round(ligne.restantDu * 100) / 100;
  }
  return bilan;
}

/** Jeton d'un lien personnel : 64 caractères hexadécimaux, rien d'autre. */
export const JETON = /^[0-9a-f]{64}$/;

// ───────────────────────── Ménage renforcé (2026-12-30) ─────────────────────────

/** Nombre de points au plus dans une check-list, et de photos qu'on peut exiger (comme l'envoi : 8). */
export const CHECKLIST_MAX = 30;
export const PHOTOS_MIN_MAX = 8;

/** Points d'une check-list saisie en texte libre : une ligne par point, lignes vides et doublons retirés. */
export function lignesChecklist(texte: string | null): string[] {
  const vues = new Set<string>();
  const lignes: string[] = [];
  for (const brute of (texte ?? "").split(/\r?\n/)) {
    const ligne = brute.replace(/^[-•*\s]+/, "").trim().slice(0, 160);
    const cle = ligne.toLowerCase();
    if (!ligne || vues.has(cle)) continue;
    vues.add(cle);
    lignes.push(ligne);
    if (lignes.length === CHECKLIST_MAX) break;
  }
  return lignes;
}

/**
 * Ce qui empêche de terminer un ménage : un point de la check-list non coché,
 * ou pas assez de photos. `null` si tout est en ordre. `coches` : positions
 * (0, 1, 2…) des points cochés.
 */
export function erreurFinMenage(points: string[], coches: number[], photosDemandees: number, photosJointes: number): string | null {
  const faits = new Set(coches.filter((i) => Number.isInteger(i) && i >= 0 && i < points.length));
  const manquants = points.length - faits.size;
  if (manquants > 0) return manquants === 1 ? "Il reste un point de la check-list à cocher." : `Il reste ${manquants} points de la check-list à cocher.`;
  if (photosJointes < photosDemandees) {
    return photosDemandees === 1 ? "Une photo du logement est demandée pour terminer." : `${photosDemandees} photos du logement sont demandées pour terminer (${photosJointes} jointe${photosJointes > 1 ? "s" : ""}).`;
  }
  return null;
}

/** Une mission est « à confirmer d'urgence » quand elle n'est pas confirmée à ce nombre de jours de sa date. */
export const JOURS_ALERTE_CONFIRMATION = 2;

export type MissionAConfirmer = { id: string; statut: string; date: string; prestataireId: string | null };

/**
 * Missions attribuées mais pas encore confirmées par leur prestataire, à deux
 * jours ou moins de leur date (date passée comprise). Les missions sans
 * prestataire sont une autre alerte (« à attribuer »).
 */
export function missionsNonConfirmees<M extends MissionAConfirmer>(missions: M[], aujourdhui: string): M[] {
  const limite = new Date(`${aujourdhui}T00:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() + JOURS_ALERTE_CONFIRMATION);
  const jusquAu = limite.toISOString().slice(0, 10);
  return missions.filter((m) => m.statut === "planifie" && m.prestataireId !== null && m.date <= jusquAu).sort((a, b) => a.date.localeCompare(b.date));
}
