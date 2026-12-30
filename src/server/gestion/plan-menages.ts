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
export async function mettreAJourMenages(supabase: SupabaseClient): Promise<{ crees: number; deplaces: number; annules: number; erreur?: boolean }> {
  try {
    return await accorder(supabase);
  } catch (e) {
    // La saisie du Gérant (ou la lecture des calendriers) est déjà enregistrée :
    // on ne lui montre pas une page d'erreur. Les ménages seront remis en accord
    // au prochain passage (ouverture du calendrier, tâche quotidienne).
    console.error("mettreAJourMenages", e instanceof Error ? e.message : e);
    return { crees: 0, deplaces: 0, annules: 0, erreur: true };
  }
}

const LOT = 100;

async function accorder(supabase: SupabaseClient): Promise<{ crees: number; deplaces: number; annules: number }> {
  const aujourdhui = aujourdhuiParis();
  const [{ data: reservations, error: e1 }, { data: logements, error: e2 }, { data: prestataires, error: e3 }] = await Promise.all([
    supabase
      .from("reservation")
      .select("id, logement_id, type, statut, date_arrivee, date_depart")
      .not("date_arrivee", "is", null)
      .gte("date_depart", aujourdhui)
      .limit(5000)
      .returns<{ id: string; logement_id: string; type: string; statut: string; date_arrivee: string; date_depart: string }[]>(),
    supabase
      .from("logement")
      .select("id, prestataire_menage_id, duree_menage_minutes")
      .returns<{ id: string; prestataire_menage_id: string | null; duree_menage_minutes: number | null }[]>(),
    supabase.from("prestataire").select("id, actif, mode_tarif, tarif").returns<{ id: string; actif: boolean; mode_tarif: string; tarif: string | null }[]>(),
  ]);
  if (e1 || e2 || e3) throw new Error((e1 ?? e2 ?? e3)?.message);
  if (!reservations || reservations.length === 0) return { crees: 0, deplaces: 0, annules: 0 };

  // Par lots : une longue liste d'identifiants ne tient pas dans une adresse.
  type Mission = { id: string; reservation_id: string | null; date: string; statut: string; annulation_auto: boolean };
  const missions: Mission[] = [];
  const ids = reservations.map((r) => r.id);
  for (let i = 0; i < ids.length; i += LOT) {
    const { data, error } = await supabase
      .from("menage")
      .select("id, reservation_id, date, statut, annulation_auto")
      .in("reservation_id", ids.slice(i, i + LOT))
      .returns<Mission[]>();
    // Sans la liste des missions, on créerait ou annulerait à l'aveugle : on s'arrête.
    if (error) throw new Error(error.message);
    missions.push(...(data ?? []));
  }

  const plan = planifierMenages(
    reservations.map((r) => ({ id: r.id, logementId: r.logement_id, type: r.type, statut: r.statut, dateArrivee: r.date_arrivee, dateDepart: r.date_depart })),
    missions.map((m) => ({ id: m.id, reservationId: m.reservation_id, date: m.date, statut: m.statut, annulationAuto: m.annulation_auto })),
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
    const { error } = await supabase.from("menage").update({ date: m.date, statut: "planifie", confirme_le: null, updated_at: maintenant }).eq("id", m.id);
    if (error) throw new Error(error.message);
  }
  for (const m of plan.aRetablir) {
    const { error } = await supabase
      .from("menage")
      .update({ date: m.date, statut: "planifie", confirme_le: null, annulation_auto: false, updated_at: maintenant })
      .eq("id", m.id);
    if (error) throw new Error(error.message);
  }
  for (let i = 0; i < plan.aAnnuler.length; i += LOT) {
    const { error } = await supabase
      .from("menage")
      .update({ statut: "annule", annulation_auto: true, updated_at: maintenant })
      .in("id", plan.aAnnuler.slice(i, i + LOT));
    if (error) throw new Error(error.message);
  }
  return { crees: plan.aCreer.length + plan.aRetablir.length, deplaces: plan.aDeplacer.length, annules: plan.aAnnuler.length };
}
