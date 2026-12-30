import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ajouterJours, aujourdhuiParis } from "@/lib/calendrier";
import { EnTetePage, LienRetour, PAGE } from "@/components/espace/en-tete";
import { ImportReleve } from "./import-releve";

export const metadata: Metadata = { title: "Importer un relevé" };

export default async function ImportRelevePage() {
  const supabase = await createClient();
  const aujourdhui = aujourdhuiParis();
  const [{ data: logements }, { data: reservations }] = await Promise.all([
    supabase.from("logement").select("id, nom").order("nom").returns<{ id: string; nom: string }[]>(),
    // Séjours des deux dernières années et des dix-huit mois à venir : ceux qu'un relevé peut compléter.
    supabase
      .from("reservation")
      .select("id, logement_id, date_arrivee, date_depart, nom_voyageur, nombre_personnes, montant")
      .eq("type", "reservation")
      .neq("statut", "annulee")
      .not("date_arrivee", "is", null)
      .not("date_depart", "is", null)
      .gte("date_depart", ajouterJours(aujourdhui, -730))
      .lte("date_arrivee", ajouterJours(aujourdhui, 550))
      .limit(5000)
      .returns<{ id: string; logement_id: string; date_arrivee: string; date_depart: string; nom_voyageur: string | null; nombre_personnes: number | null; montant: string | null }[]>(),
  ]);

  return (
    <div className={PAGE.large}>
      <LienRetour href="/admin/calendrier">Calendrier</LienRetour>
      <EnTetePage className="mt-6" surtitre="Réservations" titre="Importer un relevé">
        Les liens de calendrier ne donnent que des dates. Le fichier des réservations que vous téléchargez depuis Airbnb ou Booking, lui, contient le nom du voyageur et le
        montant : déposez-le ici pour compléter vos séjours. Rien n&apos;est enregistré avant votre validation, et le fichier n&apos;est pas conservé.
      </EnTetePage>
      <ImportReleve
        logements={logements ?? []}
        sejours={(reservations ?? []).map((r) => ({
          id: r.id,
          logementId: r.logement_id,
          dateArrivee: r.date_arrivee,
          dateDepart: r.date_depart,
          nomVoyageur: r.nom_voyageur,
          nombrePersonnes: r.nombre_personnes,
          montant: r.montant === null ? null : Number(r.montant),
        }))}
      />
    </div>
  );
}
