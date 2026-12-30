import { Instrument_Serif, Inter, Inter_Tight } from "next/font/google";

// Polices de Conciergerie F&T, « Encre & cuivre » (piste D, choix du Gérant du
// 2026-12-30). Voir fonts.ts pour le rangement des polices par parcours.

/** Texte. */
export const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

/** Titres. */
export const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["500", "600"] });

/** Mots mis en valeur dans les titres, en italique (classe `.cu-serif`). */
export const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

/** Classes à poser sur l'enveloppe d'une page au thème `.theme-ft`. */
export const policesFt = `${inter.variable} ${interTight.variable} ${instrument.variable}`;
