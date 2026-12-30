import { joursDuMois, nombreDeNuits } from "./calendrier";

/**
 * Facturation (lot 5) : relevé de gestion du propriétaire, facture de
 * commission, relevé de missions du prestataire. Fonctions pures.
 *
 * Choix retenus (pratique courante des conciergeries, à faire valider par le
 * comptable du Gérant) :
 * - un séjour figure sur le relevé du mois où il se TERMINE, pour son montant
 *   entier (une ligne par séjour, lisible par le propriétaire) ; le pilotage,
 *   lui, répartit au prorata des nuits : les deux écrans peuvent donc différer
 *   d'un mois à l'autre, pas sur l'année ;
 * - la commission est le taux du propriétaire appliqué aux revenus des séjours ;
 *   c'est un montant hors taxes, auquel s'ajoute la TVA si le Gérant y est soumis ;
 * - rien n'est estimé : un séjour sans montant ou un propriétaire sans taux
 *   bloque l'émission, avec la raison en clair.
 */

export const TYPES_DOCUMENT = {
  releve_proprietaire: { libelle: "Relevé de gestion", prefixe: "RG" },
  facture_commission: { libelle: "Facture", prefixe: "FA" },
  releve_prestataire: { libelle: "Relevé de missions", prefixe: "RM" },
} as const;
export type TypeDocument = keyof typeof TYPES_DOCUMENT;
export const estTypeDocument = (v: unknown): v is TypeDocument => typeof v === "string" && v in TYPES_DOCUMENT;

export type Emetteur = {
  raisonSociale: string | null;
  adresse: string | null;
  siret: string | null;
  email: string | null;
  telephone: string | null;
  /** `franchise` : TVA non applicable. `assujetti` : TVA au taux indiqué. `null` : pas encore choisi. */
  regimeTva: "franchise" | "assujetti" | null;
  tauxTva: number;
  refacturerMenages: boolean;
  refacturerIncidents: boolean;
  conditionsPaiement: string | null;
};

export type Ligne = { libelle: string; detail?: string; montant: number };

const arrondi = (n: number) => Math.round(n * 100) / 100;
const somme = (lignes: Ligne[]) => arrondi(lignes.reduce((total, l) => total + l.montant, 0));

/** « RG-2026-0007 » : préfixe du type, année, rang sur quatre chiffres. La base applique la même forme à l'émission (fonction `emettre_document_facturation`, migration 0039). */
export function formaterNumero(type: TypeDocument, annee: number, rang: number): string {
  return `${TYPES_DOCUMENT[type].prefixe}-${annee}-${String(rang).padStart(4, "0")}`;
}

/** SIRET : 14 chiffres, espaces tolérés. */
export const siretValide = (siret: string | null) => !!siret && /^\d{14}$/.test(siret.replace(/\s/g, ""));

/** Ce qui manque à l'émetteur pour qu'une FACTURE porte ses mentions obligatoires. Vide = complet. */
export function mentionsManquantes(emetteur: Emetteur): string[] {
  const manque: string[] = [];
  if (!emetteur.raisonSociale?.trim()) manque.push("la raison sociale");
  if (!emetteur.adresse?.trim()) manque.push("l'adresse");
  if (!siretValide(emetteur.siret)) manque.push("le numéro SIRET (14 chiffres)");
  if (!emetteur.regimeTva) manque.push("le régime de TVA");
  return manque;
}

/** TVA d'un montant hors taxes selon le régime de l'émetteur (0 en franchise, ou si le régime n'est pas choisi). */
export function tva(montantHt: number, emetteur: Pick<Emetteur, "regimeTva" | "tauxTva">): number {
  return emetteur.regimeTva === "assujetti" ? arrondi(montantHt * (emetteur.tauxTva / 100)) : 0;
}

export type SejourFacture = { logementNom: string; canal: string | null; dateArrivee: string; dateDepart: string; montant: number | null };
export type FraisFacture = { libelle: string; detail?: string; montant: number | null };

export type ReleveProprietaire = {
  sejours: Ligne[];
  revenus: number;
  tauxCommission: number | null;
  commissionHt: number;
  commissionTva: number;
  commissionTtc: number;
  frais: Ligne[];
  totalFrais: number;
  /** Revenus, moins la commission toutes taxes comprises, moins les frais. */
  netAReverser: number;
  /** Raisons, en clair, pour lesquelles le relevé ne peut pas encore être émis. Vide = émissible. */
  blocages: string[];
};

const LIBELLE_CANAL: Record<string, string> = { airbnb: "Airbnb", booking: "Booking", direct: "Réservation directe" };
const jourCourt = (jour: string) => `${jour.slice(8, 10)}/${jour.slice(5, 7)}`;

/**
 * Relevé de gestion d'un propriétaire pour un mois : les séjours terminés dans
 * le mois, la commission, les frais refacturés, le net à lui reverser.
 */
export function releveProprietaire(
  sejours: SejourFacture[],
  frais: FraisFacture[],
  tauxCommission: number | null,
  emetteur: Pick<Emetteur, "regimeTva" | "tauxTva">,
  mois: string,
): ReleveProprietaire {
  const jours = joursDuMois(mois);
  const duMois = sejours.filter((s) => s.dateDepart >= jours[0] && s.dateDepart <= jours[jours.length - 1]).sort((a, b) => a.dateDepart.localeCompare(b.dateDepart));
  const blocages: string[] = [];

  const sansMontant = duMois.filter((s) => s.montant === null).length;
  if (duMois.length === 0) blocages.push("Aucun séjour terminé ce mois-ci.");
  if (sansMontant > 0) blocages.push(`${sansMontant} séjour${sansMontant > 1 ? "s" : ""} sans montant : saisissez-le dans le calendrier.`);
  if (tauxCommission === null) blocages.push("Le taux de commission de ce propriétaire n'est pas renseigné.");
  const fraisSansMontant = frais.filter((f) => f.montant === null).length;
  if (fraisSansMontant > 0) blocages.push(`${fraisSansMontant} frais sans montant.`);

  const lignesSejours: Ligne[] = duMois
    .filter((s) => s.montant !== null)
    .map((s) => {
      const nuits = nombreDeNuits(s.dateArrivee, s.dateDepart);
      return {
        libelle: `${s.logementNom} · du ${jourCourt(s.dateArrivee)} au ${jourCourt(s.dateDepart)}`,
        detail: `${nuits} nuit${nuits > 1 ? "s" : ""} · ${LIBELLE_CANAL[s.canal ?? "direct"] ?? s.canal}`,
        montant: s.montant as number,
      };
    });
  const lignesFrais: Ligne[] = frais.filter((f) => f.montant !== null).map((f) => ({ libelle: f.libelle, detail: f.detail, montant: f.montant as number }));

  const revenus = somme(lignesSejours);
  const commissionHt = arrondi(revenus * ((tauxCommission ?? 0) / 100));
  const commissionTva = tva(commissionHt, emetteur);
  const commissionTtc = arrondi(commissionHt + commissionTva);
  const totalFrais = somme(lignesFrais);

  return {
    sejours: lignesSejours,
    revenus,
    tauxCommission,
    commissionHt,
    commissionTva,
    commissionTtc,
    frais: lignesFrais,
    totalFrais,
    netAReverser: arrondi(revenus - commissionTtc - totalFrais),
    blocages,
  };
}

export type MissionFacturee = { id: string; logementNom: string; date: string; type: string; montant: number | null };
export type RelevePrestataire = { missions: Ligne[]; /** Identifiants des missions du relevé, dans le même ordre : ce sont elles, et elles seules, qu'un règlement marque payées. */ missionIds: string[]; total: number; blocages: string[] };

/** Relevé de missions d'un prestataire pour un mois : ses missions terminées et le total qui lui est dû. */
export function relevePrestataire(missions: MissionFacturee[], mois: string): RelevePrestataire {
  const duMois = missions.filter((m) => m.date.startsWith(mois)).sort((a, b) => a.date.localeCompare(b.date));
  const blocages: string[] = [];
  const sansMontant = duMois.filter((m) => m.montant === null).length;
  if (duMois.length === 0) blocages.push("Aucune mission terminée ce mois-ci.");
  if (sansMontant > 0) blocages.push(`${sansMontant} mission${sansMontant > 1 ? "s" : ""} sans montant : précisez-le dans « Ménages ».`);

  const retenues = duMois.filter((m) => m.montant !== null);
  const lignes = retenues.map((m) => ({ libelle: `${m.type === "intervention" ? "Intervention" : "Ménage"} · ${m.logementNom}`, detail: `le ${jourCourt(m.date)}`, montant: m.montant as number }));
  return { missions: lignes, missionIds: retenues.map((m) => m.id), total: somme(lignes), blocages };
}

/** Contenu figé d'un document émis (colonne `contenu`) : ce qui a été calculé le jour de l'émission. */
export type ContenuDocument = {
  emetteur: Emetteur;
  tiers: { nom: string; adresse?: string | null };
  sections: { titre: string; lignes: Ligne[]; total: number }[];
  /** Lignes de synthèse sous les sections (« Commission », « TVA », « Net à vous reverser »). */
  synthese: { libelle: string; montant: number; fort?: boolean }[];
  mentions: string[];
  /** Relevé de missions : les missions qu'il couvre (absent des documents émis avant le 2026-12-30). */
  missionIds?: string[];
};
