"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { LIGNES_MAX } from "@/lib/import-releve";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LigneAImporter = { sejourId: string; nomVoyageur?: string; nombrePersonnes?: number; montant?: number };
export type ResultatImport = { error: string | null; completes?: number; echecs?: number };

/**
 * Enregistre ce que le Gérant a validé dans l'aperçu d'un import de relevé :
 * pour chaque séjour, le nom du voyageur, le nombre de personnes et le montant
 * que le fichier apporte. Le fichier lui-même n'arrive jamais ici (il est lu
 * dans le navigateur) et n'est gardé nulle part.
 *
 * Chaque valeur est recontrôlée : ce qui vient du navigateur ne fait pas foi.
 * Seuls ces trois champs peuvent changer, et seulement sur une réservation.
 */
export async function appliquerImport(lignes: LigneAImporter[]): Promise<ResultatImport> {
  await assertRole("admin");
  if (!Array.isArray(lignes) || lignes.length === 0) return { error: "Rien à enregistrer." };
  if (lignes.length > LIGNES_MAX) return { error: "Trop de lignes d'un coup : découpez le fichier par période." };

  const propres: { id: string; champs: Record<string, string | number> }[] = [];
  const vus = new Set<string>();
  for (const l of lignes) {
    if (!l || typeof l.sejourId !== "string" || !UUID.test(l.sejourId) || vus.has(l.sejourId)) return { error: "Le contenu de l'import est invalide. Rechargez la page et recommencez." };
    vus.add(l.sejourId);
    const champs: Record<string, string | number> = {};
    if (l.nomVoyageur !== undefined) {
      const nom = String(l.nomVoyageur).replace(/\s+/g, " ").trim().slice(0, 120);
      if (nom) champs.nom_voyageur = nom;
    }
    if (l.nombrePersonnes !== undefined) {
      if (!(Number.isInteger(l.nombrePersonnes) && l.nombrePersonnes >= 1 && l.nombrePersonnes <= 50)) return { error: "Un nombre de personnes est hors limites (1 à 50)." };
      champs.nombre_personnes = l.nombrePersonnes;
    }
    if (l.montant !== undefined) {
      if (!(typeof l.montant === "number" && Number.isFinite(l.montant) && l.montant >= 0 && l.montant < 1_000_000)) return { error: "Un montant est hors limites." };
      champs.montant = l.montant.toFixed(2);
    }
    if (Object.keys(champs).length > 0) propres.push({ id: l.sejourId, champs });
  }
  if (propres.length === 0) return { error: "Rien à enregistrer." };

  const supabase = await createClient();
  const maintenant = new Date().toISOString();
  let completes = 0;
  let echecs = 0;
  // Par petits lots : chaque séjour reçoit ses propres valeurs.
  for (let i = 0; i < propres.length; i += 10) {
    const resultats = await Promise.all(
      propres.slice(i, i + 10).map(({ id, champs }) =>
        supabase
          .from("reservation")
          .update({ ...champs, updated_at: maintenant })
          .eq("id", id)
          .eq("type", "reservation")
          .select("id"),
      ),
    );
    for (const r of resultats) {
      if (r.error || !r.data || r.data.length === 0) echecs += 1;
      else completes += 1;
    }
  }

  await ecrireAuJournal({ activite: "ft", type: "import_releve", decision: `Import d'un relevé : ${completes} séjour(s) complété(s)${echecs > 0 ? `, ${echecs} en échec` : ""}`, auteur: "gerant" });
  for (const page of ["/admin/calendrier", "/admin/calendrier/import", "/admin/pilotage", "/admin/facturation", "/admin/dashboard"]) revalidatePath(page);
  return { error: null, completes, echecs };
}
