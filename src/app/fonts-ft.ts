import { Fraunces, Instrument_Serif, Inter, Inter_Tight, Karla } from "next/font/google";

// Polices de Conciergerie F&T, « Nuit en forêt » (voir fonts.ts).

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

// « Encre & cuivre » (piste D, choix du Gérant du 2026-12-30) : accueil unique.

/** Texte. */
export const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

/** Titres. */
export const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["500", "600"] });

/** Mots mis en valeur dans les titres, en italique. */
export const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});
