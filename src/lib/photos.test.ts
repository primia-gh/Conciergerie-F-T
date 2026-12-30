import { describe, expect, it } from "vitest";
import { trierIncidents } from "./incidents";
import { cheminPhoto, refusPhoto, TAILLE_MAX_PHOTO, typeImage } from "./photos";

const octets = (...debut: number[]) => new Uint8Array([...debut, ...new Array(16).fill(0)]);
const ID = "3f2b8c1e-4d5a-4b6c-9e7f-0a1b2c3d4e5f";
const PHOTO = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

describe("typeImage", () => {
  it("reconnaît JPEG, PNG et WebP à leurs premiers octets", () => {
    expect(typeImage(octets(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(typeImage(octets(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    expect(typeImage(new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]))).toBe("webp");
  });

  it("refuse tout le reste, quel que soit le nom annoncé", () => {
    expect(typeImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(typeImage(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(typeImage(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
    expect(typeImage(octets(0x52, 0x49, 0x46, 0x46))).toBeNull(); // RIFF qui n'est pas du WebP (AVI, WAV)
    expect(typeImage(new Uint8Array())).toBeNull();
  });
});

describe("refusPhoto", () => {
  it("accepte une image de taille raisonnable", () => {
    expect(refusPhoto(200_000, "jpeg")).toBeNull();
    expect(refusPhoto(TAILLE_MAX_PHOTO, "webp")).toBeNull();
  });

  it("explique le refus", () => {
    expect(refusPhoto(0, "jpeg")).toMatch(/vide/);
    expect(refusPhoto(TAILLE_MAX_PHOTO + 1, "jpeg")).toMatch(/5 Mo/);
    expect(refusPhoto(1000, null)).toMatch(/JPEG, PNG ou WebP/);
  });
});

describe("cheminPhoto", () => {
  it("range chaque photo dans le dossier de son rattachement, sans nom d'origine", () => {
    expect(cheminPhoto("logement", ID, PHOTO, "jpeg")).toBe(`logements/${ID}/${PHOTO}.jpg`);
    expect(cheminPhoto("incident", ID, PHOTO, "png")).toBe(`incidents/${ID}/${PHOTO}.png`);
    expect(cheminPhoto("menage", ID, PHOTO, "webp")).toBe(`menages/${ID}/${PHOTO}.webp`);
  });

  it("refuse un identifiant qui sortirait du dossier", () => {
    expect(() => cheminPhoto("logement", "../../autre", PHOTO, "jpeg")).toThrow();
    expect(() => cheminPhoto("logement", ID, "x/../../y", "jpeg")).toThrow();
  });
});

describe("trierIncidents", () => {
  it("met en tête les non résolus, puis les plus graves, puis les plus récents", () => {
    const i = (id: string, statut: string, gravite: string | null, createdAt: string) => ({ id, statut, gravite, createdAt });
    const tries = trierIncidents([
      i("resolu", "resolu", "haute", "2026-06-05"),
      i("ouvert-faible", "ouvert", "faible", "2026-06-04"),
      i("en-cours", "en_cours", "haute", "2026-06-03"),
      i("ouvert-haute-ancien", "ouvert", "haute", "2026-06-01"),
      i("ouvert-haute-recent", "ouvert", "haute", "2026-06-02"),
      i("ouvert-sans-gravite", "ouvert", null, "2026-06-06"),
    ]);
    expect(tries.map((x) => x.id)).toEqual(["ouvert-haute-recent", "ouvert-haute-ancien", "ouvert-faible", "ouvert-sans-gravite", "en-cours", "resolu"]);
  });
});
