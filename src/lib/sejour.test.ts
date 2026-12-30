import { describe, expect, it } from "vitest";
import { HEURE, estStatutCaution, etatPageSejour, infosVisibles } from "./sejour";

describe("etatPageSejour", () => {
  const ARRIVEE = "2026-07-10";
  const DEPART = "2026-07-14";

  it("reste fermée jusqu'à trois jours avant l'arrivée, avec le nombre de jours restants", () => {
    expect(etatPageSejour("2026-07-01", ARRIVEE, DEPART)).toEqual({ etat: "avant", ouvreLe: "2026-07-07", joursAvantOuverture: 6 });
    expect(etatPageSejour("2026-07-06", ARRIVEE, DEPART)).toEqual({ etat: "avant", ouvreLe: "2026-07-07", joursAvantOuverture: 1 });
  });

  it("s'ouvre trois jours avant l'arrivée et le reste jusqu'au jour du départ inclus", () => {
    expect(etatPageSejour("2026-07-07", ARRIVEE, DEPART).etat).toBe("ouverte");
    expect(etatPageSejour("2026-07-10", ARRIVEE, DEPART).etat).toBe("ouverte");
    expect(etatPageSejour("2026-07-14", ARRIVEE, DEPART).etat).toBe("ouverte");
  });

  it("se ferme le lendemain du départ", () => {
    expect(etatPageSejour("2026-07-15", ARRIVEE, DEPART).etat).toBe("fermee");
  });

  it("compte juste à cheval sur un changement de mois et d'année", () => {
    expect(etatPageSejour("2026-12-28", "2027-01-02", "2027-01-05")).toEqual({ etat: "avant", ouvreLe: "2026-12-30", joursAvantOuverture: 2 });
  });
});

describe("infosVisibles", () => {
  it("ne montre rien avant l'ouverture ni après la fermeture, quelle que soit la caution", () => {
    expect(infosVisibles("avant", null, null)).toBe(false);
    expect(infosVisibles("fermee", 300, "recue")).toBe(false);
  });

  it("montre tout dès l'ouverture quand le logement n'a pas de caution", () => {
    expect(infosVisibles("ouverte", null, null)).toBe(true);
    expect(infosVisibles("ouverte", 0, null)).toBe(true);
  });

  it("attend que la caution soit notée reçue quand le logement en prévoit une", () => {
    expect(infosVisibles("ouverte", 300, null)).toBe(false);
    expect(infosVisibles("ouverte", 300, "demandee")).toBe(false);
    expect(infosVisibles("ouverte", 300, "recue")).toBe(true);
    expect(infosVisibles("ouverte", 300, "rendue")).toBe(true);
    expect(infosVisibles("ouverte", 300, "retenue")).toBe(true);
  });
});

describe("contrôles de saisie", () => {
  it("n'accepte qu'une heure sur 24 h", () => {
    expect(["00:00", "16:30", "23:59"].every((h) => HEURE.test(h))).toBe(true);
    expect(["24:00", "9:30", "16h30", "16:60", ""].some((h) => HEURE.test(h))).toBe(false);
  });

  it("ne reconnaît que les quatre états de caution", () => {
    expect(estStatutCaution("recue")).toBe(true);
    expect(estStatutCaution("payee")).toBe(false);
    expect(estStatutCaution(null)).toBe(false);
  });
});
