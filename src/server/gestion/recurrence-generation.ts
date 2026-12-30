import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { ajouterJours, aujourdhuiParis } from "@/lib/calendrier";
import { HORIZON_JOURS, echeancesACreer, estUnite } from "@/lib/recurrence";

type Tache = {
  id: string;
  logement_id: string;
  prestataire_id: string | null;
  nom: string;
  intervalle: number;
  unite: string;
  prochaine_date: string;
  montant: string | null;
  consignes: string | null;
};

/**
 * Crée les missions des tâches récurrentes dont l'échéance arrive dans les
 * trente jours, puis avance chaque tâche à sa date suivante. Appelée par la
 * tâche quotidienne et à l'enregistrement d'une tâche. Sans effet si rien
 * n'est dû.
 *
 * Les missions sont créées AVANT d'avancer la tâche : si le second pas échoue,
 * le prochain passage retombe sur les mêmes dates, et l'unicité (tâche, date)
 * empêche tout doublon.
 */
export async function genererMissionsRecurrentes(supabase: SupabaseClient, tacheId?: string): Promise<{ creees: number; erreurs: number }> {
  const aujourdhui = aujourdhuiParis();
  let requete = supabase
    .from("tache_recurrente")
    .select("id, logement_id, prestataire_id, nom, intervalle, unite, prochaine_date, montant, consignes")
    .eq("actif", true)
    .lte("prochaine_date", ajouterJours(aujourdhui, HORIZON_JOURS))
    .limit(500);
  if (tacheId) requete = requete.eq("id", tacheId);
  const { data: taches, error } = await requete.returns<Tache[]>();
  if (error) return { creees: 0, erreurs: 1 };

  let creees = 0;
  let erreurs = 0;
  for (const t of taches ?? []) {
    if (!estUnite(t.unite)) continue;
    const { dates, prochaineDate } = echeancesACreer({ prochaineDate: t.prochaine_date, intervalle: t.intervalle, unite: t.unite }, aujourdhui);
    if (dates.length > 0) {
      const { error: erreurCreation, count } = await supabase.from("menage").upsert(
        dates.map((date) => ({
          logement_id: t.logement_id,
          prestataire_id: t.prestataire_id,
          tache_recurrente_id: t.id,
          date,
          type: "intervention",
          statut: "planifie",
          montant: t.montant,
          // Le nom de la tâche sert de consigne : c'est ce que le prestataire lit sur sa page.
          note: (t.consignes ? `${t.nom} : ${t.consignes}` : t.nom).slice(0, 600),
        })),
        { onConflict: "tache_recurrente_id,date", ignoreDuplicates: true, count: "exact" },
      );
      if (erreurCreation) {
        erreurs += 1;
        continue; // la tâche n'avance pas : elle sera reprise au prochain passage
      }
      creees += count ?? 0;
    }
    if (prochaineDate !== t.prochaine_date) {
      const { error: erreurAvance } = await supabase.from("tache_recurrente").update({ prochaine_date: prochaineDate, updated_at: new Date().toISOString() }).eq("id", t.id);
      if (erreurAvance) erreurs += 1;
    }
  }
  return { creees, erreurs };
}
