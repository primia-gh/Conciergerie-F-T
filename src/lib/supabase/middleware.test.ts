import { describe, expect, it } from "vitest";
import { isPublicPath } from "./middleware";

const ID = "e87608d7-c855-4731-9250-bedac12eec43";

describe("isPublicPath", () => {
  it("ouvre sans compte les liens envoyés au voyageur et au propriétaire", () => {
    expect(isPublicPath(`/guide/${ID}`)).toBe(true);
    expect(isPublicPath(`/proprietaire/${ID}`)).toBe(true);
  });

  it("garde publiques les pages déjà ouvertes à tous", () => {
    for (const chemin of ["/", "/location", "/premium", "/login", "/signup", "/proprietaires", "/confidentialite"]) {
      expect(isPublicPath(chemin)).toBe(true);
    }
  });

  it("ouvre sans compte la comparaison des forfaits et le questionnaire Premium, et rien de plus", () => {
    expect(isPublicPath("/premium/forfaits")).toBe(true);
    expect(isPublicPath("/premium/conseil")).toBe(true);
    expect(isPublicPath("/premium/forfaits/admin")).toBe(false);
    expect(isPublicPath("/client/forfait")).toBe(false);
    expect(isPublicPath("/admin/forfaits")).toBe(false);
  });

  it("ouvre sans compte les étapes du mot de passe oublié et l'arrivée des liens e-mail", () => {
    for (const chemin of ["/mot-de-passe-oublie", "/nouveau-mot-de-passe", "/auth/callback"]) {
      expect(isPublicPath(chemin)).toBe(true);
    }
  });

  it("laisse les réseaux sociaux lire les images d'aperçu des deux accueils", () => {
    expect(isPublicPath("/opengraph-image-qoynq3")).toBe(true);
    expect(isPublicPath("/equipe/" + "a".repeat(64))).toBe(true);
    expect(isPublicPath("/equipes")).toBe(false);
    expect(isPublicPath("/premium/opengraph-image-1iyv64")).toBe(true);
    expect(isPublicPath("/location/opengraph-image-3k2x9a")).toBe(true);
  });

  it("ne s'étend pas aux adresses voisines", () => {
    expect(isPublicPath("/guide")).toBe(false);
    expect(isPublicPath("/guides")).toBe(false);
    expect(isPublicPath("/proprietaire")).toBe(false);
    expect(isPublicPath("/proprietaire-admin")).toBe(false);
  });

  it("laisse protégés les espaces connectés", () => {
    for (const chemin of ["/admin/boite", "/admin/fiches", "/client/dashboard", "/concierge/dashboard", "/partner/dashboard"]) {
      expect(isPublicPath(chemin)).toBe(false);
    }
  });
});
