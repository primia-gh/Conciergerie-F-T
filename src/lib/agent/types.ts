import type Anthropic from "@anthropic-ai/sdk";

/** Miroir de l'enum Postgres `autonomy_level` (cahier des charges, § Niveaux d'autonomie). */
export type NiveauAutonomie = "propose" | "agit_apres_validation" | "agit_seul";

/**
 * Une mission = un cas d'usage de l'agent : les seuls outils qu'il peut
 * appeler, et ses textes de repli. Le prompt système, lui, est
 * construit par la mission au moment de l'appel (il dépend des fiches lues).
 * "Tout ce qui n'est pas dans cette liste d'outils est impossible pour
 * l'agent, par construction" — cahier des charges, § Outils.
 */
export type Mission = {
  nom: string;
  outils: Anthropic.Tool[];
  /** Réponse fixe, annoncée comme telle, quand ANTHROPIC_API_KEY est absente. */
  reponseSansCle: string;
  /** Réponse fixe quand le modèle réclame encore des outils après la limite de tours. */
  reponseSiTropDeTours: string;
};
