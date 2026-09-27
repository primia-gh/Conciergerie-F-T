import { Fraunces, Karla } from "next/font/google";

// Polices de Conciergerie F&T, « Nuit en forêt », posées sur <html> par
// app/layout.tsx. Auto-hébergées au build par next/font : aucune requête vers
// Google chez le visiteur, `font-src 'self'` suffit.

/** Texte. */
export const karla = Karla({
  variable: "--font-karla",
  subsets: ["latin"],
});

/** Titres, avec l'italique des mots mis en valeur (maquette « Lin & forêt »). */
export const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
});
