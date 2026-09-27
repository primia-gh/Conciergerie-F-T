import { createServiceClient } from "@/lib/supabase/service";
import type { NiveauAutonomie } from "./types";

/**
 * Une ligne du journal. N'y mettre que des identifiants et des faits, jamais un
 * nom, un téléphone, un e-mail ni une adresse IP : l'effacement RGPD d'une
 * personne ne doit jamais toucher au journal.
 */
export type JournalEntry = {
  /** Nature de l'action, ex. "reponse_factuelle", "creation_incident". */
  type: string;
  entiteType?: string;
  entiteId?: string;
  decision: string;
  regleAppliquee?: string;
  autonomieAuMoment?: NiveauAutonomie;
  /** Qui a agi : "agent", "gerant", ou un identifiant de prestataire/propriétaire. */
  auteur: string;
  justification?: string;
  resultat?: string;
  coutTraitement?: number;
};

/**
 * Écrit une ligne dans le journal `action` — jamais de update ni delete : un
 * déclencheur en base les refuse, même pour la service role.
 * Seule l'insertion est possible. Voir CLAUDE.md, "Toute action sensible passe
 * par la file de validation et écrit dans le journal."
 */
export async function ecrireAuJournal(entree: JournalEntry) {
  const supabase = createServiceClient();

  const { error } = await supabase.from("action").insert({
    type: entree.type,
    entite_type: entree.entiteType,
    entite_id: entree.entiteId,
    decision: entree.decision,
    regle_appliquee: entree.regleAppliquee,
    autonomie_au_moment: entree.autonomieAuMoment,
    auteur: entree.auteur,
    justification: entree.justification,
    resultat: entree.resultat,
    cout_traitement: entree.coutTraitement,
  });

  if (error) {
    throw new Error(`Échec d'écriture dans le journal : ${error.message}`);
  }
}
