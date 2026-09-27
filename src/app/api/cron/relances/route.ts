import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/service";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { lireNiveauAutonomie } from "@/lib/agent/regles";

export const dynamic = "force-dynamic";

const DELAI_RELANCE_MS = 48 * 60 * 60 * 1000;

/**
 * Relance automatique des prospects propriétaires (lot L1) : une seule fois,
 * 48h après le dernier message sortant sans réponse, uniquement s'ils ont
 * laissé un e-mail. Déclenché par Vercel Cron (voir vercel.json), UNE FOIS PAR
 * JOUR à 8 h UTC : l'offre Hobby de Vercel refuse tout déploiement contenant
 * une tâche plus fréquente (constaté le 2026-09-19 avec un déclenchement
 * horaire). Conséquence : la relance part entre 48 h et 72 h après le dernier
 * message sans réponse, ce qui reste sans effet pour une relance de courtoisie.
 * Sur l'offre Pro, un déclenchement horaire redeviendrait possible.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

  const niveauRelance = await lireNiveauAutonomie(supabase, {
    domaine: "communication",
    tache: "relance_prospect_48h",
  });
  // Rien ne part sans règle explicite : une règle absente vaut « Propose ».
  if (niveauRelance !== "agit_seul") {
    return NextResponse.json({
      ok: true,
      relancesEnvoyees: 0,
      note: "Relance désactivée : la tâche n'est pas réglée sur « Agit seul ».",
    });
  }

  const { data: prospects, error } = await supabase
    .from("bien_prospect")
    .select("id, proprietaire_id, proprietaire:proprietaire_id(id, nom, email, statut)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let relancesEnvoyees = 0;

  for (const prospect of prospects ?? []) {
    const proprietaire = Array.isArray(prospect.proprietaire)
      ? prospect.proprietaire[0]
      : prospect.proprietaire;
    if (!proprietaire || proprietaire.statut !== "prospect" || !proprietaire.email) continue;

    const { data: dernierMessage } = await supabase
      .from("message_agent")
      .select("sens, created_at")
      .eq("bien_prospect_id", prospect.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!dernierMessage || dernierMessage.sens !== "sortant") continue;
    const age = Date.now() - new Date(dernierMessage.created_at as string).getTime();
    if (age < DELAI_RELANCE_MS) continue;

    const { data: relanceExistante } = await supabase
      .from("action")
      .select("id")
      .eq("type", "relance_prospect")
      .eq("entite_id", prospect.id)
      .maybeSingle();
    if (relanceExistante) continue;

    const texte =
      "Vous vous étiez renseigné sur la gestion de votre bien avec Conciergerie F&T — souhaitez-vous qu'on reprenne l'échange où on l'avait laissé ?";

    await supabase.from("message_agent").insert({
      bien_prospect_id: prospect.id,
      canal: "email",
      sens: "sortant",
      contenu: texte,
      auteur: "agent",
      statut: "envoye",
    });

    if (resend) {
      await resend.emails.send({
        from: process.env.EMAIL_FROM_ADDRESS ?? "onboarding@resend.dev",
        to: proprietaire.email,
        subject: "Conciergerie F&T — toujours partant(e) ?",
        text: texte,
      });
    }

    await ecrireAuJournal({
      type: "relance_prospect",
      entiteType: "bien_prospect",
      entiteId: prospect.id,
      decision: "Relance à 48h sans réponse, envoyée une seule fois",
      regleAppliquee: "relance_prospect_48h",
      autonomieAuMoment: "agit_seul",
      auteur: "agent",
      resultat: resend ? "envoye" : "email_non_configure",
    });
    relancesEnvoyees++;
  }

  return NextResponse.json({ ok: true, relancesEnvoyees });
}
