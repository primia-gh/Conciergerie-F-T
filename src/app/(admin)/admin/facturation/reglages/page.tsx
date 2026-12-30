import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { EnTetePage, LienRetour, PAGE } from "@/components/espace/en-tete";
import { lireEmetteur } from "@/server/gestion/facturation-donnees";
import { ChampTaux, FormulaireReglages } from "../actions-facturation";

export const metadata: Metadata = { title: "Réglages de facturation" };

export default async function ReglagesFacturationPage() {
  const supabase = await createClient();
  const [emetteur, { data: proprietaires }, { data: logements }] = await Promise.all([
    lireEmetteur(supabase),
    supabase.from("proprietaire").select("id, nom, taux_commission").order("nom").returns<{ id: string; nom: string; taux_commission: string | null }[]>(),
    supabase.from("logement").select("proprietaire_id").returns<{ proprietaire_id: string }[]>(),
  ]);
  const avecLogement = new Set((logements ?? []).map((l) => l.proprietaire_id));
  const concernes = (proprietaires ?? []).filter((p) => avecLogement.has(p.id));

  return (
    <div className={PAGE.moyenne}>
      <LienRetour href="/admin/facturation">Facturation</LienRetour>
      <EnTetePage surtitre="Facturation" titre="Réglages et taux">
        Ces informations figurent sur vos documents. Le régime de TVA et les conditions de paiement sont à reprendre de votre
        comptable : le site ne les devine pas.
      </EnTetePage>

      <section aria-labelledby="titre-taux" className="mt-10 rounded-xl border border-border bg-surface p-6">
        <h2 id="titre-taux" className="font-display text-xl font-semibold tracking-tight">
          Taux de commission par propriétaire
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          En pourcentage des revenus des séjours. Mettez 0 pour vos propres logements. Le taux s&apos;enregistre quand vous
          quittez le champ.
        </p>
        {concernes.length === 0 ? (
          <p className="mt-5 text-sm text-fg-muted">Aucun propriétaire avec un logement pour l&apos;instant.</p>
        ) : (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {concernes.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                <span className="text-sm font-medium text-fg">{p.nom}</span>
                <ChampTaux proprietaireId={p.id} nom={p.nom} taux={p.taux_commission === null ? null : Number(p.taux_commission)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titre-emetteur" className="mt-8 rounded-xl border border-border bg-surface p-6">
        <h2 id="titre-emetteur" className="mb-6 font-display text-xl font-semibold tracking-tight">
          Vos mentions et vos options
        </h2>
        <FormulaireReglages emetteur={emetteur} />
      </section>
    </div>
  );
}
