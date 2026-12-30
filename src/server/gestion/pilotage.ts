"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { estCategorieStock, estSourceAvis } from "@/lib/pilotage";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;

const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);

/** Note sur 5, au demi-point (« 4 », « 4,5 ») ; `null` si vide ; `undefined` si illisible. */
function note(valeur: string): number | null | undefined {
  if (!valeur) return null;
  const n = Number.parseFloat(valeur.replace(",", "."));
  return Number.isFinite(n) && n >= 1 && n <= 5 ? Math.round(n * 2) / 2 : undefined;
}

function entier(valeur: string, max: number): number | undefined {
  const n = Number(valeur || "0");
  return Number.isInteger(n) && n >= 0 && n <= max ? n : undefined;
}

// ───────────────────────── Avis des voyageurs ─────────────────────────

/** Enregistre un avis de voyageur recopié depuis Airbnb, Booking ou reçu en direct. */
export async function ajouterAvis(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const logementId = texte(donnees, "logementId", 40);
  const source = donnees.get("source");
  const dateAvis = texte(donnees, "dateAvis", 10);
  const globale = note(texte(donnees, "note", 4));
  const proprete = note(texte(donnees, "noteProprete", 4));
  if (!UUID.test(logementId)) return { error: "Choisissez un logement." };
  if (!estSourceAvis(source)) return { error: "Choisissez d'où vient l'avis." };
  if (!JOUR.test(dateAvis) || Number.isNaN(Date.parse(dateAvis))) return { error: "Indiquez la date de l'avis." };
  if (globale === null || globale === undefined) return { error: "La note s'écrit sur 5, par exemple 4 ou 4,5. Pour un avis Booking sur 10, divisez par deux." };
  if (proprete === undefined) return { error: "La note de propreté s'écrit sur 5, par exemple 4 ou 4,5." };

  const supabase = await createClient();
  const { error } = await supabase.from("avis").insert({
    logement_id: logementId,
    source,
    note: globale.toFixed(1),
    note_proprete: proprete === null ? null : proprete.toFixed(1),
    // Texte du voyageur, recopié par le Gérant : enregistré tel quel, comme une donnée.
    commentaire: texte(donnees, "commentaire", 2000) || null,
    date_avis: dateAvis,
  });
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };
  revalidatePath("/admin/pilotage");
  return { error: null, success: "Avis enregistré." };
}

export async function supprimerAvis(avisId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(avisId)) return;
  const supabase = await createClient();
  await supabase.from("avis").delete().eq("id", avisId);
  revalidatePath("/admin/pilotage");
}

/** Avis du Gérant sur la qualité d'un ménage terminé, de 1 à 5 (0 = retirer la note). */
export async function noterMenage(missionId: string, valeur: number): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(missionId) || !Number.isInteger(valeur) || valeur < 0 || valeur > 5) return;
  const supabase = await createClient();
  await supabase
    .from("menage")
    .update({ note_qualite: valeur === 0 ? null : valeur, updated_at: new Date().toISOString() })
    .eq("id", missionId)
    .eq("statut", "termine");
  revalidatePath("/admin/menages");
  revalidatePath("/admin/pilotage");
}

// ───────────────────────── Stocks ─────────────────────────

/** Ajoute un article au stock d'un logement, ou à la réserve commune. */
export async function ajouterArticle(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const nom = texte(donnees, "nom", 80);
  const categorie = donnees.get("categorie");
  const logementId = texte(donnees, "logementId", 40);
  const quantite = entier(texte(donnees, "quantite", 6), 100_000);
  const seuil = entier(texte(donnees, "seuilAlerte", 6), 100_000);
  if (!nom) return { error: "Indiquez le nom de l'article." };
  if (!estCategorieStock(categorie)) return { error: "Choisissez une catégorie." };
  if (logementId && !UUID.test(logementId)) return { error: "Logement introuvable." };
  if (quantite === undefined || seuil === undefined) return { error: "La quantité et le seuil sont des nombres entiers." };

  const supabase = await createClient();
  const { error } = await supabase.from("stock_article").insert({ nom, categorie, logement_id: logementId || null, quantite, seuil_alerte: seuil });
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };
  revalidatePath("/admin/stocks");
  return { error: null, success: "Article ajouté." };
}

/** Ajoute ou retire des unités (jamais en dessous de zéro). Chaque mouvement est journalisé. */
export async function ajusterStock(articleId: string, variation: number): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(articleId) || !Number.isInteger(variation) || variation === 0 || Math.abs(variation) > 10_000) return;

  const supabase = await createClient();
  const { data: article } = await supabase.from("stock_article").select("nom, quantite").eq("id", articleId).maybeSingle<{ nom: string; quantite: number }>();
  if (!article) return;
  const quantite = Math.max(0, article.quantite + variation);
  if (quantite === article.quantite) return;

  await supabase.from("stock_article").update({ quantite, updated_at: new Date().toISOString() }).eq("id", articleId);
  await ecrireAuJournal({ activite: "ft", type: "mouvement_stock", entiteType: "stock_article", entiteId: articleId, decision: `« ${article.nom} » : ${article.quantite} → ${quantite}`, auteur: "gerant" });
  revalidatePath("/admin/stocks");
}

/** Change le seuil d'alerte d'un article. */
export async function changerSeuil(articleId: string, donnees: FormData): Promise<void> {
  await assertRole("admin");
  const seuil = entier(texte(donnees, "seuilAlerte", 6), 100_000);
  if (!UUID.test(articleId) || seuil === undefined) return;
  const supabase = await createClient();
  await supabase.from("stock_article").update({ seuil_alerte: seuil, updated_at: new Date().toISOString() }).eq("id", articleId);
  revalidatePath("/admin/stocks");
}

export async function supprimerArticle(articleId: string): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(articleId)) return;
  const supabase = await createClient();
  await supabase.from("stock_article").delete().eq("id", articleId);
  revalidatePath("/admin/stocks");
}
