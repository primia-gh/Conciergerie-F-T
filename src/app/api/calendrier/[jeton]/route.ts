import { createServiceClient } from "@/lib/supabase/service";
import { ecrireCalendrier } from "@/lib/adapters/pms/ical";
import { ajouterJours, aujourdhuiParis } from "@/lib/calendrier";
import { JETON } from "@/lib/menages";

export const dynamic = "force-dynamic";

/**
 * Calendrier publié d'un logement (/api/calendrier/<jeton>.ics), à donner à
 * Airbnb et à Booking : ils le relisent toutes les quelques heures et ferment
 * les dates des réservations directes et des dates fermées par le Gérant.
 *
 * Adresse publique, sans connexion : le seul contrôle est le jeton, long et
 * aléatoire, que le Gérant peut renouveler. La réponse ne contient que des
 * dates : ni voyageur, ni montant, ni note. Les séjours venus d'Airbnb et de
 * Booking n'y figurent pas (chaque plateforme connaît déjà les siens).
 */
export async function GET(_requete: Request, { params }: { params: Promise<{ jeton: string }> }) {
  const jeton = (await params).jeton.replace(/\.ics$/, "");
  if (!JETON.test(jeton)) return new Response("Introuvable", { status: 404 });

  const supabase = createServiceClient();
  const { data: logement } = await supabase.from("logement").select("id, nom").eq("jeton_calendrier", jeton).maybeSingle<{ id: string; nom: string }>();
  if (!logement) return new Response("Introuvable", { status: 404 });

  const { data: sejours } = await supabase
    .from("reservation")
    .select("id, type, date_arrivee, date_depart")
    .eq("logement_id", logement.id)
    .eq("canal", "direct")
    .neq("statut", "annulee")
    .not("date_arrivee", "is", null)
    // Inutile de republier le passé lointain.
    .gte("date_depart", ajouterJours(aujourdhuiParis(), -30))
    .order("date_arrivee")
    .returns<{ id: string; type: string; date_arrivee: string; date_depart: string }[]>();

  const maintenant = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const corps = ecrireCalendrier(
    (sejours ?? []).map((s) => ({ id: s.id, type: s.type, dateArrivee: s.date_arrivee, dateDepart: s.date_depart })),
    logement.nom,
    maintenant,
  );
  return new Response(corps, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'inline; filename="calendrier.ics"',
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}
