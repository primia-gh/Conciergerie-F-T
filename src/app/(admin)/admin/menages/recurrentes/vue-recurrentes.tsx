import { Repeat } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EnTetePage, LienRetour, PAGE, TitreSection } from "@/components/espace/en-tete";
import { dateLongue } from "@/lib/dates";
import { HORIZON_JOURS, estUnite, frequenceLisible } from "@/lib/recurrence";
import { FormulaireTache, type Choix, type TacheEcran } from "./actions-recurrentes";

/** Tâches récurrentes (présentation seule : les données viennent de page.tsx). */
export function VueRecurrentes({ aujourdhui, logements, prestataires, taches }: { aujourdhui: string; logements: Choix[]; prestataires: Choix[]; taches: TacheEcran[] }) {
  const nomLogement = new Map(logements.map((l) => [l.id, l.nom]));
  const nomPrestataire = new Map(prestataires.map((p) => [p.id, p.nom]));
  return (
    <div className={PAGE.moyenne}>
      <LienRetour href="/admin/menages">Ménages</LienRetour>
      <EnTetePage
        className="mt-6"
        surtitre={
          <>
            <Repeat aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} /> Ménages et équipes
          </>
        }
        titre="Tâches récurrentes"
      >
        Une inspection ou un entretien à refaire régulièrement dans un logement. Le site crée la mission {HORIZON_JOURS} jours avant sa date, dans « Ménages » : vous
        pouvez encore la déplacer, la confier à quelqu&apos;un d&apos;autre ou l&apos;annuler.
      </EnTetePage>

      <section aria-labelledby="titre-taches" className="mt-10">
        <TitreSection id="titre-taches" compte={taches.length}>
          Vos tâches
        </TitreSection>
        {logements.length === 0 ? (
          <p className="mt-4 text-sm text-fg-muted">Créez d&apos;abord un logement : une tâche récurrente lui est rattachée.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {taches.map((t) => (
              <li key={t.id} className="rounded-lg border border-border bg-surface">
                <details>
                  <summary className="flex min-h-14 cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-medium text-fg">{t.nom}</span>
                      <span className="text-sm text-fg-muted">{nomLogement.get(t.logementId) ?? "Logement"}</span>
                      {t.actif ? <Badge variant="success">Active</Badge> : <Badge variant="neutral">En pause</Badge>}
                    </span>
                    <span className="text-sm text-fg-muted">
                      {estUnite(t.unite) ? frequenceLisible(t.intervalle, t.unite) : ""} · prochaine mission à créer : {dateLongue(t.prochaineDate)}
                      {t.prestataireId && nomPrestataire.has(t.prestataireId) ? ` · ${nomPrestataire.get(t.prestataireId)}` : ""}
                    </span>
                  </summary>
                  <div className="border-t border-border p-5">
                    <FormulaireTache tache={t} logements={logements} prestataires={prestataires} aujourdhui={aujourdhui} />
                  </div>
                </details>
              </li>
            ))}
            <li className="rounded-lg border border-dashed border-border">
              <details open={taches.length === 0}>
                <summary className="flex min-h-14 cursor-pointer items-center px-5 py-3 font-medium text-fg">Ajouter une tâche récurrente</summary>
                <div className="border-t border-border p-5">
                  <FormulaireTache tache={null} logements={logements} prestataires={prestataires} aujourdhui={aujourdhui} />
                </div>
              </details>
            </li>
          </ul>
        )}
      </section>
    </div>
  );
}
