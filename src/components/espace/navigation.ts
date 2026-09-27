export type LienEspace = {
  href: string;
  libelle: string;
  /** Autres débuts d'adresse qui rendent ce lien actif (pages de détail). */
  aussi?: string[];
  /** Adresses qui ne le rendent jamais actif, même si elles commencent pareil. */
  sauf?: string[];
};

export type Espace = {
  /** Nom affiché dans la barre et le pied de page. */
  nom: string;
  accueil: string;
  liens: LienEspace[];
  /** Page publique ouverte par « Voir le site ». */
  voirLeSite: string;
};

/**
 * Menu de l'espace du Gérant, seul espace connecté du site (l'équipe, les
 * propriétaires et les voyageurs passent par des liens personnels). Seules les
 * pages qui existent y figurent ; « Mon compte » et « Se déconnecter » sont
 * dans le menu du compte.
 */
export const ESPACE_GERANT: Espace = {
  nom: "Espace du Gérant",
  accueil: "/admin/dashboard",
  liens: [
    { href: "/admin/dashboard", libelle: "Tableau de bord" },
    { href: "/admin/boite", libelle: "Boîte de réception" },
    { href: "/admin/fiches", libelle: "Logements et fiches" },
    { href: "/admin/ft", libelle: "Propriétaires", sauf: ["/admin/ft/regles"] },
    { href: "/admin/ft/regles", libelle: "Autonomie" },
  ],
  voirLeSite: "/",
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
