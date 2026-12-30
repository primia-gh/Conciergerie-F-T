import { describe, expect, it } from "vitest";
import { formaterNumero, mentionsManquantes, relevePrestataire, releveProprietaire, siretValide, tva, type Emetteur, type SejourFacture } from "./facturation";

const EMETTEUR: Emetteur = {
  raisonSociale: "Conciergerie Exemple",
  adresse: "1 rue Exemple, 67000 Ville",
  siret: "123 456 789 00012",
  email: null,
  telephone: null,
  regimeTva: "franchise",
  tauxTva: 20,
  refacturerMenages: false,
  refacturerIncidents: false,
  conditionsPaiement: null,
};
const s = (dateArrivee: string, dateDepart: string, montant: number | null, canal = "airbnb"): SejourFacture => ({ logementNom: "Logement 1", canal, dateArrivee, dateDepart, montant });

describe("formaterNumero", () => {
  it("écrit le préfixe du type, l'année et un rang sur quatre chiffres", () => {
    expect(formaterNumero("releve_proprietaire", 2026, 7)).toBe("RG-2026-0007");
    expect(formaterNumero("facture_commission", 2027, 123)).toBe("FA-2027-0123");
    expect(formaterNumero("releve_prestataire", 2026, 1)).toBe("RM-2026-0001");
  });
});

describe("mentionsManquantes", () => {
  it("ne manque rien quand l'émetteur est complet", () => {
    expect(mentionsManquantes(EMETTEUR)).toEqual([]);
  });

  it("liste tout ce qui manque, y compris un SIRET mal écrit et un régime non choisi", () => {
    expect(mentionsManquantes({ ...EMETTEUR, raisonSociale: " ", adresse: null, siret: "12345", regimeTva: null })).toEqual([
      "la raison sociale",
      "l'adresse",
      "le numéro SIRET (14 chiffres)",
      "le régime de TVA",
    ]);
    expect(siretValide("12345678900012")).toBe(true);
    expect(siretValide("1234567890001A")).toBe(false);
    expect(siretValide(null)).toBe(false);
  });
});

describe("tva", () => {
  it("vaut zéro en franchise ou sans régime, et le taux sinon", () => {
    expect(tva(200, { regimeTva: "franchise", tauxTva: 20 })).toBe(0);
    expect(tva(200, { regimeTva: null, tauxTva: 20 })).toBe(0);
    expect(tva(200, { regimeTva: "assujetti", tauxTva: 20 })).toBe(40);
    expect(tva(33.33, { regimeTva: "assujetti", tauxTva: 20 })).toBe(6.67);
  });
});

describe("releveProprietaire", () => {
  it("prend les séjours terminés dans le mois, pour leur montant entier", () => {
    const r = releveProprietaire([s("2026-05-28", "2026-06-03", 600), s("2026-06-10", "2026-06-15", 400, "booking"), s("2026-06-28", "2026-07-02", 500)], [], 20, EMETTEUR, "2026-06");
    expect(r.sejours.map((l) => l.montant)).toEqual([600, 400]);
    expect(r.sejours[0]).toEqual({ libelle: "Logement 1 · du 28/05 au 03/06", detail: "6 nuits · Airbnb", montant: 600 });
    expect(r.revenus).toBe(1000);
    expect(r.commissionHt).toBe(200);
    expect(r.commissionTva).toBe(0);
    expect(r.netAReverser).toBe(800);
    expect(r.blocages).toEqual([]);
  });

  it("ajoute la TVA à la commission quand l'émetteur y est soumis, et déduit les frais", () => {
    const r = releveProprietaire([s("2026-06-10", "2026-06-15", 1000)], [{ libelle: "Ménage", montant: 45 }], 20, { regimeTva: "assujetti", tauxTva: 20 }, "2026-06");
    expect(r.commissionHt).toBe(200);
    expect(r.commissionTva).toBe(40);
    expect(r.commissionTtc).toBe(240);
    expect(r.totalFrais).toBe(45);
    expect(r.netAReverser).toBe(715);
  });

  it("bloque l'émission au lieu d'estimer : séjour sans montant, taux absent, mois vide", () => {
    const sansMontant = releveProprietaire([s("2026-06-10", "2026-06-15", null), s("2026-06-16", "2026-06-18", 200)], [], 20, EMETTEUR, "2026-06");
    expect(sansMontant.blocages).toEqual(["1 séjour sans montant : saisissez-le dans le calendrier."]);
    expect(sansMontant.revenus).toBe(200);

    const sansTaux = releveProprietaire([s("2026-06-10", "2026-06-15", 500)], [], null, EMETTEUR, "2026-06");
    expect(sansTaux.blocages).toEqual(["Le taux de commission de ce propriétaire n'est pas renseigné."]);
    expect(sansTaux.commissionHt).toBe(0);

    expect(releveProprietaire([], [], 20, EMETTEUR, "2026-06").blocages).toEqual(["Aucun séjour terminé ce mois-ci."]);
  });

  it("accepte un taux de zéro (logement du Gérant) : rien n'est retenu", () => {
    const r = releveProprietaire([s("2026-06-10", "2026-06-15", 500)], [], 0, EMETTEUR, "2026-06");
    expect(r.blocages).toEqual([]);
    expect(r.netAReverser).toBe(500);
  });
});

describe("relevePrestataire", () => {
  it("additionne les missions terminées du mois", () => {
    const r = relevePrestataire(
      [
        { id: "m1", logementNom: "Logement 1", date: "2026-06-03", type: "menage", montant: 45 },
        { id: "m2", logementNom: "Logement 2", date: "2026-06-20", type: "intervention", montant: 60.5 },
        { id: "m3", logementNom: "Logement 1", date: "2026-07-01", type: "menage", montant: 45 },
      ],
      "2026-06",
    );
    expect(r.total).toBe(105.5);
    // Seules les missions du mois, dans l'ordre du relevé : ce sont elles qu'un règlement marquera payées.
    expect(r.missionIds).toEqual(["m1", "m2"]);
    expect(r.missions[1]).toEqual({ libelle: "Intervention · Logement 2", detail: "le 20/06", montant: 60.5 });
    expect(r.blocages).toEqual([]);
  });

  it("bloque si une mission n'a pas de montant, ou s'il n'y en a aucune", () => {
    expect(relevePrestataire([{ id: "m4", logementNom: "L", date: "2026-06-03", type: "menage", montant: null }], "2026-06").blocages).toEqual(["1 mission sans montant : précisez-le dans « Ménages »."]);
    expect(relevePrestataire([], "2026-06").blocages).toEqual(["Aucune mission terminée ce mois-ci."]);
  });
});
