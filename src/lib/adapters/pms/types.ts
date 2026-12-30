/**
 * Adaptateur des sources de réservations (ADR-2 du cahier des charges) : le
 * reste du site ne connaît que ces types. Aujourd'hui une seule source, les
 * liens de calendrier iCal d'Airbnb et de Booking (« voie A », choix du Gérant
 * du 2026-12-30). Brancher plus tard un logiciel agréé (« voie B ») revient à
 * écrire une autre fonction qui renvoie les mêmes `ReservationSource`, avec
 * en plus le voyageur et le montant : rien d'autre ne change.
 */
export const PLATEFORMES = ["airbnb", "booking"] as const;
export type Plateforme = (typeof PLATEFORMES)[number];

/** Canal d'une réservation en base : une plateforme, ou une réservation directe saisie par le Gérant. */
export type Canal = Plateforme | "direct";

export const LIBELLE_CANAL: Record<Canal, string> = {
  airbnb: "Airbnb",
  booking: "Booking",
  direct: "Réservation directe",
};

/** Une réservation = des voyageurs ; un blocage = des dates fermées sans voyageur. */
export type TypeOccupation = "reservation" | "blocage";

export type ReservationSource = {
  /** Identifiant donné par la plateforme : sert à reconnaître la même réservation d'une lecture à l'autre. */
  identifiantExterne: string;
  type: TypeOccupation;
  /** Jour d'arrivée, `AAAA-MM-JJ`. */
  dateArrivee: string;
  /** Jour de départ, `AAAA-MM-JJ` (la nuit de ce jour-là est libre). */
  dateDepart: string;
  /** Absents d'un lien de calendrier ; fournis par un logiciel agréé. */
  nomVoyageur?: string;
  nombrePersonnes?: number;
  montant?: number;
};
