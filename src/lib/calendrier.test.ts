import { describe, expect, it } from "vitest";
import {
  ajouterJours,
  aujourdhuiParis,
  decalerMois,
  joursDuMois,
  libelleMois,
  moisAffiche,
  mouvements,
  nombreDeNuits,
  placeDansLeMois,
  tauxOccupation,
  trouverConflits,
  type Sejour,
} from "./calendrier";

const sejour = (id: string, dateArrivee: string, dateDepart: string, autres: Partial<Sejour> = {}): Sejour => ({
  id,
  logementId: "L1",
  canal: "airbnb",
  type: "reservation",
  statut: "confirmee",
  dateArrivee,
  dateDepart,
  ...autres,
});

describe("jours et mois", () => {
  it("donne le jour de Paris même quand le serveur est encore la veille en UTC", () => {
    expect(aujourdhuiParis(new Date("2026-06-30T22:30:00Z"))).toBe("2026-07-01");
    expect(aujourdhuiParis(new Date("2026-01-15T12:00:00Z"))).toBe("2026-01-15");
  });

  it("compte les jours d'un mois, février bissextile compris", () => {
    expect(joursDuMois("2026-02")).toHaveLength(28);
    expect(joursDuMois("2028-02")).toHaveLength(29);
    expect(joursDuMois("2026-12").at(-1)).toBe("2026-12-31");
  });

  it("passe d'un mois à l'autre en changeant d'année", () => {
    expect(decalerMois("2026-12", 1)).toBe("2027-01");
    expect(decalerMois("2026-01", -1)).toBe("2025-12");
    expect(ajouterJours("2026-12-31", 1)).toBe("2027-01-01");
    expect(nombreDeNuits("2026-06-28", "2026-07-02")).toBe(4);
    expect(libelleMois("2026-08")).toBe("Août 2026");
  });

  it("n'accepte dans l'adresse qu'un mois bien écrit", () => {
    expect(moisAffiche("2026-09", "2026-12-30")).toBe("2026-09");
    expect(moisAffiche("2026-13", "2026-12-30")).toBe("2026-12");
    expect(moisAffiche("../admin", "2026-12-30")).toBe("2026-12");
    expect(moisAffiche(undefined, "2026-12-30")).toBe("2026-12");
  });
});

describe("placeDansLeMois", () => {
  it("place un séjour entièrement dans le mois", () => {
    expect(placeDansLeMois(sejour("a", "2026-06-03", "2026-06-07"), "2026-06")).toEqual({ debut: 2, largeur: 4, coupeAvant: false, coupeApres: false });
  });

  it("coupe un séjour qui déborde avant et après", () => {
    expect(placeDansLeMois(sejour("a", "2026-05-28", "2026-06-03"), "2026-06")).toEqual({ debut: 0, largeur: 2, coupeAvant: true, coupeApres: false });
    expect(placeDansLeMois(sejour("a", "2026-06-29", "2026-07-04"), "2026-06")).toEqual({ debut: 28, largeur: 2, coupeAvant: false, coupeApres: true });
    expect(placeDansLeMois(sejour("a", "2026-05-01", "2026-08-01"), "2026-06")).toEqual({ debut: 0, largeur: 30, coupeAvant: true, coupeApres: true });
  });

  it("ignore un séjour qui finit le 1er ou commence le mois suivant", () => {
    expect(placeDansLeMois(sejour("a", "2026-05-28", "2026-06-01"), "2026-06")).toBeNull();
    expect(placeDansLeMois(sejour("a", "2026-07-01", "2026-07-03"), "2026-06")).toBeNull();
  });
});

describe("trouverConflits", () => {
  it("signale deux séjours qui se chevauchent dans le même logement", () => {
    const conflits = trouverConflits([
      sejour("a", "2026-06-01", "2026-06-05"),
      sejour("b", "2026-06-04", "2026-06-08", { canal: "booking" }),
      sejour("c", "2026-06-10", "2026-06-12"),
    ]);
    expect([...conflits].sort()).toEqual(["a", "b"]);
  });

  it("accepte un départ et une arrivée le même jour", () => {
    expect(trouverConflits([sejour("a", "2026-06-01", "2026-06-05"), sejour("b", "2026-06-05", "2026-06-08")]).size).toBe(0);
  });

  it("ne compare ni les logements entre eux, ni les séjours annulés, ni deux blocages", () => {
    expect(trouverConflits([sejour("a", "2026-06-01", "2026-06-05"), sejour("b", "2026-06-02", "2026-06-04", { logementId: "L2" })]).size).toBe(0);
    expect(trouverConflits([sejour("a", "2026-06-01", "2026-06-05"), sejour("b", "2026-06-02", "2026-06-04", { statut: "annulee" })]).size).toBe(0);
    expect(
      trouverConflits([sejour("a", "2026-06-01", "2026-06-05", { type: "blocage" }), sejour("b", "2026-06-02", "2026-06-04", { type: "blocage" })]).size,
    ).toBe(0);
  });

  it("signale une réservation posée sur des dates fermées", () => {
    expect(trouverConflits([sejour("a", "2026-06-01", "2026-06-05", { type: "blocage" }), sejour("b", "2026-06-02", "2026-06-04")]).size).toBe(2);
  });
});

describe("tauxOccupation et mouvements", () => {
  const sejours = [
    sejour("a", "2026-06-01", "2026-06-11"),
    sejour("b", "2026-06-11", "2026-06-16", { canal: "booking" }),
    sejour("c", "2026-06-20", "2026-06-25", { type: "blocage" }),
    sejour("d", "2026-06-26", "2026-06-28", { statut: "annulee" }),
  ];

  it("ne compte que les nuits réservées, pas les blocages ni les annulations", () => {
    expect(tauxOccupation(sejours, "L1", "2026-06")).toBe(15 / 30);
    expect(tauxOccupation(sejours, "L2", "2026-06")).toBe(0);
  });

  it("liste arrivées et départs, le départ avant l'arrivée du même jour", () => {
    expect(mouvements(sejours, "2026-06-10", "2026-06-16").map((m) => `${m.jour} ${m.sens} ${m.sejour.id}`)).toEqual([
      "2026-06-11 depart a",
      "2026-06-11 arrivee b",
      "2026-06-16 depart b",
    ]);
  });
});
