import { MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { CarteMessage } from "@/components/gestion/carte-message";
import { VARIABLES, momentLisible } from "@/lib/messages";
import type { MessagePret } from "@/server/gestion/messages-lecture";
import { FormulaireModele, type ModeleEcran } from "./actions-messages";

/** Messages aux voyageurs (présentation seule : les données viennent de page.tsx). */
export function VueMessages({ modeles, aEnvoyer }: { modeles: ModeleEcran[]; aEnvoyer: MessagePret[] }) {
  const vides = modeles.filter((m) => !m.contenu.trim()).length;
  return (
    <div className={PAGE.large}>
      <EnTetePage
        surtitre={
          <>
            <MessageSquareText aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} /> Séjours
          </>
        }
        titre="Messages aux voyageurs"
      >
        Vos messages, remplis d&apos;office avec le logement et les dates, et proposés au bon moment. Le site n&apos;envoie rien lui-même : vous copiez le message dans
        Airbnb ou Booking, puis vous le marquez envoyé.
      </EnTetePage>

      <section aria-labelledby="titre-a-envoyer" className="mt-10">
        <TitreSection id="titre-a-envoyer" compte={aEnvoyer.length}>
          À envoyer maintenant
        </TitreSection>
        {aEnvoyer.length === 0 ? (
          <p className="mt-4 text-sm text-fg-muted">
            {vides === modeles.length ? "Aucun modèle n'a encore de texte : écrivez-en un ci-dessous pour qu'il soit proposé." : "Aucun message à envoyer pour l'instant."}
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 lg:grid-cols-2">
            {aEnvoyer.map((m) => (
              <li key={`${m.sejourId}-${m.modeleId}`} className="min-w-0">
                <CarteMessage message={m} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titre-modeles" className="mt-12">
        <TitreSection id="titre-modeles" compte={modeles.length}>
          Vos modèles
        </TitreSection>
        <div className="mt-4 rounded-lg border border-border bg-surface p-5">
          <h3 className="text-sm font-medium text-fg">Champs remplis d&apos;office</h3>
          <p className="mt-1 text-xs text-fg-muted">Écrivez-les tels quels, accolades comprises. Les codes d&apos;accès et les mots de passe ne passent jamais par ces messages.</p>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {VARIABLES.map((v) => (
              <div key={v.cle} className="flex flex-wrap gap-x-2">
                <dt className="font-mono text-fg">{`{${v.cle}}`}</dt>
                <dd className="text-fg-muted">{v.aide}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="mt-4 flex flex-col gap-4">
          {modeles.map((m) => (
            <li key={m.id} className="rounded-lg border border-border bg-surface">
              <details>
                <summary className="flex min-h-14 cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium text-fg">{m.nom}</span>
                    {!m.contenu.trim() ? <Badge variant="warning">Vide</Badge> : !m.actif ? <Badge variant="neutral">En pause</Badge> : <Badge variant="success">Actif</Badge>}
                  </span>
                  <span className="text-sm text-fg-muted">{momentLisible(m)}</span>
                </summary>
                <div className="border-t border-border p-5">
                  <FormulaireModele modele={m} />
                </div>
              </details>
            </li>
          ))}
          <li className="rounded-lg border border-dashed border-border">
            <details>
              <summary className="flex min-h-14 cursor-pointer items-center px-5 py-3 font-medium text-fg">Ajouter un modèle</summary>
              <div className="border-t border-border p-5">
                <FormulaireModele modele={null} />
              </div>
            </details>
          </li>
        </ul>
      </section>
    </div>
  );
}
