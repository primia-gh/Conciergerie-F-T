import { describe, expect, it } from "vitest";
import { isPublicPath } from "./middleware";

const ID = "e87608d7-c855-4731-9250-bedac12eec43";

describe("isPublicPath", () => {
  it("ouvre sans compte les liens envoyés au voyageur et au propriétaire", () => {
    expect(isPublicPath(`/guide/${ID}`)).toBe(true);
    expect(isPublicPath(`/proprietaire/${ID}`)).toBe(true);
  });

  it("garde publiques les pages déjà ouvertes à tous", () => {
    for (const chemin of ["/", "/login", "/proprietaires", "/confidentialite"]) {
      expect(isPublicPath(chemin)).toBe(true);
    }
  });

  it("n'ouvre plus les anciennes pages de Premium ni l'inscription publique", () => {
    for (const chemin of ["/premium", "/premium/forfaits", "/location", "/signup", "/compte-supprime"]) {
      expect(isPublicPath(chemin)).toBe(false);
    }
  });

  it("ouvre sans compte les étapes du mot de passe oublié et l'arrivée des liens e-mail", () => {
    for (const chemin of ["/mot-de-passe-oublie", "/nouveau-mot-de-passe", "/auth/callback"]) {
      expect(isPublicPath(chemin)).toBe(true);
    }
  });

  it("laisse les réseaux sociaux lire l'image d'aperçu de l'accueil", () => {
    expect(isPublicPath("/opengraph-image-qoynq3")).toBe(true);
  });

  it("ne s'étend pas aux adresses voisines", () => {
    expect(isPublicPath("/guide")).toBe(false);
    expect(isPublicPath("/guides")).toBe(false);
    expect(isPublicPath("/proprietaire")).toBe(false);
    expect(isPublicPath("/proprietaire-admin")).toBe(false);
  });

  it("laisse protégés les espaces connectés", () => {
    for (const chemin of ["/admin/boite", "/admin/fiches", "/admin/dashboard", "/account", "/acces-en-attente"]) {
      expect(isPublicPath(chemin)).toBe(false);
    }
  });
});
