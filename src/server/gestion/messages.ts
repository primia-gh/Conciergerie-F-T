"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { erreurModele, estDeclencheur } from "@/lib/messages";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = "/admin/messages";

function rafraichir() {
  revalidatePath(PAGE);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/calendrier");
}

/**
 * Crée un modèle de message (identifiant vide) ou enregistre ses changements.
 * Un modèle qui contient un code d'accès ou un mot de passe est refusé : les
 * codes ne passent jamais par ces messages (`erreurModele`).
 */
export async function enregistrerModele(modeleId: string, _avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (modeleId !== "" && !UUID.test(modeleId)) return { error: "Modèle introuvable." };

  const nom = String(donnees.get("nom") ?? "").trim();
  // Les retours à la ligne du texte sont gardés tels quels : c'est la mise en page du message.
  const contenu = String(donnees.get("contenu") ?? "").replace(/\r\n/g, "\n").trimEnd();
  const declencheur = String(donnees.get("declencheur") ?? "aucun");
  const decalage = Number(String(donnees.get("decalageJours") ?? "0"));
  const heure = Number(String(donnees.get("heure") ?? "9"));

  const erreur = erreurModele(nom, contenu);
  if (erreur) return { error: erreur };
  if (!estDeclencheur(declencheur)) return { error: "Choisissez le moment d'envoi." };
  if (!(Number.isInteger(decalage) && decalage >= -60 && decalage <= 60)) return { error: "Le décalage est un nombre de jours entre -60 et 60." };
  if (!(Number.isInteger(heure) && heure >= 0 && heure <= 23)) return { error: "L'heure est un nombre entre 0 et 23." };

  const supabase = await createClient();
  const ligne = { nom, contenu, declencheur, decalage_jours: decalage, heure, actif: donnees.get("actif") === "on", updated_at: new Date().toISOString() };
  if (modeleId === "") {
    const { count } = await supabase.from("modele_message").select("id", { count: "exact", head: true });
    if ((count ?? 0) >= 40) return { error: "Quarante modèles au plus : supprimez-en un avant d'en ajouter." };
    const { data, error } = await supabase.from("modele_message").insert({ ...ligne, ordre: (count ?? 0) + 1 }).select("id").single<{ id: string }>();
    if (error || !data) return { error: "L'enregistrement a échoué. Réessayez." };
    await ecrireAuJournal({ activite: "ft", type: "modele_message", entiteType: "modele_message", entiteId: data.id, decision: `Modèle « ${nom} » créé`, auteur: "gerant" });
    rafraichir();
    return { error: null, success: "Modèle ajouté." };
  }
  const { error } = await supabase.from("modele_message").update(ligne).eq("id", modeleId);
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };
  await ecrireAuJournal({ activite: "ft", type: "modele_message", entiteType: "modele_message", entiteId: modeleId, decision: `Modèle « ${nom} » modifié`, auteur: "gerant" });
  rafraichir();
  return { error: null, success: "Enregistré." };
}

/** Supprime un modèle (et la mémoire de ses envois). */
export async function supprimerModele(modeleId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(modeleId)) return;
  const supabase = await createClient();
  const { data: modele } = await supabase.from("modele_message").select("nom").eq("id", modeleId).maybeSingle<{ nom: string }>();
  if (!modele) return;
  const { error } = await supabase.from("modele_message").delete().eq("id", modeleId);
  if (error) return;
  await ecrireAuJournal({ activite: "ft", type: "modele_message", entiteType: "modele_message", entiteId: modeleId, decision: `Modèle « ${modele.nom} » supprimé`, auteur: "gerant" });
  rafraichir();
}

/**
 * Marque un message comme envoyé pour un séjour (ou retire la marque). Le site
 * n'envoie rien lui-même : c'est le Gérant qui a copié le message dans Airbnb
 * ou Booking, et qui le note ici pour qu'il ne lui soit plus proposé.
 */
export async function marquerMessage(reservationId: string, modeleId: string, envoye: boolean): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(reservationId) || !UUID.test(modeleId)) return;
  const supabase = await createClient();
  if (envoye) {
    const { error } = await supabase.from("message_envoye").upsert({ reservation_id: reservationId, modele_id: modeleId }, { onConflict: "reservation_id,modele_id", ignoreDuplicates: true });
    if (error) return;
    await ecrireAuJournal({ activite: "ft", type: "message_voyageur", entiteType: "reservation", entiteId: reservationId, decision: "Message noté comme envoyé par le Gérant", auteur: "gerant" });
  } else {
    await supabase.from("message_envoye").delete().eq("reservation_id", reservationId).eq("modele_id", modeleId);
  }
  rafraichir();
}
