import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { mettreAJourMenages } from "@/server/gestion/plan-menages";
import { synchroniserCalendriers } from "@/server/gestion/synchronisation";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Relecture quotidienne des liens de calendrier Airbnb et Booking (Vercel
 * Cron, voir vercel.json). L'offre Hobby de Vercel n'autorise qu'un
 * déclenchement par jour : entre deux, le calendrier se relit tout seul quand
 * le Gérant l'ouvre (voir /admin/calendrier) ou clique « Synchroniser ».
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const supabase = createServiceClient();
    const bilan = await synchroniserCalendriers(supabase);
    const menages = await mettreAJourMenages(supabase);
    if (bilan.sources > 0 || menages.crees + menages.deplaces + menages.annules > 0) {
      await ecrireAuJournal({
        activite: "ft",
        type: "synchronisation_calendriers",
        decision: `${bilan.lues} calendrier(s) lu(s) sur ${bilan.sources}, ${bilan.reservations} séjour(s), ${bilan.annulees} annulé(s), ${bilan.enErreur} en erreur ; ménages : ${menages.crees} créé(s), ${menages.deplaces} déplacé(s), ${menages.annules} annulé(s)`,
        auteur: "tache_planifiee",
      });
    }
    return NextResponse.json({ ok: true, ...bilan, menages });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Erreur inconnue" }, { status: 500 });
  }
}
