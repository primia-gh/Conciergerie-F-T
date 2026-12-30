/**
 * Messages aux voyageurs : modèles rédigés par le Gérant, remplis avec les
 * informations d'un séjour, et proposés au bon moment. Rien ne part tout seul.
 * Fonctions pures (aucun accès base), donc testables.
 */
import { ajouterJours, nombreDeNuits } from "@/lib/calendrier";
import { masquerCodes } from "@/lib/agent/fiches-modele";

export const DECLENCHEURS = ["reservation", "arrivee", "depart", "aucun"] as const;
export type Declencheur = (typeof DECLENCHEURS)[number];
export const LIBELLE_DECLENCHEUR: Record<Declencheur, string> = {
  reservation: "Dès que le séjour est enregistré",
  arrivee: "Par rapport à l'arrivée",
  depart: "Par rapport au départ",
  aucun: "À la demande seulement",
};
export const estDeclencheur = (v: unknown): v is Declencheur => typeof v === "string" && (DECLENCHEURS as readonly string[]).includes(v);

/**
 * Champs remplis d'office. Les noms sont ceux que le Gérant utilise déjà dans
 * ses modèles actuels, pour qu'il puisse les recoller tels quels.
 */
export const VARIABLES = [
  { cle: "prenom_voyageur", aide: "Prénom du voyageur (premier mot du nom saisi)" },
  { cle: "nom_voyageur", aide: "Nom du voyageur, tel que saisi dans le séjour" },
  { cle: "nom_logement", aide: "Nom du logement" },
  { cle: "adresse_logement", aide: "Adresse du logement" },
  { cle: "checkin", aide: "Date d'arrivée" },
  { cle: "checkout", aide: "Date de départ" },
  { cle: "heure_checkin", aide: "Heure d'arrivée du logement" },
  { cle: "heure_checkout", aide: "Heure de départ du logement" },
  { cle: "nb_nuits", aide: "Nombre de nuits" },
  { cle: "nb_voyageurs", aide: "Nombre de personnes" },
  { cle: "lien_sejour", aide: "Lien de la page de séjour du voyageur" },
] as const;
type Cle = (typeof VARIABLES)[number]["cle"];
const CLES = new Set<string>(VARIABLES.map((v) => v.cle));
const CHAMP = /\{([a-z_]+)\}/g;

export type ContexteMessage = {
  nomVoyageur: string | null;
  nomLogement: string;
  adresseLogement: string;
  dateArrivee: string;
  dateDepart: string;
  heureArrivee: string | null;
  heureDepart: string | null;
  nombrePersonnes: number | null;
  lienSejour: string;
};

const jourLisible = (jour: string) =>
  new Date(`${jour}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const heureLisible = (h: string | null) => (h ? h.slice(0, 5).replace(":", " h ") : null);

function valeurs(c: ContexteMessage): Record<Cle, string | null> {
  const nom = c.nomVoyageur?.trim() || null;
  return {
    prenom_voyageur: nom ? nom.split(/\s+/)[0] : null,
    nom_voyageur: nom,
    nom_logement: c.nomLogement,
    adresse_logement: c.adresseLogement,
    checkin: jourLisible(c.dateArrivee),
    checkout: jourLisible(c.dateDepart),
    heure_checkin: heureLisible(c.heureArrivee),
    heure_checkout: heureLisible(c.heureDepart),
    nb_nuits: String(nombreDeNuits(c.dateArrivee, c.dateDepart)),
    nb_voyageurs: c.nombrePersonnes === null ? null : String(c.nombrePersonnes),
    lien_sejour: c.lienSejour,
  };
}

/**
 * Remplit un modèle pour un séjour. Un champ dont la valeur manque (prénom non
 * saisi, par exemple) est laissé tel quel dans le texte et signalé dans
 * `manquants` : le Gérant le voit avant de copier, plutôt qu'un message troué.
 */
export function remplirModele(contenu: string, contexte: ContexteMessage): { texte: string; manquants: string[] } {
  const v = valeurs(contexte);
  const manquants = new Set<string>();
  const texte = contenu.replace(CHAMP, (tout, cle: string) => {
    if (!CLES.has(cle)) return tout;
    const valeur = v[cle as Cle];
    if (valeur === null) {
      manquants.add(cle);
      return tout;
    }
    return valeur;
  });
  return { texte, manquants: [...manquants] };
}

/** Champs entre accolades que le site ne connaît pas (faute de frappe, ou champ d'un autre logiciel). */
export function champsInconnus(contenu: string): string[] {
  return [...new Set([...contenu.matchAll(CHAMP)].map((m) => m[1]).filter((cle) => !CLES.has(cle)))];
}

/**
 * Contrôle d'un modèle avant enregistrement. Un code d'accès ne part jamais par
 * un message automatique (règle de sécurité du projet) : un modèle qui contient
 * une ligne ressemblant à un code, ou un champ de code d'un autre logiciel, est
 * refusé. Renvoie le message d'erreur, ou `null` si le modèle est acceptable.
 */
export function erreurModele(nom: string, contenu: string): string | null {
  if (!nom.trim()) return "Donnez un nom au modèle.";
  if (nom.trim().length > 80) return "Le nom fait 80 caractères au plus.";
  if (contenu.length > 4000) return "Le message fait 4 000 caractères au plus.";
  const inconnus = champsInconnus(contenu);
  const codes = inconnus.filter((c) => c.includes("code") || c.includes("wifi") || c.includes("mot_de_passe"));
  if (codes.length > 0 || masquerCodes(contenu).lignesMasquees > 0) {
    return "Ce message semble contenir un code d'accès ou un mot de passe. Les codes ne passent jamais par ces messages : transmettez-les vous-même au voyageur.";
  }
  if (inconnus.length > 0) return `Champ inconnu : {${inconnus.join("}, {")}}. Utilisez la liste des champs proposés.`;
  return null;
}

export type ModelePourEnvoi = { id: string; nom: string; contenu: string; declencheur: string; decalageJours: number; heure: number; actif: boolean };
export type SejourPourEnvoi = { id: string; type: string; statut: string; dateArrivee: string; dateDepart: string; /** Jour (Paris) où le séjour a été enregistré dans le site. */ enregistreLe: string };

/** Nombre de jours pendant lesquels un message dû reste proposé, avant d'être abandonné. */
export const JOURS_DE_RAPPEL = 2;

/**
 * Jour et heure à partir desquels un modèle est dû pour un séjour, ou `null`
 * s'il ne se déclenche pas tout seul. « reservation » : dès l'enregistrement.
 */
export function echeance(modele: Pick<ModelePourEnvoi, "declencheur" | "decalageJours" | "heure">, sejour: SejourPourEnvoi): { jour: string; heure: number } | null {
  if (modele.declencheur === "reservation") return { jour: sejour.enregistreLe, heure: 0 };
  if (modele.declencheur === "arrivee") return { jour: ajouterJours(sejour.dateArrivee, modele.decalageJours), heure: modele.heure };
  if (modele.declencheur === "depart") return { jour: ajouterJours(sejour.dateDepart, modele.decalageJours), heure: modele.heure };
  return null;
}

/**
 * Messages à envoyer maintenant : pour chaque séjour confirmé et chaque modèle
 * actif et non vide, ceux dont l'échéance est passée depuis moins de
 * `JOURS_DE_RAPPEL` jours et qui n'ont pas été marqués envoyés. Un message de
 * bienvenue n'est plus proposé une fois le séjour terminé.
 */
export function messagesDus(
  modeles: ModelePourEnvoi[],
  sejours: SejourPourEnvoi[],
  dejaEnvoyes: Set<string>,
  maintenant: { jour: string; heure: number },
): { sejourId: string; modeleId: string; echeance: { jour: string; heure: number } }[] {
  const dus: { sejourId: string; modeleId: string; echeance: { jour: string; heure: number } }[] = [];
  for (const sejour of sejours) {
    if (sejour.type !== "reservation" || sejour.statut === "annulee") continue;
    for (const modele of modeles) {
      if (!modele.actif || !modele.contenu.trim()) continue;
      const e = echeance(modele, sejour);
      if (!e) continue;
      const passee = e.jour < maintenant.jour || (e.jour === maintenant.jour && e.heure <= maintenant.heure);
      const perimee = maintenant.jour > ajouterJours(e.jour, JOURS_DE_RAPPEL) || (modele.declencheur === "reservation" && maintenant.jour > sejour.dateDepart);
      if (!passee || perimee || dejaEnvoyes.has(cleEnvoi(sejour.id, modele.id))) continue;
      dus.push({ sejourId: sejour.id, modeleId: modele.id, echeance: e });
    }
  }
  return dus.sort((a, b) => a.echeance.jour.localeCompare(b.echeance.jour) || a.echeance.heure - b.echeance.heure);
}

export const cleEnvoi = (sejourId: string, modeleId: string) => `${sejourId}|${modeleId}`;

/** Jour et heure (0 à 23) à Paris : le serveur tourne en UTC. */
export function maintenantParis(maintenant: Date = new Date()): { jour: string; heure: number } {
  const jour = maintenant.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });
  const heure = Number(maintenant.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).slice(0, 2));
  return { jour, heure: heure % 24 };
}

/** « La veille à 19 h », « Le jour du départ à 8 h »… pour l'écran des modèles. */
export function momentLisible(modele: Pick<ModelePourEnvoi, "declencheur" | "decalageJours" | "heure">): string {
  if (modele.declencheur === "reservation") return "Dès que le séjour est enregistré";
  if (modele.declencheur === "aucun") return "À la demande seulement";
  const arrivee = modele.declencheur === "arrivee";
  const n = modele.decalageJours;
  const jour =
    n === 0
      ? `Le jour ${arrivee ? "de l'arrivée" : "du départ"}`
      : n === -1
        ? `La veille ${arrivee ? "de l'arrivée" : "du départ"}`
        : n === 1
          ? `Le lendemain ${arrivee ? "de l'arrivée" : "du départ"}`
          : `${Math.abs(n)} jours ${n < 0 ? "avant" : "après"} ${arrivee ? "l'arrivée" : "le départ"}`;
  return `${jour}, à partir de ${modele.heure} h`;
}
