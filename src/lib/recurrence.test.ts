import { describe, expect, it } from "vitest";
import { dateSuivante, echeancesACreer, estUnite, frequenceLisible } from "./recurrence";

describe("dateSuivante", () => {
  it("ajoute des jours et des semaines", () => {
    expect(dateSuivante("2026-12-30", 3, "jour")).toBe("2027-01-02");
    expect(dateSuivante("2026-12-30", 2, "semaine")).toBe("2027-01-13");
  });

  it("garde le jour du mois quand il existe", () => {
    expect(dateSuivante("2026-01-15", 3, "mois")).toBe("2026-04-15");
    expect(dateSuivante("2026-11-10", 3, "mois")).toBe("2027-02-10");
  });

  it("se ramène au dernier jour quand le mois est plus court, année bissextile comprise", () => {
    expect(dateSuivante("2027-01-31", 1, "mois")).toBe("2027-02-28");
    expect(dateSuivante("2028-01-31", 1, "mois")).toBe("2028-02-29");
    expect(dateSuivante("2026-08-31", 1, "mois")).toBe("2026-09-30");
  });
});

describe("echeancesACreer", () => {
  const AUJ = "2026-07-01";

  it("ne crée rien tant que l'échéance est à plus de trente jours", () => {
    expect(echeancesACreer({ prochaineDate: "2026-08-15", intervalle: 3, unite: "mois" }, AUJ)).toEqual({ dates: [], prochaineDate: "2026-08-15" });
  });

  it("crée la mission dès qu'elle entre dans les trente jours, et avance la tâche", () => {
    expect(echeancesACreer({ prochaineDate: "2026-07-31", intervalle: 3, unite: "mois" }, AUJ)).toEqual({ dates: ["2026-07-31"], prochaineDate: "2026-10-31" });
    expect(echeancesACreer({ prochaineDate: "2026-07-01", intervalle: 3, unite: "mois" }, AUJ)).toEqual({ dates: ["2026-07-01"], prochaineDate: "2026-10-01" });
  });

  it("crée toutes les échéances des trente jours pour une tâche fréquente", () => {
    const r = echeancesACreer({ prochaineDate: "2026-07-03", intervalle: 1, unite: "semaine" }, AUJ);
    expect(r.dates).toEqual(["2026-07-03", "2026-07-10", "2026-07-17", "2026-07-24", "2026-07-31"]);
    expect(r.prochaineDate).toBe("2026-08-07");
  });

  it("ne rattrape pas une échéance passée : jamais de mission dans le passé", () => {
    expect(echeancesACreer({ prochaineDate: "2026-06-10", intervalle: 2, unite: "semaine" }, AUJ)).toEqual({ dates: ["2026-07-08", "2026-07-22"], prochaineDate: "2026-08-05" });
    expect(echeancesACreer({ prochaineDate: "2025-01-15", intervalle: 6, unite: "mois" }, AUJ)).toEqual({ dates: ["2026-07-15"], prochaineDate: "2027-01-15" });
  });

  it("est sans effet au second passage : la tâche a avancé", () => {
    const premier = echeancesACreer({ prochaineDate: "2026-07-10", intervalle: 1, unite: "mois" }, AUJ);
    expect(premier.dates).toEqual(["2026-07-10"]);
    expect(echeancesACreer({ prochaineDate: premier.prochaineDate, intervalle: 1, unite: "mois" }, AUJ).dates).toEqual([]);
  });

  it("s'arrête à trente et une créations, même pour « tous les jours » depuis une très vieille date", () => {
    const r = echeancesACreer({ prochaineDate: "2020-01-01", intervalle: 1, unite: "jour" }, AUJ);
    expect(r.dates).toHaveLength(31);
    expect(r.dates[0]).toBe("2026-07-01");
    expect(r.dates[30]).toBe("2026-07-31");
  });
});

describe("libellés et contrôles", () => {
  it("décrit la fréquence en clair", () => {
    expect(frequenceLisible(1, "jour")).toBe("Tous les jours");
    expect(frequenceLisible(1, "semaine")).toBe("Chaque semaine");
    expect(frequenceLisible(1, "mois")).toBe("Chaque mois");
    expect(frequenceLisible(2, "semaine")).toBe("Toutes les 2 semaines");
    expect(frequenceLisible(3, "mois")).toBe("Tous les 3 mois");
    expect(frequenceLisible(10, "jour")).toBe("Tous les 10 jours");
  });

  it("ne reconnaît que les trois unités", () => {
    expect(estUnite("mois")).toBe(true);
    expect(estUnite("an")).toBe(false);
  });
});
