import { describe, expect, it } from "vitest";
import { annoncesDuReleve, devinerColonnes, devinerFormatDate, lireCsv, lireDate, lireMontant, rapprocher, relierAnnonces, type Releve, type SejourConnu } from "./import-releve";

const releve = (texte: string) => lireCsv(texte) as Releve;

describe("lireCsv", () => {
  it("lit un fichier à virgules, avec guillemets, virgule et retour à la ligne dans une cellule", () => {
    const r = releve('Date,Guest,Note\r\n2026-07-10,"Martin, Léa","ligne 1\nligne 2"\r\n2026-07-12,"Dit ""Bob""",\r\n');
    expect(r.entetes).toEqual(["Date", "Guest", "Note"]);
    expect(r.lignes).toEqual([
      ["2026-07-10", "Martin, Léa", "ligne 1\nligne 2"],
      ["2026-07-12", 'Dit "Bob"', ""],
    ]);
  });

  it("reconnaît le point-virgule et la tabulation, ignore la marque de début de fichier et les lignes vides", () => {
    expect(releve("\uFEFFArrivée;Départ;Montant\n10/07/2026;14/07/2026;480,50\n\n").lignes).toEqual([["10/07/2026", "14/07/2026", "480,50"]]);
    expect(releve("a\tb\n1\t2\n").lignes).toEqual([["1", "2"]]);
  });

  it("complète une ligne trop courte et coupe une ligne trop longue", () => {
    expect(releve("a,b,c\n1\n1,2,3,4\n").lignes).toEqual([["1", "", ""], ["1", "2", "3"]]);
  });

  it("refuse un fichier vide, sans réservation, d'une seule colonne ou trop long", () => {
    expect(lireCsv("  ")).toEqual({ erreur: "Le fichier est vide." });
    expect(lireCsv("a,b\n")).toHaveProperty("erreur");
    expect(lireCsv("une seule colonne\nvaleur\n")).toHaveProperty("erreur");
    expect(lireCsv("a,b\n" + "1,2\n".repeat(2500))).toHaveProperty("erreur");
  });
});

describe("devinerColonnes", () => {
  it("reconnaît des titres en français", () => {
    expect(devinerColonnes(["Logement", "Nom du voyageur", "Date d'arrivée", "Date de départ", "Nombre de voyageurs", "Montant"])).toEqual({ annonce: 0, voyageur: 1, arrivee: 2, depart: 3, personnes: 4, montant: 5 });
  });

  it("reconnaît des titres en anglais, et ne confond pas le nom du voyageur avec le nombre de voyageurs", () => {
    expect(devinerColonnes(["Confirmation code", "Guest name", "# of adults", "Start date", "End date", "Listing", "Earnings"])).toEqual({ voyageur: 1, personnes: 2, arrivee: 3, depart: 4, annonce: 5, montant: 6 });
    expect(devinerColonnes(["Check-in", "Check-out", "Booked by", "Persons", "Price"])).toEqual({ arrivee: 0, depart: 1, voyageur: 2, personnes: 3, montant: 4, annonce: -1 });
  });

  it("laisse à -1 ce qu'il ne trouve pas", () => {
    expect(devinerColonnes(["x", "y"])).toEqual({ arrivee: -1, depart: -1, voyageur: -1, montant: -1, personnes: -1, annonce: -1 });
  });
});

describe("dates", () => {
  it("lit les trois formats et refuse une date impossible", () => {
    expect(lireDate("2026-07-14", "amj")).toBe("2026-07-14");
    expect(lireDate("14/07/2026", "jma")).toBe("2026-07-14");
    expect(lireDate("7/14/26", "mja")).toBe("2026-07-14");
    expect(lireDate("14.07.2026 15:00", "jma")).toBe("2026-07-14");
    expect(lireDate("31/02/2026", "jma")).toBeNull();
    expect(lireDate("14/07/2026", "mja")).toBeNull();
    expect(lireDate("juillet", "jma")).toBeNull();
  });

  it("devine le format quand c'est possible, et dit quand c'est ambigu", () => {
    expect(devinerFormatDate(["2026-07-14", "2026-08-01"])).toBe("amj");
    expect(devinerFormatDate(["03/07/2026", "14/07/2026"])).toBe("jma");
    expect(devinerFormatDate(["07/03/2026", "07/14/2026"])).toBe("mja");
    expect(devinerFormatDate(["03/07/2026", "05/08/2026"])).toBe("ambigu");
    expect(devinerFormatDate(["", "texte"])).toBeNull();
    expect(devinerFormatDate(["14/07/2026", "07/14/2026"])).toBeNull();
  });
});

describe("lireMontant", () => {
  it("lit les écritures française et anglaise", () => {
    expect(lireMontant("480")).toBe(480);
    expect(lireMontant("480,50 €")).toBe(480.5);
    expect(lireMontant("1 234,56 €")).toBe(1234.56);
    expect(lireMontant("1.234,56")).toBe(1234.56);
    expect(lireMontant("€1,234.56")).toBe(1234.56);
    expect(lireMontant("$1,234")).toBe(1234);
    expect(lireMontant("1.234")).toBe(1234);
    expect(lireMontant("12.5")).toBe(12.5);
  });

  it("rend null pour une cellule vide, du texte ou un montant négatif", () => {
    expect(lireMontant("")).toBeNull();
    expect(lireMontant("n/a")).toBeNull();
    expect(lireMontant("-50,00")).toBeNull();
  });
});

describe("rapprocher", () => {
  const sejour = (id: string, dateArrivee: string, dateDepart: string, autres: Partial<SejourConnu> = {}): SejourConnu => ({ id, logementId: "L1", dateArrivee, dateDepart, nomVoyageur: null, nombrePersonnes: null, montant: null, ...autres });
  const FICHIER = releve("Arrivée;Départ;Voyageur;Personnes;Montant;Annonce\n10/07/2026;14/07/2026;Léa Martin;2;480,50 €;Studio\n20/07/2026;25/07/2026;Tom Roy;4;900;Maison\n01/08/2026;03/08/2026;Zoé;1;200;Studio\nbientôt;05/08/2026;;;;Studio\n");
  const options = { colonnes: devinerColonnes(FICHIER.entetes), format: "jma" as const, logementId: null, logementParAnnonce: { Studio: "L1" }, remplacerLesMontants: false };

  it("complète le séjour reconnu, signale l'annonce non reliée, le séjour introuvable et la ligne illisible", () => {
    const r = rapprocher(FICHIER, [sejour("s1", "2026-07-10", "2026-07-14")], options);
    expect(r.map((l) => l.statut)).toEqual(["a_completer", "sans_logement", "introuvable", "illisible"]);
    expect(r[0]).toMatchObject({ numero: 2, sejourId: "s1", nomVoyageur: "Léa Martin", nombrePersonnes: 2, montant: 480.5 });
  });

  it("n'efface jamais ce qui est déjà saisi, et ne remplace un montant différent que sur demande", () => {
    const connu = [sejour("s1", "2026-07-10", "2026-07-14", { nomVoyageur: "Mme Martin", nombrePersonnes: 3, montant: 450 })];
    const garde = rapprocher(FICHIER, connu, options)[0];
    expect(garde).toMatchObject({ statut: "deja_a_jour", remplaceMontant: { ancien: 450, nouveau: 480.5 } });
    expect(garde.montant).toBeUndefined();
    expect(garde.nomVoyageur).toBeUndefined();
    const remplace = rapprocher(FICHIER, connu, { ...options, remplacerLesMontants: true })[0];
    expect(remplace).toMatchObject({ statut: "a_completer", montant: 480.5 });
    expect(remplace.nomVoyageur).toBeUndefined();
  });

  it("ne dit rien à compléter quand tout est déjà identique", () => {
    const r = rapprocher(FICHIER, [sejour("s1", "2026-07-10", "2026-07-14", { nomVoyageur: "Léa Martin", nombrePersonnes: 2, montant: 480.5 })], options)[0];
    expect(r).toMatchObject({ statut: "deja_a_jour" });
    expect(r.remplaceMontant).toBeUndefined();
  });

  it("applique un seul logement à tout le fichier quand le Gérant le choisit", () => {
    const r = rapprocher(FICHIER, [sejour("s2", "2026-07-20", "2026-07-25")], { ...options, logementId: "L1" });
    expect(r[1]).toMatchObject({ statut: "a_completer", sejourId: "s2", montant: 900 });
  });

  it("ne choisit pas entre deux séjours aux mêmes dates, et n'attribue pas deux lignes au même séjour", () => {
    const double = [sejour("a", "2026-07-10", "2026-07-14"), sejour("b", "2026-07-10", "2026-07-14")];
    expect(rapprocher(FICHIER, double, options)[0].statut).toBe("ambigu");
    const deuxLignes = releve("Arrivée;Départ;Montant\n10/07/2026;14/07/2026;100\n10/07/2026;14/07/2026;200\n");
    const r = rapprocher(deuxLignes, [sejour("s1", "2026-07-10", "2026-07-14")], { ...options, colonnes: devinerColonnes(deuxLignes.entetes), logementId: "L1" });
    expect(r.map((l) => l.statut)).toEqual(["a_completer", "introuvable"]);
  });

  it("refuse un départ avant l'arrivée", () => {
    const r = rapprocher(releve("Arrivée;Départ\n14/07/2026;10/07/2026\n"), [], { ...options, colonnes: { ...options.colonnes, arrivee: 0, depart: 1 }, logementId: "L1" });
    expect(r[0].statut).toBe("illisible");
  });
});

describe("annonces", () => {
  it("liste les annonces du fichier et relie celles qui portent le nom d'un logement", () => {
    const r = releve("Annonce;Arrivée\nStudio des Tanneurs;x\nBel appartement;x\nstudio des tanneurs;x\n");
    expect(annoncesDuReleve(r, 0)).toEqual(["Studio des Tanneurs", "Bel appartement", "studio des tanneurs"]);
    expect(annoncesDuReleve(r, -1)).toEqual([]);
    expect(relierAnnonces(annoncesDuReleve(r, 0), [{ id: "L1", nom: "Studio des Tanneurs" }])).toEqual({ "Studio des Tanneurs": "L1", "studio des tanneurs": "L1" });
  });
});
