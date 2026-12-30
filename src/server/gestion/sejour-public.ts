"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { aujourdhuiParis } from "@/lib/calendrier";
import { JETON } from "@/lib/menages";
import { HEURE, etatPageSejour } from "@/lib/sejour";
import { checkRateLimit } from "@/server/security/rate-limit";

export type EtatArrivee = { error: string | null; success?: string };

/**
 * Action de la page de séjour (/sejour/<jeton>), SANS connexion : le seul
 * contrôle est la clé du lien envoyé au voyageur. Elle ne fait qu'une chose :
 * enregistrer, sur SON séjour, l'heure d'arrivée prévue, le nombre de
 * personnes et un mot pour la conciergerie. Elle ne lit ni ne modifie rien
 * d'autre, et s'arrête dès que le séjour est annulé ou terminé.
 *
 * Ce que le voyageur écrit est une donnée affichée au Gérant, jamais une
 * instruction : rien ici ne déclenche d'action.
 */
export async function annoncerArrivee(jeton: string, _avant: EtatArrivee, donnees: FormData): Promise<EtatArrivee> {
  if (!JETON.test(jeton)) return { error: "Ce lien n'est plus valide." };
  // Frein simple contre un envoi en boucle sur un même lien (compteur par serveur).
  if (!checkRateLimit(`sejour:${jeton}`, 10, 60 * 60 * 1000)) return { error: "Trop d'envois. Réessayez dans une heure." };

  const heure = String(donnees.get("arrivee") ?? "").trim();
  const personnes = Number(String(donnees.get("personnes") ?? "").trim());
  const message = String(donnees.get("message") ?? "").trim().slice(0, 600);
  if (!HEURE.test(heure)) return { error: "Indiquez votre heure d'arrivée, par exemple 16:30." };
  if (!(Number.isInteger(personnes) && personnes >= 1 && personnes <= 50)) return { error: "Indiquez le nombre de personnes." };

  const supabase = createServiceClient();
  const { data: sejour } = await supabase
    .from("reservation")
    .select("id, date_arrivee, date_depart, logement:logement_id(capacite)")
    .eq("jeton_sejour", jeton)
    .eq("type", "reservation")
    .neq("statut", "annulee")
    .maybeSingle<{ id: string; date_arrivee: string; date_depart: string; logement: { capacite: number | null } | { capacite: number | null }[] | null }>();
  if (!sejour) return { error: "Ce lien n'est plus valide." };
  if (etatPageSejour(aujourdhuiParis(), sejour.date_arrivee, sejour.date_depart).etat === "fermee") return { error: "Ce séjour est terminé." };

  const logement = Array.isArray(sejour.logement) ? sejour.logement[0] : sejour.logement;
  if (logement?.capacite && personnes > logement.capacite) {
    return { error: `Ce logement accueille ${logement.capacite} personnes au plus. Contactez la conciergerie si votre groupe est plus nombreux.` };
  }

  const maintenant = new Date().toISOString();
  const { error } = await supabase
    .from("reservation")
    .update({ arrivee_prevue: heure, personnes_annoncees: personnes, message_voyageur: message || null, precheckin_le: maintenant, updated_at: maintenant })
    .eq("id", sejour.id);
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };

  await ecrireAuJournal({ activite: "ft", type: "arrivee_annoncee", entiteType: "reservation", entiteId: sejour.id, decision: `Arrivée annoncée à ${heure}, ${personnes} personne(s)`, auteur: "voyageur" });
  revalidatePath(`/sejour/${jeton}`);
  revalidatePath("/admin/calendrier");
  return { error: null, success: "C'est noté, merci. Vous pouvez modifier ces informations jusqu'à votre arrivée." };
}
