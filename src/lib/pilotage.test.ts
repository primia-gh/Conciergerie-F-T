import { describe, expect, it } from "vitest";
import { chiffresDuMois, commissionDuMois, douzeMois, enAlerte, moyenne, nuitsDansLeMois, type SejourPilotage } from "./pilotage";

const s = (dateArrivee: string, dateDepart: string, autres: Partial<SejourPilotage> = {}): SejourPilotage => ({
  logementId: "L1",
  canal: "airbnb",
  type: "reservation",
  statut: "confirmee",
  dateArrivee,
  dateDepart,
  montant: null,
  ...autres,
});

describe("nuitsDansLeMois", () => {
  it("coupe un séjour aux bords du mois", () => {
    expect(nuitsDansLeMois(s("2026-06-10", "2026-06-15"), "2026-06")).toBe(5);
    expect(nuitsDansLeMois(s("2026-05-28", "2026-06-03"), "2026-06")).toBe(2);
    expect(nuitsDansLeMois(s("2026-06-28", "2026-07-04"), "2026-06")).toBe(3);
    expect(nuitsDansLeMois(s("2026-05-01", "2026-08-01"), "2026-06")).toBe(30);
    expect(nuitsDansLeMois(s("2026-07-01", "2026-07-05"), "2026-06")).toBe(0);
    expect(nuitsDansLeMois(s("2026-05-20", "2026-06-01"), "2026-06")).toBe(0);
  });
});

describe("chiffresDuMois", () => {
  it("calcule l'occupation sur tous les logements, vides compris", () => {
    const c = chiffresDuMois([s("2026-06-01", "2026-06-16")], ["L1", "L2"], "2026-06");
    expect(c.nuits).toBe(15);
    expect(c.nuitsDisponibles).toBe(60);
    expect(c.occupation).toBe(0.25);
    expect(c.sejours).toBe(1);
    expect(c.parLogement.L2).toEqual({ nuits: 0, revenus: 0, sejours: 0 });
  });

  it("répartit le montant d'un séjour à cheval au prorata des nuits", () => {
    const sejour = s("2026-06-28", "2026-07-04", { montant: 600 });
    expect(chiffresDuMois([sejour], ["L1"], "2026-06").revenus).toBe(300);
    expect(chiffresDuMois([sejour], ["L1"], "2026-07").revenus).toBe(300);
    // Le séjour n'est compté comme « séjour du mois » que là où il commence.
    expect(chiffresDuMois([sejour], ["L1"], "2026-06").sejours).toBe(1);
    expect(chiffresDuMois([sejour], ["L1"], "2026-07").sejours).toBe(0);
  });

  it("n'invente pas de revenu pour un séjour sans montant, et le signale", () => {
    const c = chiffresDuMois([s("2026-06-01", "2026-06-05"), s("2026-06-10", "2026-06-12", { montant: 200, canal: "direct" })], ["L1"], "2026-06");
    expect(c.revenus).toBe(200);
    expect(c.sansMontant).toBe(1);
    expect(c.parCanal).toEqual({ direct: 200 });
    expect(c.nuits).toBe(6);
  });

  it("ignore les séjours annulés et les dates fermées", () => {
    const c = chiffresDuMois([s("2026-06-01", "2026-06-05", { statut: "annulee", montant: 400 }), s("2026-06-10", "2026-06-20", { type: "blocage" })], ["L1"], "2026-06");
    expect(c).toMatchObject({ nuits: 0, revenus: 0, sejours: 0, sansMontant: 0, occupation: 0 });
  });

  it("ne compte qu'une fois une nuit réservée deux fois, et ne dépasse jamais 100 %", () => {
    const c = chiffresDuMois([s("2026-06-01", "2026-07-01"), s("2026-06-10", "2026-06-20", { canal: "booking" })], ["L1"], "2026-06");
    expect(c.nuits).toBe(30);
    expect(c.occupation).toBe(1);
  });

  it("n'a pas de taux d'occupation sans logement", () => {
    expect(chiffresDuMois([], [], "2026-06").occupation).toBeNull();
  });
});

describe("douzeMois", () => {
  it("donne douze mois qui se terminent par le mois demandé", () => {
    const mois = douzeMois([s("2026-03-10", "2026-03-20")], ["L1"], "2026-06").map((c) => c.mois);
    expect(mois).toHaveLength(12);
    expect(mois[0]).toBe("2025-07");
    expect(mois[11]).toBe("2026-06");
  });
});

describe("commissionDuMois", () => {
  it("applique le taux de chaque propriétaire et signale les logements sans taux", () => {
    const c = chiffresDuMois([s("2026-06-01", "2026-06-11", { montant: 1000 }), s("2026-06-01", "2026-06-05", { logementId: "L2", montant: 400 })], ["L1", "L2", "L3"], "2026-06");
    expect(commissionDuMois(c, { L1: 20, L2: null, L3: 20 })).toEqual({ commission: 200, logementsSansTaux: 1 });
  });
});

describe("moyenne et enAlerte", () => {
  it("fait la moyenne des valeurs connues seulement", () => {
    expect(moyenne([5, 4, null, undefined, 4.5])).toBe(4.5);
    expect(moyenne([null])).toBeNull();
    expect(moyenne([4, 5, 5])).toBe(4.7);
  });

  it("alerte quand la quantité atteint le seuil, sauf seuil à zéro", () => {
    expect(enAlerte({ quantite: 2, seuilAlerte: 2 })).toBe(true);
    expect(enAlerte({ quantite: 3, seuilAlerte: 2 })).toBe(false);
    expect(enAlerte({ quantite: 0, seuilAlerte: 0 })).toBe(false);
  });
});
