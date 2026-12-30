/**
 * Calculs du calendrier des logements : jours, mois, position des séjours,
 * conflits. Tout en jours `AAAA-MM-JJ`, sans heure ni fuseau : une nuit
 * réservée n'a pas d'heure. Fonctions pures.
 */

export type Sejour = {
  id: string;
  logementId: string;
  canal: string | null;
  type: string;
  statut: string;
  dateArrivee: string;
  dateDepart: string;
};

const MOIS = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** « Aujourd'hui » à l'heure de Paris (le serveur tourne en UTC). */
export function aujourdhuiParis(maintenant: Date = new Date()): string {
  return maintenant.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });
}

export function ajouterJours(jour: string, n: number): string {
  const d = new Date(`${jour}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function nombreDeNuits(arrivee: string, depart: string): number {
  return Math.round((Date.parse(`${depart}T00:00:00Z`) - Date.parse(`${arrivee}T00:00:00Z`)) / 86_400_000);
}

/** Mois demandé dans l'adresse (`?mois=2026-12`), sinon le mois du jour donné. */
export function moisAffiche(parametre: string | undefined, aujourdhui: string): string {
  return parametre && MOIS.test(parametre) ? parametre : aujourdhui.slice(0, 7);
}

export function decalerMois(mois: string, n: number): string {
  const [annee, m] = mois.split("-").map(Number);
  const d = new Date(Date.UTC(annee, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Tous les jours d'un mois, dans l'ordre. */
export function joursDuMois(mois: string): string[] {
  const [annee, m] = mois.split("-").map(Number);
  const nombre = new Date(Date.UTC(annee, m, 0)).getUTCDate();
  return Array.from({ length: nombre }, (_, i) => `${mois}-${String(i + 1).padStart(2, "0")}`);
}

export function libelleMois(mois: string): string {
  const texte = new Date(`${mois}-01T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/**
 * Place d'un séjour dans la grille d'un mois : colonne de départ (0 = le 1er)
 * et nombre de colonnes, coupés aux bords du mois. `null` s'il n'y touche pas.
 * Le jour de départ n'est pas occupé : un autre séjour peut y commencer.
 */
export function placeDansLeMois(
  sejour: Pick<Sejour, "dateArrivee" | "dateDepart">,
  mois: string,
): { debut: number; largeur: number; coupeAvant: boolean; coupeApres: boolean } | null {
  const jours = joursDuMois(mois);
  const premier = jours[0];
  const finDuMois = ajouterJours(jours[jours.length - 1], 1);
  if (sejour.dateDepart <= premier || sejour.dateArrivee >= finDuMois) return null;
  const debutVisible = sejour.dateArrivee < premier ? premier : sejour.dateArrivee;
  const finVisible = sejour.dateDepart > finDuMois ? finDuMois : sejour.dateDepart;
  return {
    debut: nombreDeNuits(premier, debutVisible),
    largeur: nombreDeNuits(debutVisible, finVisible),
    coupeAvant: sejour.dateArrivee < premier,
    coupeApres: sejour.dateDepart > finDuMois,
  };
}

const actif = (s: Sejour) => s.statut !== "annulee";

/**
 * Séjours qui se chevauchent dans un même logement (double réservation, ou
 * réservation sur des dates fermées). Renvoie les identifiants concernés.
 */
export function trouverConflits(sejours: Sejour[]): Set<string> {
  const conflits = new Set<string>();
  const parLogement = new Map<string, Sejour[]>();
  for (const s of sejours.filter(actif)) {
    parLogement.set(s.logementId, [...(parLogement.get(s.logementId) ?? []), s]);
  }
  for (const liste of parLogement.values()) {
    liste.sort((a, b) => a.dateArrivee.localeCompare(b.dateArrivee));
    for (let i = 0; i < liste.length; i++) {
      for (let j = i + 1; j < liste.length && liste[j].dateArrivee < liste[i].dateDepart; j++) {
        // Deux blocages qui se recouvrent ne sont pas un problème.
        if (liste[i].type === "blocage" && liste[j].type === "blocage") continue;
        conflits.add(liste[i].id);
        conflits.add(liste[j].id);
      }
    }
  }
  return conflits;
}

/** Part des nuits réservées du mois, pour un logement (les blocages ne comptent pas). */
export function tauxOccupation(sejours: Sejour[], logementId: string, mois: string): number {
  const jours = joursDuMois(mois);
  const occupes = new Set<number>();
  for (const s of sejours) {
    if (s.logementId !== logementId || !actif(s) || s.type !== "reservation") continue;
    const place = placeDansLeMois(s, mois);
    if (!place) continue;
    for (let i = 0; i < place.largeur; i++) occupes.add(place.debut + i);
  }
  return occupes.size / jours.length;
}

/** Arrivées et départs entre deux jours inclus, dans l'ordre chronologique. */
export function mouvements(sejours: Sejour[], du: string, au: string): { jour: string; sens: "arrivee" | "depart"; sejour: Sejour }[] {
  const liste: { jour: string; sens: "arrivee" | "depart"; sejour: Sejour }[] = [];
  for (const s of sejours) {
    if (!actif(s) || s.type !== "reservation") continue;
    if (s.dateArrivee >= du && s.dateArrivee <= au) liste.push({ jour: s.dateArrivee, sens: "arrivee", sejour: s });
    if (s.dateDepart >= du && s.dateDepart <= au) liste.push({ jour: s.dateDepart, sens: "depart", sejour: s });
  }
  // Le même jour, les départs passent avant les arrivées (ménage entre les deux).
  return liste.sort((a, b) => a.jour.localeCompare(b.jour) || (a.sens === "depart" ? -1 : 1) - (b.sens === "depart" ? -1 : 1));
}
