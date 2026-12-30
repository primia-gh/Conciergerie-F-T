import { ajouterJours, decalerMois, joursDuMois, nombreDeNuits } from "./calendrier";

/**
 * Chiffres du pilotage : occupation, revenus, avis, stocks. Fonctions pures.
 *
 * Deux règles de lecture, à garder en tête devant chaque chiffre :
 * - un séjour à cheval sur deux mois compte dans chacun au prorata de ses nuits ;
 * - les liens de calendrier d'Airbnb et de Booking ne donnent pas les montants :
 *   un séjour sans montant saisi n'entre PAS dans les revenus, et il est compté
 *   à part pour que le Gérant sache ce qui manque.
 */

export type SejourPilotage = {
  logementId: string;
  canal: string | null;
  type: string;
  statut: string;
  dateArrivee: string;
  dateDepart: string;
  montant: number | null;
};

export type ChiffresMois = {
  mois: string;
  /** Nuits réservées (les dates fermées ne comptent pas). */
  nuits: number;
  /** Nuits disponibles : nombre de logements × jours du mois. */
  nuitsDisponibles: number;
  /** Entre 0 et 1 ; `null` sans logement. */
  occupation: number | null;
  /** Séjours qui commencent dans le mois. */
  sejours: number;
  /** Revenus des séjours dont le montant est connu, au prorata des nuits du mois. */
  revenus: number;
  /** Séjours touchant le mois dont le montant n'est pas saisi. */
  sansMontant: number;
  parCanal: Record<string, number>;
  parLogement: Record<string, { nuits: number; revenus: number; sejours: number }>;
};

const compte = (s: SejourPilotage) => s.statut !== "annulee" && s.type === "reservation";
const arrondi = (n: number) => Math.round(n * 100) / 100;

/** Nuits d'un séjour qui tombent dans un mois. */
export function nuitsDansLeMois(sejour: Pick<SejourPilotage, "dateArrivee" | "dateDepart">, mois: string): number {
  const jours = joursDuMois(mois);
  const debut = jours[0];
  const fin = ajouterJours(jours[jours.length - 1], 1);
  const de = sejour.dateArrivee > debut ? sejour.dateArrivee : debut;
  const a = sejour.dateDepart < fin ? sejour.dateDepart : fin;
  return de < a ? nombreDeNuits(de, a) : 0;
}

export function chiffresDuMois(sejours: SejourPilotage[], logementIds: string[], mois: string): ChiffresMois {
  const jours = joursDuMois(mois).length;
  const chiffres: ChiffresMois = {
    mois,
    nuits: 0,
    nuitsDisponibles: logementIds.length * jours,
    occupation: null,
    sejours: 0,
    revenus: 0,
    sansMontant: 0,
    parCanal: {},
    parLogement: Object.fromEntries(logementIds.map((id) => [id, { nuits: 0, revenus: 0, sejours: 0 }])),
  };
  // Une nuit ne compte qu'une fois par logement, même si deux séjours se chevauchent.
  const occupees = new Map<string, Set<string>>();

  for (const s of sejours.filter(compte)) {
    const nuits = nuitsDansLeMois(s, mois);
    if (nuits === 0) continue;
    const logement = (chiffres.parLogement[s.logementId] ??= { nuits: 0, revenus: 0, sejours: 0 });
    const debut = s.dateArrivee.startsWith(mois);
    if (debut) {
      chiffres.sejours += 1;
      logement.sejours += 1;
    }
    const jeu = occupees.get(s.logementId) ?? new Set<string>();
    const premier = s.dateArrivee > `${mois}-01` ? s.dateArrivee : `${mois}-01`;
    for (let i = 0; i < nuits; i++) jeu.add(ajouterJours(premier, i));
    occupees.set(s.logementId, jeu);

    if (s.montant === null) {
      chiffres.sansMontant += 1;
      continue;
    }
    const part = s.montant * (nuits / nombreDeNuits(s.dateArrivee, s.dateDepart));
    chiffres.revenus += part;
    logement.revenus += part;
    const canal = s.canal ?? "direct";
    chiffres.parCanal[canal] = (chiffres.parCanal[canal] ?? 0) + part;
  }

  for (const [id, jeu] of occupees) {
    chiffres.nuits += jeu.size;
    chiffres.parLogement[id].nuits = jeu.size;
  }
  chiffres.occupation = chiffres.nuitsDisponibles > 0 ? Math.min(1, chiffres.nuits / chiffres.nuitsDisponibles) : null;
  chiffres.revenus = arrondi(chiffres.revenus);
  for (const canal of Object.keys(chiffres.parCanal)) chiffres.parCanal[canal] = arrondi(chiffres.parCanal[canal]);
  for (const l of Object.values(chiffres.parLogement)) l.revenus = arrondi(l.revenus);
  return chiffres;
}

/** Les douze mois qui se terminent par le mois donné, du plus ancien au plus récent. */
export function douzeMois(sejours: SejourPilotage[], logementIds: string[], mois: string): ChiffresMois[] {
  return Array.from({ length: 12 }, (_, i) => chiffresDuMois(sejours, logementIds, decalerMois(mois, i - 11)));
}

/**
 * Commission de la conciergerie sur les revenus d'un mois : le taux de chaque
 * propriétaire appliqué aux revenus de ses logements. Un logement sans taux
 * connu n'est pas compté, et il est signalé.
 */
export function commissionDuMois(
  chiffres: ChiffresMois,
  tauxParLogement: Record<string, number | null>,
): { commission: number; logementsSansTaux: number } {
  let commission = 0;
  let logementsSansTaux = 0;
  for (const [id, l] of Object.entries(chiffres.parLogement)) {
    const taux = tauxParLogement[id];
    if (taux === null || taux === undefined) {
      if (l.revenus > 0) logementsSansTaux += 1;
      continue;
    }
    commission += l.revenus * (taux / 100);
  }
  return { commission: arrondi(commission), logementsSansTaux };
}

/** Moyenne arrondie au dixième ; `null` sans valeur. */
export function moyenne(valeurs: (number | null | undefined)[]): number | null {
  const connues = valeurs.filter((v): v is number => typeof v === "number");
  if (connues.length === 0) return null;
  return Math.round((connues.reduce((somme, v) => somme + v, 0) / connues.length) * 10) / 10;
}

export const CATEGORIES_STOCK = { linge: "Linge", accueil: "Produits d'accueil", entretien: "Produits d'entretien", autre: "Autre" } as const;
export type CategorieStock = keyof typeof CATEGORIES_STOCK;
export const estCategorieStock = (v: unknown): v is CategorieStock => typeof v === "string" && v in CATEGORIES_STOCK;

/** Un article est en alerte quand sa quantité a atteint son seuil (un seuil à 0 = pas d'alerte). */
export const enAlerte = (article: { quantite: number; seuilAlerte: number }) => article.seuilAlerte > 0 && article.quantite <= article.seuilAlerte;

export const SOURCES_AVIS = { airbnb: "Airbnb", booking: "Booking", direct: "Réservation directe", autre: "Autre" } as const;
export type SourceAvis = keyof typeof SOURCES_AVIS;
export const estSourceAvis = (v: unknown): v is SourceAvis => typeof v === "string" && v in SOURCES_AVIS;
