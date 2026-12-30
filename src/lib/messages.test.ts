import { describe, expect, it } from "vitest";
import { champsInconnus, cleEnvoi, echeance, erreurModele, maintenantParis, messagesDus, momentLisible, remplirModele, type ContexteMessage, type ModelePourEnvoi, type SejourPourEnvoi } from "./messages";

const CONTEXTE: ContexteMessage = {
  nomVoyageur: "Léa Martin",
  nomLogement: "Studio des Tanneurs",
  adresseLogement: "12 rue Exemple, 68000 Ville",
  dateArrivee: "2026-07-10",
  dateDepart: "2026-07-14",
  heureArrivee: "16:00:00",
  heureDepart: "10:00:00",
  nombrePersonnes: 2,
  lienSejour: "https://exemple.fr/sejour/abc",
};

describe("remplirModele", () => {
  it("remplit tous les champs connus", () => {
    const { texte, manquants } = remplirModele(
      "Bonjour {prenom_voyageur}, bienvenue au {nom_logement} ({adresse_logement}) du {checkin} au {checkout}, {nb_nuits} nuits, {nb_voyageurs} personnes. Arrivée dès {heure_checkin}, départ avant {heure_checkout}. {lien_sejour}",
      CONTEXTE,
    );
    expect(texte).toBe(
      "Bonjour Léa, bienvenue au Studio des Tanneurs (12 rue Exemple, 68000 Ville) du vendredi 10 juillet au mardi 14 juillet, 4 nuits, 2 personnes. Arrivée dès 16 h 00, départ avant 10 h 00. https://exemple.fr/sejour/abc",
    );
    expect(manquants).toEqual([]);
  });

  it("laisse visible et signale un champ dont la valeur manque, au lieu de trouer le message", () => {
    const { texte, manquants } = remplirModele("Bonjour {prenom_voyageur}, vous serez {nb_voyageurs}.", { ...CONTEXTE, nomVoyageur: null, nombrePersonnes: null });
    expect(texte).toBe("Bonjour {prenom_voyageur}, vous serez {nb_voyageurs}.");
    expect(manquants).toEqual(["prenom_voyageur", "nb_voyageurs"]);
  });

  it("ne touche pas à un champ inconnu ni à des accolades ordinaires", () => {
    expect(remplirModele("Code : {code_acces} {Bonjour}", CONTEXTE).texte).toBe("Code : {code_acces} {Bonjour}");
    expect(champsInconnus("{prenom_voyageur} {titre_annonce} {titre_annonce}")).toEqual(["titre_annonce"]);
  });
});

describe("erreurModele", () => {
  it("accepte un modèle ordinaire, et un modèle vide", () => {
    expect(erreurModele("Bienvenue", "Bonjour {prenom_voyageur}, voici votre page : {lien_sejour}")).toBeNull();
    expect(erreurModele("Bienvenue", "")).toBeNull();
  });

  it("refuse tout ce qui ressemble à un code d'accès ou à un champ de code", () => {
    expect(erreurModele("Arrivée", "Le code de la boîte à clés : 4821")).toContain("code d'accès");
    expect(erreurModele("Arrivée", "Votre code : {code_acces}")).toContain("code d'accès");
    expect(erreurModele("Wifi", "Mot de passe wifi : Soleil2026!")).toContain("code d'accès");
  });

  it("refuse un champ inconnu, un nom vide, un texte trop long", () => {
    expect(erreurModele("Bienvenue", "Bonjour {prenom}")).toBe("Champ inconnu : {prenom}. Utilisez la liste des champs proposés.");
    expect(erreurModele("  ", "Bonjour")).toBe("Donnez un nom au modèle.");
    expect(erreurModele("Long", "a".repeat(4001))).toContain("4 000");
  });
});

const modele = (id: string, autres: Partial<ModelePourEnvoi>): ModelePourEnvoi => ({ id, nom: id, contenu: "Bonjour", declencheur: "arrivee", decalageJours: 0, heure: 9, actif: true, ...autres });
const SEJOUR: SejourPourEnvoi = { id: "s1", type: "reservation", statut: "confirmee", dateArrivee: "2026-07-10", dateDepart: "2026-07-14", enregistreLe: "2026-06-20" };

describe("echeance et messagesDus", () => {
  const veille = modele("veille", { declencheur: "arrivee", decalageJours: -1, heure: 19 });
  const depart = modele("depart", { declencheur: "depart", heure: 8 });
  const bienvenue = modele("bienvenue", { declencheur: "reservation" });

  it("calcule l'échéance de chaque déclencheur", () => {
    expect(echeance(veille, SEJOUR)).toEqual({ jour: "2026-07-09", heure: 19 });
    expect(echeance(depart, SEJOUR)).toEqual({ jour: "2026-07-14", heure: 8 });
    expect(echeance(bienvenue, SEJOUR)).toEqual({ jour: "2026-06-20", heure: 0 });
    expect(echeance(modele("x", { declencheur: "aucun" }), SEJOUR)).toBeNull();
  });

  it("propose le message de la veille à partir de 19 h, pas avant", () => {
    const a = (jour: string, heure: number) => messagesDus([veille], [SEJOUR], new Set(), { jour, heure }).map((m) => m.modeleId);
    expect(a("2026-07-09", 18)).toEqual([]);
    expect(a("2026-07-09", 19)).toEqual(["veille"]);
    expect(a("2026-07-10", 7)).toEqual(["veille"]);
  });

  it("abandonne un message resté sans envoi plus de deux jours", () => {
    const a = (jour: string) => messagesDus([veille], [SEJOUR], new Set(), { jour, heure: 12 }).length;
    expect(a("2026-07-11")).toBe(1);
    expect(a("2026-07-12")).toBe(0);
  });

  it("ne propose ni un message déjà envoyé, ni un modèle vide ou inactif, ni pour un séjour annulé ou des dates fermées", () => {
    const maintenant = { jour: "2026-07-09", heure: 20 };
    expect(messagesDus([veille], [SEJOUR], new Set([cleEnvoi("s1", "veille")]), maintenant)).toEqual([]);
    expect(messagesDus([{ ...veille, contenu: "   " }], [SEJOUR], new Set(), maintenant)).toEqual([]);
    expect(messagesDus([{ ...veille, actif: false }], [SEJOUR], new Set(), maintenant)).toEqual([]);
    expect(messagesDus([veille], [{ ...SEJOUR, statut: "annulee" }], new Set(), maintenant)).toEqual([]);
    expect(messagesDus([veille], [{ ...SEJOUR, type: "blocage" }], new Set(), maintenant)).toEqual([]);
  });

  it("propose la bienvenue dès l'enregistrement, pendant deux jours", () => {
    const a = (jour: string) => messagesDus([bienvenue], [SEJOUR], new Set(), { jour, heure: 0 }).length;
    expect(a("2026-06-20")).toBe(1);
    expect(a("2026-06-22")).toBe(1);
    expect(a("2026-06-23")).toBe(0);
  });

  it("classe les messages dus par échéance", () => {
    const dus = messagesDus([depart, veille], [{ ...SEJOUR, dateArrivee: "2026-07-13", dateDepart: "2026-07-14" }], new Set(), { jour: "2026-07-14", heure: 9 });
    expect(dus.map((m) => m.modeleId)).toEqual(["veille", "depart"]);
  });
});

describe("heure de Paris et libellés", () => {
  it("donne le jour et l'heure de Paris, été comme hiver", () => {
    expect(maintenantParis(new Date("2026-07-09T17:30:00Z"))).toEqual({ jour: "2026-07-09", heure: 19 });
    expect(maintenantParis(new Date("2026-12-30T23:30:00Z"))).toEqual({ jour: "2026-12-31", heure: 0 });
  });

  it("décrit le moment d'envoi en clair", () => {
    expect(momentLisible({ declencheur: "arrivee", decalageJours: -1, heure: 19 })).toBe("La veille de l'arrivée, à partir de 19 h");
    expect(momentLisible({ declencheur: "arrivee", decalageJours: 0, heure: 16 })).toBe("Le jour de l'arrivée, à partir de 16 h");
    expect(momentLisible({ declencheur: "depart", decalageJours: 0, heure: 8 })).toBe("Le jour du départ, à partir de 8 h");
    expect(momentLisible({ declencheur: "depart", decalageJours: 1, heure: 10 })).toBe("Le lendemain du départ, à partir de 10 h");
    expect(momentLisible({ declencheur: "arrivee", decalageJours: -3, heure: 9 })).toBe("3 jours avant l'arrivée, à partir de 9 h");
    expect(momentLisible({ declencheur: "reservation", decalageJours: 0, heure: 9 })).toBe("Dès que le séjour est enregistré");
  });
});
