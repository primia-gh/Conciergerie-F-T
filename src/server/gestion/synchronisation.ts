import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { lireCalendrier, plateformeDuLien } from "@/lib/adapters/pms/ical";
import type { ReservationSource } from "@/lib/adapters/pms/types";
import { aujourdhuiParis } from "@/lib/calendrier";

const DELAI_MS = 15_000;
const TAILLE_MAX = 2_000_000;

type Source = { id: string; logement_id: string; plateforme: string; url: string; derniere_erreur: string | null };

/**
 * Début du message noté quand une plateforme renvoie un calendrier vide alors
 * que des séjours étaient connus. Sert aussi de mémoire : à la lecture
 * suivante, un second calendrier vide est tenu pour vrai.
 */
export const CALENDRIER_VIDE = "Calendrier vide reçu";

/** Erreur qui n'empêche pas de noter la lecture, mais doit être montrée au Gérant. */
class Avertissement extends Error {}

export type BilanSynchronisation = { sources: number; lues: number; enErreur: number; reservations: number; annulees: number };

/**
 * Télécharge un lien de calendrier. L'adresse est revérifiée ici (https,
 * Airbnb ou Booking seulement) et les redirections sont refusées : le serveur
 * ne doit jamais pouvoir être dirigé vers une autre machine.
 */
async function telecharger(url: string): Promise<string> {
  if (!plateformeDuLien(url)) throw new Error("Lien refusé : seuls les liens https d'Airbnb et de Booking sont acceptés.");
  let reponse: Response;
  try {
    reponse = await fetch(url, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(DELAI_MS),
      headers: { accept: "text/calendar, text/plain;q=0.8" },
    });
  } catch {
    // Panne de réseau, délai dépassé ou redirection refusée : le détail technique n'aide pas le Gérant.
    throw new Error("La plateforme n'a pas répondu. Vérifiez le lien, ou réessayez plus tard.");
  }
  if (!reponse.ok) throw new Error(`La plateforme a répondu ${reponse.status}.`);
  if (Number(reponse.headers.get("content-length") ?? 0) > TAILLE_MAX) throw new Error("Calendrier trop volumineux.");
  const texte = await reponse.text();
  if (texte.length > TAILLE_MAX) throw new Error("Calendrier trop volumineux.");
  if (!texte.includes("BEGIN:VCALENDAR")) throw new Error("La réponse n'est pas un calendrier : le lien a peut-être été renouvelé.");
  return texte;
}

/**
 * Enregistre ce que dit une source : crée ou met à jour chaque réservation
 * (reconnue par son identifiant de plateforme), puis annule celles, pas encore
 * commencées, qui ont disparu du calendrier. Rien n'est jamais supprimé.
 *
 * Trois précautions :
 * - un séjour commencé n'est jamais annulé par une lecture : s'il disparaît du
 *   calendrier pendant qu'il a lieu, son ménage de départ reste prévu ;
 * - un calendrier vide alors que des séjours étaient connus n'est cru qu'à la
 *   deuxième lecture de suite (une plateforme peut répondre vide par erreur) ;
 * - les dates que la plateforme a elle-même importées du calendrier publié par
 *   le site (réservations directes, dates fermées) ne sont pas recomptées.
 */
async function enregistrer(supabase: SupabaseClient, source: Source, toutes: ReservationSource[], maintenant: string) {
  const aujourdhui = aujourdhuiParis();

  const { data: directes, error: erreurDirectes } = await supabase
    .from("reservation")
    .select("date_arrivee, date_depart")
    .eq("logement_id", source.logement_id)
    .eq("canal", "direct")
    .neq("statut", "annulee")
    .gte("date_depart", aujourdhui)
    .returns<{ date_arrivee: string; date_depart: string }[]>();
  if (erreurDirectes) throw new Error(erreurDirectes.message);
  const echos = new Set((directes ?? []).map((d) => `${d.date_arrivee}|${d.date_depart}`));
  const lues = toutes.filter((r) => !echos.has(`${r.dateArrivee}|${r.dateDepart}`));

  const { data: connues, error: erreurLecture } = await supabase
    .from("reservation")
    .select("id, identifiant_externe")
    .eq("source_id", source.id)
    .neq("statut", "annulee")
    .gt("date_arrivee", aujourdhui)
    .returns<{ id: string; identifiant_externe: string | null }[]>();
  if (erreurLecture) throw new Error(erreurLecture.message);

  if (toutes.length === 0 && (connues ?? []).length > 0 && !source.derniere_erreur?.startsWith(CALENDRIER_VIDE)) {
    throw new Avertissement(
      `${CALENDRIER_VIDE} alors que ${connues?.length} séjour(s) à venir étaient connus : rien n'a été annulé. Si le calendrier est encore vide à la prochaine lecture, ils le seront.`,
    );
  }

  if (lues.length > 0) {
    const { error } = await supabase.from("reservation").upsert(
      lues.map((r) => ({
        logement_id: source.logement_id,
        canal: source.plateforme,
        identifiant_externe: r.identifiantExterne,
        source_id: source.id,
        type: r.type,
        date_arrivee: r.dateArrivee,
        date_depart: r.dateDepart,
        statut: "confirmee",
        derniere_synchronisation: maintenant,
        updated_at: maintenant,
      })),
      { onConflict: "logement_id,canal,identifiant_externe" },
    );
    if (error) throw new Error(error.message);
  }

  const presentes = new Set(lues.map((r) => r.identifiantExterne));
  const disparues = (connues ?? []).filter((r) => !r.identifiant_externe || !presentes.has(r.identifiant_externe)).map((r) => r.id);
  if (disparues.length > 0) {
    const { error } = await supabase.from("reservation").update({ statut: "annulee", updated_at: maintenant }).in("id", disparues);
    if (error) throw new Error(error.message);
  }
  return { annulees: disparues.length, retenues: lues.length };
}

/**
 * Relit tous les liens de calendrier actifs (ou ceux d'un seul logement).
 * Une source en panne n'arrête pas les autres : son erreur est notée sur sa
 * ligne et affichée au Gérant.
 */
export async function synchroniserCalendriers(supabase: SupabaseClient, logementId?: string): Promise<BilanSynchronisation> {
  let requete = supabase.from("calendrier_source").select("id, logement_id, plateforme, url, derniere_erreur").eq("actif", true);
  if (logementId) requete = requete.eq("logement_id", logementId);
  const { data: sources, error } = await requete.returns<Source[]>();
  if (error) throw new Error(error.message);

  const bilan: BilanSynchronisation = { sources: sources?.length ?? 0, lues: 0, enErreur: 0, reservations: 0, annulees: 0 };

  await Promise.all(
    (sources ?? []).map(async (source) => {
      const maintenant = new Date().toISOString();
      try {
        const plateforme = plateformeDuLien(source.url);
        if (!plateforme) throw new Error("Lien refusé : seuls les liens https d'Airbnb et de Booking sont acceptés.");
        const lues = lireCalendrier(await telecharger(source.url), plateforme);
        const resultat = await enregistrer(supabase, source, lues, maintenant);
        bilan.annulees += resultat.annulees;
        bilan.reservations += resultat.retenues;
        bilan.lues += 1;
        await supabase
          .from("calendrier_source")
          .update({ derniere_synchronisation: maintenant, derniere_erreur: null, updated_at: maintenant })
          .eq("id", source.id);
      } catch (e) {
        bilan.enErreur += 1;
        const message = e instanceof Error ? e.message : "Erreur inconnue.";
        await supabase
          .from("calendrier_source")
          .update({ derniere_erreur: message.slice(0, 300), updated_at: maintenant })
          .eq("id", source.id);
      }
    }),
  );
  return bilan;
}
