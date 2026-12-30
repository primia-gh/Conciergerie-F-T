import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { aujourdhuiParis } from "@/lib/calendrier";
import { planifierMenages } from "@/lib/menages";

/**
 * Met les ménages en accord avec les réservations : un ménage par départ à
 * venir, déplacé si le départ change, annulé si le séjour l'est. Appelée après
 * chaque lecture des calendriers et après chaque saisie du Gérant. Sans effet
 * si rien n'a changé.
 */
export async function mettreAJourMenages(supabase: SupabaseClient): Promise<{ crees: number; deplaces: number; annules: number }> {
  const aujourdhui = aujourdhuiParis();
  const [{ data: reservations }, { data: logements }, { data: prestataires }] = await Promise.all([
    supabase
      .from("reservation")
      .select("id, logement_id, type, statut, date_arrivee, date_depart")
      .not("date_arrivee", "is", null)
      .gte("date_depart", aujourdhui)
      .returns<{ id: string; logement_id: string; type: string; statut: string; date_arrivee: string; date_depart: string }[]>(),
    supabase
      .from("logement")
      .select("id, prestataire_menage_id, duree_menage_minutes")
      .returns<{ id: string; prestataire_menage_id: string | null; duree_menage_minutes: number | null }[]>(),
    supabase.from("prestataire").select("id, actif, mode_tarif, tarif").returns<{ id: string; actif: boolean; mode_tarif: string; tarif: string | null }[]>(),
  ]);
  if (!reservations || reservations.length === 0) return { crees: 0, deplaces: 0, annules: 0 };

  const { data: missions } = await supabase
    .from("menage")
    .select("id, reservation_id, date, statut")
    .in(
      "reservation_id",
      reservations.map((r) => r.id),
    )
    .returns<{ id: string; reservation_id: string | null; date: string; statut: string }[]>();

  const plan = planifierMenages(
    reservations.map((r) => ({ id: r.id, logementId: r.logement_id, type: r.type, statut: r.statut, dateArrivee: r.date_arrivee, dateDepart: r.date_depart })),
    (missions ?? []).map((m) => ({ id: m.id, reservationId: m.reservation_id, date: m.date, statut: m.statut })),
    (logements ?? []).map((l) => ({ id: l.id, prestataireMenageId: l.prestataire_menage_id, dureeMenageMinutes: l.duree_menage_minutes })),
    (prestataires ?? []).map((p) => ({ id: p.id, actif: p.actif, modeTarif: p.mode_tarif, tarif: p.tarif === null ? null : Number(p.tarif) })),
    aujourdhui,
  );

  const maintenant = new Date().toISOString();
  if (plan.aCreer.length > 0) {
    // `ignoreDuplicates` : si deux lectures se croisent, la seconde ne crée pas de doublon.
    const { error } = await supabase.from("menage").upsert(
      plan.aCreer.map((m) => ({
        reservation_id: m.reservationId,
        logement_id: m.logementId,
        date: m.date,
        prestataire_id: m.prestataireId,
        montant: m.montant === null ? null : m.montant.toFixed(2),
        type: "menage",
        statut: "planifie",
      })),
      { onConflict: "reservation_id", ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);
  }
  for (const m of plan.aDeplacer) {
    // Une date qui change remet la mission à confirmer par le prestataire.
    await supabase.from("menage").update({ date: m.date, statut: "planifie", confirme_le: null, updated_at: maintenant }).eq("id", m.id);
  }
  if (plan.aAnnuler.length > 0) {
    await supabase.from("menage").update({ statut: "annule", updated_at: maintenant }).in("id", plan.aAnnuler);
  }
  return { crees: plan.aCreer.length, deplaces: plan.aDeplacer.length, annules: plan.aAnnuler.length };
}
