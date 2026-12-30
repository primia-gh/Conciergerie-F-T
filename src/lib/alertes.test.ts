import { describe, expect, it } from "vitest";
import { enchainements, nuitsIsolees, type Sejour } from "./calendrier";
import { erreurFinMenage, lignesChecklist, missionsNonConfirmees } from "./menages";

const sejour = (id: string, dateArrivee: string, dateDepart: string, autres: Partial<Sejour> = {}): Sejour => ({ id, logementId: "L1", canal: "airbnb", type: "reservation", statut: "confirmee", dateArrivee, dateDepart, ...autres });

describe("nuitsIsolees", () => {
  const AUJ = "2026-07-01";
  const FIN = "2026-08-30";

  it("signale un trou d'une ou deux nuits entre deux séjours du même logement", () => {
    const trous = nuitsIsolees([sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-07", "2026-07-10"), sejour("c", "2026-07-12", "2026-07-15")], AUJ, FIN);
    expect(trous).toEqual([
      { logementId: "L1", du: "2026-07-06", au: "2026-07-07", nuits: 1 },
      { logementId: "L1", du: "2026-07-10", au: "2026-07-12", nuits: 2 },
    ]);
  });

  it("ignore un enchaînement, un trou de trois nuits, un autre logement, un séjour annulé", () => {
    expect(nuitsIsolees([sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-06", "2026-07-09")], AUJ, FIN)).toEqual([]);
    expect(nuitsIsolees([sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-09", "2026-07-12")], AUJ, FIN)).toEqual([]);
    expect(nuitsIsolees([sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-07", "2026-07-10", { logementId: "L2" })], AUJ, FIN)).toEqual([]);
    expect(nuitsIsolees([sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-07", "2026-07-10", { statut: "annulee" })], AUJ, FIN)).toEqual([]);
  });

  it("ne signale ni un trou déjà passé, ni un trou au-delà de l'horizon", () => {
    expect(nuitsIsolees([sejour("a", "2026-06-20", "2026-06-25"), sejour("b", "2026-06-26", "2026-07-01")], AUJ, FIN)).toEqual([]);
    expect(nuitsIsolees([sejour("a", "2026-09-01", "2026-09-05"), sejour("b", "2026-09-06", "2026-09-09")], AUJ, FIN)).toEqual([]);
  });

  it("compte des dates fermées comme un séjour, et ne se trompe pas quand deux séjours se chevauchent", () => {
    expect(nuitsIsolees([sejour("a", "2026-07-03", "2026-07-06"), sejour("f", "2026-07-07", "2026-07-09", { type: "blocage", canal: "direct" })], AUJ, FIN)).toHaveLength(1);
    // Le long séjour couvre le trou apparent entre les deux courts.
    expect(nuitsIsolees([sejour("long", "2026-07-03", "2026-07-12"), sejour("a", "2026-07-04", "2026-07-06"), sejour("b", "2026-07-07", "2026-07-09")], AUJ, FIN)).toEqual([]);
  });
});

describe("enchainements", () => {
  it("repère un départ et une arrivée le même jour, une seule fois par logement et par jour", () => {
    const sejours = [sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-06", "2026-07-09"), sejour("c", "2026-07-09", "2026-07-11", { logementId: "L2" })];
    expect(enchainements(sejours, "2026-07-01", "2026-07-31")).toEqual([{ logementId: "L1", jour: "2026-07-06" }]);
  });

  it("ignore les dates fermées, les séjours annulés et ce qui sort de la période", () => {
    expect(enchainements([sejour("a", "2026-07-03", "2026-07-06"), sejour("f", "2026-07-06", "2026-07-08", { type: "blocage" })], "2026-07-01", "2026-07-31")).toEqual([]);
    expect(enchainements([sejour("a", "2026-07-03", "2026-07-06", { statut: "annulee" }), sejour("b", "2026-07-06", "2026-07-09")], "2026-07-01", "2026-07-31")).toEqual([]);
    expect(enchainements([sejour("a", "2026-07-03", "2026-07-06"), sejour("b", "2026-07-06", "2026-07-09")], "2026-07-07", "2026-07-31")).toEqual([]);
  });
});

describe("check-list de ménage", () => {
  it("lit une ligne par point, sans puces, lignes vides ni doublons", () => {
    expect(lignesChecklist("- Draps changés\n\n• Poubelles sorties\n  draps changés  \nFenêtres fermées")).toEqual(["Draps changés", "Poubelles sorties", "Fenêtres fermées"]);
    expect(lignesChecklist(null)).toEqual([]);
    expect(lignesChecklist(Array.from({ length: 40 }, (_, i) => `Point ${i}`).join("\n"))).toHaveLength(30);
  });

  it("exige tous les points cochés, puis le nombre de photos demandé", () => {
    const points = ["Draps", "Poubelles", "Fenêtres"];
    expect(erreurFinMenage(points, [0, 2], 0, 0)).toBe("Il reste un point de la check-list à cocher.");
    expect(erreurFinMenage(points, [], 2, 5)).toBe("Il reste 3 points de la check-list à cocher.");
    expect(erreurFinMenage(points, [0, 1, 2], 2, 1)).toBe("2 photos du logement sont demandées pour terminer (1 jointe).");
    expect(erreurFinMenage(points, [0, 1, 2], 1, 0)).toBe("Une photo du logement est demandée pour terminer.");
    expect(erreurFinMenage(points, [0, 1, 2], 2, 2)).toBeNull();
    expect(erreurFinMenage([], [], 0, 0)).toBeNull();
  });

  it("ne se laisse pas tromper par des positions répétées ou hors liste", () => {
    expect(erreurFinMenage(["A", "B"], [0, 0, 7, -1], 0, 0)).toBe("Il reste un point de la check-list à cocher.");
  });
});

describe("missionsNonConfirmees", () => {
  const m = (id: string, date: string, statut = "planifie", prestataireId: string | null = "P1") => ({ id, date, statut, prestataireId });

  it("retient les missions attribuées, non confirmées, à deux jours ou moins (retard compris)", () => {
    const liste = [m("loin", "2026-07-05"), m("j2", "2026-07-03"), m("demain", "2026-07-02"), m("retard", "2026-06-29"), m("ok", "2026-07-02", "confirme"), m("seule", "2026-07-02", "planifie", null), m("finie", "2026-07-01", "termine")];
    expect(missionsNonConfirmees(liste, "2026-07-01").map((x) => x.id)).toEqual(["retard", "demain", "j2"]);
  });
});
