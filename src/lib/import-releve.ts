/**
 * Import d'un relevé de réservations (fichier CSV exporté d'Airbnb, de Booking
 * ou d'un tableur) : lecture du fichier, repérage des colonnes, et
 * rapprochement avec les séjours déjà connus du site, pour compléter le nom du
 * voyageur, le nombre de personnes et le montant, que les liens de calendrier
 * ne donnent pas.
 *
 * Le format exact des fichiers n'est pas supposé : les colonnes sont devinées
 * à leur titre, puis confirmées par le Gérant avant toute écriture.
 * Fonctions pures (aucun accès base, aucun fichier gardé), donc testables.
 */

export const LIGNES_MAX = 2000;
export const COLONNES_MAX = 80;

export type Releve = { entetes: string[]; lignes: string[][] };

/** Lit un texte CSV : séparateur deviné (virgule, point-virgule ou tabulation), guillemets et retours à la ligne dans une cellule gérés. */
export function lireCsv(texte: string): Releve | { erreur: string } {
  const brut = texte.replace(/^\uFEFF/, "");
  if (!brut.trim()) return { erreur: "Le fichier est vide." };
  const premiere = brut.split(/\r?\n/, 1)[0];
  const compte = (s: string) => premiere.split(s).length - 1;
  const separateur = [";", "\t", ","].sort((a, b) => compte(b) - compte(a))[0];

  const lignes: string[][] = [];
  let ligne: string[] = [];
  let cellule = "";
  let entreGuillemets = false;
  for (let i = 0; i < brut.length; i++) {
    const c = brut[i];
    if (entreGuillemets) {
      if (c === '"' && brut[i + 1] === '"') { cellule += '"'; i++; }
      else if (c === '"') entreGuillemets = false;
      else cellule += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === separateur) { ligne.push(cellule); cellule = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && brut[i + 1] === "\n") i++;
      ligne.push(cellule); cellule = "";
      if (ligne.some((v) => v.trim())) lignes.push(ligne);
      ligne = [];
      if (lignes.length > LIGNES_MAX + 1) return { erreur: `Le fichier dépasse ${LIGNES_MAX} lignes : découpez-le par période.` };
    } else cellule += c;
  }
  ligne.push(cellule);
  if (ligne.some((v) => v.trim())) lignes.push(ligne);

  if (lignes.length < 2) return { erreur: "Le fichier ne contient qu'une ligne : il faut une ligne de titres, puis les réservations." };
  const entetes = lignes[0].map((e) => e.trim());
  if (entetes.length > COLONNES_MAX) return { erreur: "Le fichier a trop de colonnes pour être lu ici." };
  if (entetes.length < 2) return { erreur: "Une seule colonne reconnue : le fichier doit être un CSV (valeurs séparées par des virgules ou des points-virgules)." };
  return { entetes, lignes: lignes.slice(1).map((l) => entetes.map((_, i) => (l[i] ?? "").trim())) };
}

export const ROLES = ["arrivee", "depart", "voyageur", "montant", "personnes", "annonce"] as const;
export type Role = (typeof ROLES)[number];
export const LIBELLE_ROLE: Record<Role, string> = {
  arrivee: "Date d'arrivée",
  depart: "Date de départ",
  voyageur: "Nom du voyageur",
  montant: "Montant",
  personnes: "Nombre de personnes",
  annonce: "Annonce ou logement",
};
/** Colonne choisie pour chaque rôle : sa position, ou -1 si le fichier n'a pas cette information. */
export type Colonnes = Record<Role, number>;

const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Titres habituels, en français et en anglais. L'ordre compte : le premier motif qui correspond gagne.
const MOTIFS: [Role, RegExp][] = [
  ["arrivee", /arrivee|check.?in|date de debut|start date|^debut|^du$/],
  ["depart", /depart|check.?out|date de fin|end date|^fin$|^au$/],
  ["personnes", /nombre de (voyageurs|personnes)|nb|# ?of|adultes?|adults?|personnes|people|persons|^guests$|^voyageurs$/],
  ["voyageur", /nom du voyageur|guest name|voyageur|guest|booked by|booker|client|^nom$|^name$/],
  ["montant", /montant|revenus?|gains|earnings|payout|versement|amount|^prix|price|^total/],
  ["annonce", /annonce|listing|logement|property|hebergement|nom de l.etablissement|unit/],
];

/** Propose une colonne pour chaque rôle d'après les titres. Le Gérant confirme ou corrige ensuite. */
export function devinerColonnes(entetes: string[]): Colonnes {
  const choix: Colonnes = { arrivee: -1, depart: -1, voyageur: -1, montant: -1, personnes: -1, annonce: -1 };
  const prises = new Set<number>();
  for (const [role, motif] of MOTIFS) {
    const i = entetes.findIndex((e, position) => !prises.has(position) && motif.test(sansAccent(e)));
    if (i >= 0) { choix[role] = i; prises.add(i); }
  }
  return choix;
}

export const FORMATS_DATE = ["amj", "jma", "mja"] as const;
export type FormatDate = (typeof FORMATS_DATE)[number];
export const LIBELLE_FORMAT: Record<FormatDate, string> = { amj: "année-mois-jour (2026-07-14)", jma: "jour/mois/année (14/07/2026)", mja: "mois/jour/année (07/14/2026)" };

const jourValide = (a: number, m: number, j: number) => {
  const d = new Date(Date.UTC(a, m - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j;
};

/** Lit une date dans le format choisi et la rend en « AAAA-MM-JJ », ou `null` si elle est illisible. */
export function lireDate(valeur: string, format: FormatDate): string | null {
  const m = valeur.trim().match(/^(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4})/);
  if (!m) return null;
  const [x, y, z] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [an, mois, j] = format === "amj" ? [x, y, z] : format === "jma" ? [z, y, x] : [z, x, y];
  const a = an < 100 ? an + 2000 : an;
  if (a < 2000 || a > 2100 || !jourValide(a, mois, j)) return null;
  return `${a}-${String(mois).padStart(2, "0")}-${String(j).padStart(2, "0")}`;
}

/**
 * Devine le format des dates d'une colonne. « ambigu » quand rien ne permet de
 * trancher entre jour/mois et mois/jour (aucun nombre au-dessus de 12) : le
 * Gérant choisit alors lui-même.
 */
export function devinerFormatDate(valeurs: string[]): FormatDate | "ambigu" | null {
  const lues = valeurs.map((v) => v.trim().match(/^(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4})/)).filter((m) => m !== null);
  if (lues.length === 0) return null;
  if (lues.every((m) => m[1].length === 4)) return "amj";
  const premierGrand = lues.some((m) => Number(m[1]) > 12);
  const secondGrand = lues.some((m) => Number(m[2]) > 12);
  if (premierGrand && !secondGrand) return "jma";
  if (secondGrand && !premierGrand) return "mja";
  return premierGrand ? null : "ambigu";
}

/** Lit un montant écrit à la française ou à l'anglaise (« 1 234,56 € », « €1,234.56 », « 480 »). `null` si vide ou illisible. */
export function lireMontant(valeur: string): number | null {
  let s = valeur.replace(/[^\d,.\-]/g, "");
  if (!/\d/.test(s)) return null;
  const virgule = s.lastIndexOf(",");
  const point = s.lastIndexOf(".");
  if (virgule >= 0 && point >= 0) s = virgule > point ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  // Une seule sorte de signe : décimale s'il n'y en a qu'un suivi d'un ou deux chiffres, sinon séparateur de milliers.
  else if (virgule >= 0) s = /^-?\d+,\d{1,2}$/.test(s) ? s.replace(",", ".") : s.replace(/,/g, "");
  else if (point >= 0 && !/^-?\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null;
}

export type SejourConnu = { id: string; logementId: string; dateArrivee: string; dateDepart: string; nomVoyageur: string | null; nombrePersonnes: number | null; montant: number | null };

export type LigneRapprochee = {
  /** Numéro de la ligne dans le fichier (la ligne de titres est la 1). */
  numero: number;
  statut: "a_completer" | "deja_a_jour" | "introuvable" | "illisible" | "sans_logement" | "ambigu";
  detail: string;
  sejourId?: string;
  dateArrivee?: string;
  dateDepart?: string;
  /** Ce que l'import écrirait. Absent : rien à changer pour ce champ. */
  nomVoyageur?: string;
  nombrePersonnes?: number;
  montant?: number;
  /** Un montant déjà saisi et différent serait remplacé. */
  remplaceMontant?: { ancien: number; nouveau: number };
};

export type OptionsRapprochement = {
  colonnes: Colonnes;
  format: FormatDate;
  /** Logement de toutes les lignes, ou `null` pour le lire dans la colonne « annonce ». */
  logementId: string | null;
  /** Correspondance entre le texte de la colonne « annonce » et un logement du site. */
  logementParAnnonce: Record<string, string>;
  remplacerLesMontants: boolean;
};

/**
 * Rapproche chaque ligne du fichier d'un séjour connu : même logement, mêmes
 * dates d'arrivée et de départ. Rien n'est deviné : une ligne qui ne
 * correspond à aucun séjour, ou à plusieurs, est laissée de côté et signalée.
 * Un nom, un nombre de personnes ou un montant déjà présents ne sont jamais
 * effacés ; un montant différent n'est remplacé que si le Gérant l'a demandé.
 */
export function rapprocher(releve: Releve, sejours: SejourConnu[], options: OptionsRapprochement): LigneRapprochee[] {
  const { colonnes: c, format } = options;
  const parCle = new Map<string, SejourConnu[]>();
  for (const s of sejours) {
    const cle = `${s.logementId}|${s.dateArrivee}|${s.dateDepart}`;
    parCle.set(cle, [...(parCle.get(cle) ?? []), s]);
  }
  const pris = new Set<string>();

  return releve.lignes.map((ligne, i): LigneRapprochee => {
    const numero = i + 2;
    const arrivee = c.arrivee >= 0 ? lireDate(ligne[c.arrivee], format) : null;
    const depart = c.depart >= 0 ? lireDate(ligne[c.depart], format) : null;
    if (!arrivee || !depart || depart <= arrivee) return { numero, statut: "illisible", detail: "Dates illisibles ou incohérentes." };

    const annonce = c.annonce >= 0 ? ligne[c.annonce] : "";
    const logementId = options.logementId ?? options.logementParAnnonce[annonce] ?? null;
    if (!logementId) return { numero, statut: "sans_logement", detail: annonce ? `Annonce « ${annonce} » non reliée à un logement.` : "Logement non précisé.", dateArrivee: arrivee, dateDepart: depart };

    const candidats = (parCle.get(`${logementId}|${arrivee}|${depart}`) ?? []).filter((s) => !pris.has(s.id));
    if (candidats.length === 0) return { numero, statut: "introuvable", detail: "Aucun séjour à ces dates dans ce logement.", dateArrivee: arrivee, dateDepart: depart };
    if (candidats.length > 1) return { numero, statut: "ambigu", detail: "Plusieurs séjours à ces dates : à compléter à la main.", dateArrivee: arrivee, dateDepart: depart };
    const s = candidats[0];
    pris.add(s.id);

    const r: LigneRapprochee = { numero, statut: "deja_a_jour", detail: "Rien à compléter.", sejourId: s.id, dateArrivee: arrivee, dateDepart: depart };
    const nom = c.voyageur >= 0 ? ligne[c.voyageur].replace(/\s+/g, " ").trim().slice(0, 120) : "";
    if (nom && !s.nomVoyageur) r.nomVoyageur = nom;
    const personnes = c.personnes >= 0 ? Number(ligne[c.personnes].replace(/[^\d]/g, "")) : NaN;
    if (Number.isInteger(personnes) && personnes >= 1 && personnes <= 50 && s.nombrePersonnes === null) r.nombrePersonnes = personnes;
    const montant = c.montant >= 0 ? lireMontant(ligne[c.montant]) : null;
    if (montant !== null) {
      if (s.montant === null) r.montant = montant;
      else if (s.montant !== montant) {
        r.remplaceMontant = { ancien: s.montant, nouveau: montant };
        if (options.remplacerLesMontants) r.montant = montant;
      }
    }
    if (r.nomVoyageur !== undefined || r.nombrePersonnes !== undefined || r.montant !== undefined) {
      r.statut = "a_completer";
      r.detail = "Séjour reconnu.";
    } else if (r.remplaceMontant) r.detail = "Montant déjà saisi, différent : gardé tel quel.";
    return r;
  });
}

/** Textes distincts de la colonne « annonce », dans l'ordre du fichier. */
export function annoncesDuReleve(releve: Releve, colonne: number): string[] {
  return colonne < 0 ? [] : [...new Set(releve.lignes.map((l) => l[colonne]).filter(Boolean))];
}

/** Relie d'office une annonce à un logement quand leurs noms sont les mêmes (sans tenir compte des majuscules ni des accents). */
export function relierAnnonces(annonces: string[], logements: { id: string; nom: string }[]): Record<string, string> {
  const parNom = new Map(logements.map((l) => [sansAccent(l.nom), l.id]));
  return Object.fromEntries(annonces.flatMap((a) => (parNom.has(sansAccent(a)) ? [[a, parNom.get(sansAccent(a)) as string]] : [])));
}
