import { describe, expect, it } from "vitest";
import { ESPACE_GERANT, lienActif } from "./navigation";

const lien = (href: string) => ESPACE_GERANT.liens.find((l) => l.href === href)!;
const ID = "3f2b8c1e-4d5a-4b6c-9e7f-0a1b2c3d4e5f";

describe("lienActif", () => {
  it("allume la rubrique sur ses pages de détail", () => {
    expect(lienActif(lien("/admin/fiches"), `/admin/fiches/logements/${ID}`)).toBe(true);
    expect(lienActif(lien("/admin/boite"), `/admin/boite/${ID}`)).toBe(true);
  });

  it("n'allume pas « Propriétaires » sur les réglages d'autonomie, rangés à part", () => {
    expect(lienActif(lien("/admin/ft"), `/admin/ft/${ID}`)).toBe(true);
    expect(lienActif(lien("/admin/ft"), "/admin/ft/regles")).toBe(false);
    expect(lienActif(lien("/admin/ft/regles"), "/admin/ft/regles")).toBe(true);
  });

  it("ne confond pas deux adresses qui commencent pareil", () => {
    expect(lienActif(lien("/admin/fiches"), "/admin/fichesXYZ")).toBe(false);
    expect(lienActif(lien("/admin/fiches"), "/account")).toBe(false);
  });

  it("ne propose que des pages de l'espace du Gérant", () => {
    for (const l of ESPACE_GERANT.liens) expect(l.href.startsWith("/admin/")).toBe(true);
  });
});
