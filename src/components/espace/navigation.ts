import type { Profile } from "@/server/auth/session";

export type RoleEspace = Profile["role"];

export type LienEspace = {
  href: string;
  libelle: string;
  /** Autres débuts d'adresse qui rendent ce lien actif (pages de détail). */
  aussi?: string[];
  /** Adresses qui ne le rendent jamais actif, même si elles commencent pareil. */
  sauf?: string[];
  /** Rubrique du menu : les liens d'une même rubrique sont rangés sous un seul intitulé. */
  groupe?: string;
};

export type Espace = {
  /** Nom affiché à côté de la marque (« Espace client »). */
  nom: string;
  accueil: string;
  liens: LienEspace[];
  /** Page publique ouverte par « Voir le site ». */
  voirLeSite: string;
  /** Cloche de notifications : seuls les clients et concierges en reçoivent. */
  notifications: boolean;
};

/**
 * Menu de chaque espace connecté. Seules les pages qui existent y figurent ;
 * « Mon compte » et « Se déconnecter » sont communs (menu du compte).
 */
export const ESPACES: Record<RoleEspace, Espace> = {
  // Conciergerie Premium retirée (2026-12-30) : ces rôles n'ont plus que « Mon compte ».
  client: { nom: "Mon compte", accueil: "/account", liens: [], voirLeSite: "/", notifications: false },
  concierge: { nom: "Mon compte", accueil: "/account", liens: [], voirLeSite: "/", notifications: false },
  partner: { nom: "Mon compte", accueil: "/account", liens: [], voirLeSite: "/", notifications: false },
  admin: {
    nom: "Espace du Gérant",
    accueil: "/admin/dashboard",
    // Onze écrans, cinq entrées de menu : l'accueil, puis quatre rubriques.
    liens: [
      { href: "/admin/dashboard", libelle: "Aujourd'hui" },
      { href: "/admin/calendrier", libelle: "Calendrier", groupe: "Séjours" },
      { href: "/admin/menages", libelle: "Ménages et équipe", groupe: "Séjours" },
      { href: "/admin/messages", libelle: "Messages aux voyageurs", groupe: "Séjours" },
      { href: "/admin/fiches", libelle: "Logements et fiches", groupe: "Logements" },
      { href: "/admin/incidents", libelle: "Incidents", groupe: "Logements" },
      { href: "/admin/stocks", libelle: "Stocks", groupe: "Logements" },
      { href: "/admin/pilotage", libelle: "Pilotage", groupe: "Gestion" },
      { href: "/admin/facturation", libelle: "Facturation", groupe: "Gestion" },
      { href: "/admin/boite", libelle: "Boîte de réception", groupe: "Assistant" },
      { href: "/admin/ft", libelle: "Prospects et réglages", groupe: "Assistant" },
    ],
    // « ?from=app » : l'accueil renvoie sinon un utilisateur connecté vers son espace.
    voirLeSite: "/?from=app",
    notifications: false,
  },
};

function sousChemin(chemin: string, base: string): boolean {
  return chemin === base || chemin.startsWith(base.endsWith("/") ? base : `${base}/`);
}

/** Le lien correspond-il à la page affichée ? (menu : `aria-current="page"`) */
export function lienActif(lien: LienEspace, chemin: string): boolean {
  if (lien.sauf?.some((s) => sousChemin(chemin, s))) return false;
  if (sousChemin(chemin, lien.href)) return true;
  return lien.aussi?.some((a) => sousChemin(chemin, a)) ?? false;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Page à ouvrir depuis une notification, d'après la demande qu'elle concerne. */
export function lienNotification(role: RoleEspace, payload: unknown): string | null {
  const requestId =
    payload && typeof payload === "object" && "requestId" in payload ? (payload as { requestId: unknown }).requestId : null;
  if (typeof requestId !== "string" || !UUID.test(requestId)) return null;
  if (role === "client") return `/client/requests/${requestId}`;
  if (role === "concierge") return `/concierge/requests/${requestId}`;
  return null;
}

export type EntreeMenu = { type: "lien"; lien: LienEspace } | { type: "rubrique"; libelle: string; liens: LienEspace[] };

/** Regroupe les liens par rubrique, dans l'ordre où ils sont déclarés. */
export function entreesDuMenu(liens: LienEspace[]): EntreeMenu[] {
  const entrees: EntreeMenu[] = [];
  for (const lien of liens) {
    const derniere = entrees[entrees.length - 1];
    if (!lien.groupe) entrees.push({ type: "lien", lien });
    else if (derniere?.type === "rubrique" && derniere.libelle === lien.groupe) derniere.liens.push(lien);
    else entrees.push({ type: "rubrique", libelle: lien.groupe, liens: [lien] });
  }
  return entrees;
}
