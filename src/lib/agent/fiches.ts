import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

export type FicheLue = {
  id: string;
  /** null = fiche globale (offre F&T…) ; sinon fiche d'un logement. */
  logementId: string | null;
  section: string;
  version: number;
  contenu: string;
};

const uuidSchema = z.string().uuid();

/**
 * Lit les fiches de connaissance que l'assistant a le droit d'utiliser, dans
 * leur dernière version. C'est le CODE qui décide quoi lire, jamais le modèle :
 *
 * - sans logement, seules les fiches globales sont lues ;
 * - avec un logement, on lit ses fiches + les fiches globales, jamais celles
 *   d'un autre logement ;
 * - la table `secret_logement` (codes d'accès) n'est jamais lue ici.
 */
export async function lireFichesPourAssistant(
  supabase: SupabaseClient,
  params: { logementId?: string | null },
): Promise<FicheLue[]> {
  const logementId = params.logementId ?? null;

  // Validé avant d'être placé dans un filtre : jamais de texte libre dans .or().
  if (logementId !== null && !uuidSchema.safeParse(logementId).success) {
    throw new Error("Identifiant de logement invalide.");
  }

  let requete = supabase.from("fiche_connaissance").select("id, logement_id, section, version, contenu");

  requete =
    logementId === null
      ? requete.is("logement_id", null)
      : requete.or(`logement_id.is.null,logement_id.eq.${logementId}`);

  const { data, error } = await requete
    .order("version", { ascending: false })
    .returns<
      {
        id: string;
        logement_id: string | null;
        section: string;
        version: number;
        contenu: string;
      }[]
    >();

  if (error) throw new Error(`Lecture des fiches impossible : ${error.message}`);

  // Triées par version décroissante : la première rencontrée pour une même
  // (portée, section) est la dernière version.
  const vues = new Set<string>();
  const fiches: FicheLue[] = [];
  for (const ligne of data ?? []) {
    // Second contrôle, indépendant du filtre envoyé à la base : si celui-ci était
    // un jour mal écrit ou contourné, une fiche d'un autre logement n'atteindrait
    // quand même jamais le modèle.
    const portee = ligne.logement_id === null || ligne.logement_id === logementId;
    if (!portee) continue;

    const cle = `${ligne.logement_id ?? "global"}::${ligne.section}`;
    if (vues.has(cle)) continue;
    vues.add(cle);
    fiches.push({
      id: ligne.id,
      logementId: ligne.logement_id,
      section: ligne.section,
      version: ligne.version,
      contenu: ligne.contenu,
    });
  }

  return fiches.sort(
    (a, b) =>
      (a.logementId ?? "").localeCompare(b.logementId ?? "") || a.section.localeCompare(b.section),
  );
}
