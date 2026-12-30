import { describe, expect, it } from "vitest";
import { pointsCoches } from "./donnees";

describe("pointsCoches", () => {
  it("lit les points cochés enregistrés à la fin d'un ménage", () => {
    expect(pointsCoches([{ point: "Draps changés", fait: true }, { point: "Poubelles sorties", fait: true }])).toEqual(["Draps changés", "Poubelles sorties"]);
  });

  it("ignore tout ce qui n'a pas la forme attendue", () => {
    expect(pointsCoches([])).toEqual([]);
    expect(pointsCoches(null)).toEqual([]);
    expect(pointsCoches("Draps")).toEqual([]);
    expect(pointsCoches([{ point: "Non fait", fait: false }, { point: 12, fait: true }, null, "texte", { fait: true }])).toEqual([]);
  });
});
