/**
 * Photos d'ambiance de Conciergerie F&T : photos libres de droits (licence
 * Unsplash — usage commercial gratuit, crédit non obligatoire, mais conservé
 * ici), téléchargées le 2026-12-30 via picsum.photos, servies depuis
 * `public/ft/` (aucun domaine extérieur à autoriser). Elles illustrent une
 * ambiance, jamais un logement réellement géré par F&T : à remplacer par de
 * vraies photos dès que le Gérant en fournit.
 */
export type PhotoFt = {
  src: string;
  width: number;
  height: number;
  alt: string;
  credit: string;
};

export const PHOTOS_FT = {
  salleAManger: {
    src: "/ft/salle-a-manger.jpg",
    width: 1600,
    height: 1068,
    alt: "Salle à manger lumineuse : table en bois et chaises blanches devant de grandes fenêtres",
    credit: "Breather — unsplash.com/photos/DEdM9Vs6s8w",
  },
  porteVerte: {
    src: "/ft/porte-verte.jpg",
    width: 1600,
    height: 1143,
    alt: "Façade ocre d'une maison, porte vert sombre et fenêtre à petits carreaux fleurie",
    credit: "Padurariu Alexandru — unsplash.com/photos/2UE1givDiPM",
  },
  salon: {
    src: "/ft/salon-cadres.jpg",
    width: 1200,
    height: 1800,
    alt: "Coin salon : banquette en cuir vert sous trois cadres accrochés à un mur clair",
    credit: "The Anchor — unsplash.com/photos/6hgsktgpfIE",
  },
} satisfies Record<string, PhotoFt>;
