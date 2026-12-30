import { describe, expect, it } from "vitest";
import { bilanPrestataires, JETON, montantMission, planifierMenages, rotationsDuJour, type ReservationPourMenage } from "./menages";

const resa = (id: string, dateArrivee: string, dateDepart: string, autres: Partial<ReservationPourMenage> = {}): ReservationPourMenage => ({
  id,
  logementId: "L1",
  type: "reservation",
  statut: "confirmee",
  dateArrivee,
  dateDepart,
  ...autres,
});
const LOGEMENTS = [
  { id: "L1", prestataireMenageId: "P1", dureeMenageMinutes: 90 },
  { id: "L2", prestataireMenageId: null, dureeMenageMinutes: null },
];
const PRESTATAIRES = [
  { id: "P1", actif: true, modeTarif: "forfait", tarif: 45 },
  { id: "P2", actif: true, modeTarif: "horaire", tarif: 20 },
];
const AUJOURDHUI = "2026-06-10";

describe("montantMission", () => {
  it("prend le forfait, ou le tarif horaire multiplié par la durée", () => {
    expect(montantMission(PRESTATAIRES[0], 90)).toBe(45);
    expect(montantMission(PRESTATAIRES[1], 90)).toBe(30);
    expect(montantMission(PRESTATAIRES[1], 100)).toBe(33.33);
  });

  it("ne devine pas quand une information manque", () => {
    expect(montantMission(undefined, 90)).toBeNull();
    expect(montantMission({ ...PRESTATAIRES[0], tarif: null }, 90)).toBeNull();
    expect(montantMission(PRESTATAIRES[1], null)).toBeNull();
  });
});

describe("planifierMenages", () => {
  it("rétablit un ménage annulé par le site quand son séjour revient, jamais un ménage annulé par le Gérant", () => {
    const sejour = [resa("r1", "2026-06-12", "2026-06-16")];
    const parLeSite = planifierMenages(sejour, [{ id: "m1", reservationId: "r1", date: "2026-06-15", statut: "annule", annulationAuto: true }], LOGEMENTS, PRESTATAIRES, AUJOURDHUI);
    // La mission reprend la date de départ actuelle du séjour, et aucune seconde mission n'est créée.
    expect(parLeSite).toEqual({ aCreer: [], aDeplacer: [], aAnnuler: [], aRetablir: [{ id: "m1", date: "2026-06-16" }] });

    const parLeGerant = planifierMenages(sejour, [{ id: "m1", reservationId: "r1", date: "2026-06-15", statut: "annule", annulationAuto: false }], LOGEMENTS, PRESTATAIRES, AUJOURDHUI);
    expect(parLeGerant).toEqual({ aCreer: [], aDeplacer: [], aAnnuler: [], aRetablir: [] });

    const sejourToujoursAnnule = planifierMenages([resa("r1", "2026-06-12", "2026-06-16", { statut: "annulee" })], [{ id: "m1", reservationId: "r1", date: "2026-06-15", statut: "annule", annulationAuto: true }], LOGEMENTS, PRESTATAIRES, AUJOURDHUI);
    expect(sejourToujoursAnnule.aRetablir).toEqual([]);
  });

  it("crée un ménage le jour du départ, attribué au prestataire attitré", () => {
    const plan = planifierMenages([resa("r1", "2026-06-12", "2026-06-15")], [], LOGEMENTS, PRESTATAIRES, AUJOURDHUI);
    expect(plan).toEqual({
      aCreer: [{ reservationId: "r1", logementId: "L1", date: "2026-06-15", prestataireId: "P1", montant: 45 }],
      aDeplacer: [],
      aAnnuler: [],
      aRetablir: [],
    });
  });

  it("laisse la mission à attribuer sans prestataire attitré, ou s'il n'est plus actif", () => {
    const sans = planifierMenages([resa("r1", "2026-06-12", "2026-06-15", { logementId: "L2" })], [], LOGEMENTS, PRESTATAIRES, AUJOURDHUI);
    expect(sans.aCreer[0]).toMatchObject({ prestataireId: null, montant: null });
    const inactif = planifierMenages([resa("r1", "2026-06-12", "2026-06-15")], [], LOGEMENTS, [{ ...PRESTATAIRES[0], actif: false }], AUJOURDHUI);
    expect(inactif.aCreer[0]).toMatchObject({ prestataireId: null, montant: null });
  });

  it("ne crée rien pour un séjour passé, annulé, ou des dates fermées", () => {
    const plan = planifierMenages(
      [
        resa("passe", "2026-06-01", "2026-06-05"),
        resa("annule", "2026-06-12", "2026-06-15", { statut: "annulee" }),
        resa("ferme", "2026-06-12", "2026-06-15", { type: "blocage" }),
      ],
      [],
      LOGEMENTS,
      PRESTATAIRES,
      AUJOURDHUI,
    );
    expect(plan.aCreer).toEqual([]);
  });

  it("crée encore le ménage d'un départ prévu aujourd'hui", () => {
    expect(planifierMenages([resa("r1", "2026-06-07", AUJOURDHUI)], [], LOGEMENTS, PRESTATAIRES, AUJOURDHUI).aCreer).toHaveLength(1);
  });

  it("ne recrée pas un ménage existant, le déplace si le départ change, l'annule si le séjour est annulé", () => {
    const plan = planifierMenages(
      [
        resa("stable", "2026-06-12", "2026-06-15"),
        resa("decale", "2026-06-16", "2026-06-20"),
        resa("annule", "2026-06-21", "2026-06-24", { statut: "annulee" }),
      ],
      [
        { id: "m1", reservationId: "stable", date: "2026-06-15", statut: "planifie" },
        { id: "m2", reservationId: "decale", date: "2026-06-19", statut: "confirme" },
        { id: "m3", reservationId: "annule", date: "2026-06-24", statut: "planifie" },
      ],
      LOGEMENTS,
      PRESTATAIRES,
      AUJOURDHUI,
    );
    expect(plan).toEqual({ aCreer: [], aDeplacer: [{ id: "m2", date: "2026-06-20" }], aAnnuler: ["m3"], aRetablir: [] });
  });

  it("ne touche jamais un ménage terminé ou déjà annulé", () => {
    const plan = planifierMenages(
      [resa("a", "2026-06-12", "2026-06-16"), resa("b", "2026-06-17", "2026-06-20", { statut: "annulee" }), resa("c", "2026-06-21", "2026-06-23")],
      [
        { id: "m1", reservationId: "a", date: "2026-06-15", statut: "termine" },
        { id: "m2", reservationId: "b", date: "2026-06-20", statut: "termine" },
        { id: "m3", reservationId: "c", date: "2026-06-22", statut: "annule" },
      ],
      LOGEMENTS,
      PRESTATAIRES,
      AUJOURDHUI,
    );
    expect(plan).toEqual({ aCreer: [], aDeplacer: [], aAnnuler: [], aRetablir: [] });
  });
});

describe("rotationsDuJour", () => {
  it("repère départs, arrivées et enchaînements, les enchaînements en tête", () => {
    const rotations = rotationsDuJour(
      [
        resa("a", "2026-06-05", "2026-06-10", { logementId: "L2" }),
        resa("b", "2026-06-01", "2026-06-10"),
        resa("c", "2026-06-10", "2026-06-14"),
        resa("d", "2026-06-10", "2026-06-12", { logementId: "L3" }),
        resa("e", "2026-06-10", "2026-06-12", { logementId: "L4", statut: "annulee" }),
        resa("f", "2026-06-10", "2026-06-12", { logementId: "L5", type: "blocage" }),
      ],
      "2026-06-10",
    );
    expect(rotations).toEqual([
      { logementId: "L1", depart: true, arrivee: true },
      { logementId: "L2", depart: true, arrivee: false },
      { logementId: "L3", depart: false, arrivee: true },
    ]);
  });
});

describe("bilanPrestataires", () => {
  it("additionne les missions terminées et ce qui reste à payer", () => {
    const bilan = bilanPrestataires([
      { prestataireId: "P1", statut: "termine", montant: 45, payeLe: null },
      { prestataireId: "P1", statut: "termine", montant: 45.5, payeLe: "2026-06-01T10:00:00Z" },
      { prestataireId: "P1", statut: "termine", montant: null, payeLe: null },
      { prestataireId: "P1", statut: "planifie", montant: 45, payeLe: null },
      { prestataireId: "P2", statut: "annule", montant: 30, payeLe: null },
      { prestataireId: null, statut: "termine", montant: 30, payeLe: null },
    ]);
    expect(bilan.get("P1")).toEqual({ terminees: 3, total: 90.5, restantDu: 45, sansMontant: 1 });
    expect(bilan.has("P2")).toBe(false);
  });
});

describe("JETON", () => {
  it("n'accepte que 64 caractères hexadécimaux", () => {
    expect(JETON.test("a".repeat(64))).toBe(true);
    expect(JETON.test("a".repeat(63))).toBe(false);
    expect(JETON.test("A".repeat(64))).toBe(false);
    expect(JETON.test("../" + "a".repeat(61))).toBe(false);
  });
});
