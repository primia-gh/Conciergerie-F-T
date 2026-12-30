import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, FileText, Settings2 } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { Badge } from "@/components/ui/badge";
import { decalerMois, libelleMois } from "@/lib/calendrier";
import { mentionsManquantes, TYPES_DOCUMENT, type TypeDocument } from "@/lib/facturation";
import type { DocumentEmis, FacturationDuMois } from "@/server/gestion/facturation-donnees";
import { BoutonEmettre, BoutonRegle } from "./actions-facturation";

const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

function LienDocument({ document }: { document: DocumentEmis }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Link href={`/admin/facturation/${document.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent hover:underline">
        <FileText aria-hidden="true" className="h-4 w-4" />
        {TYPES_DOCUMENT[document.type as TypeDocument]?.libelle ?? "Document"} {document.numero}
      </Link>
      {document.payeLe ? <Badge variant="success">Réglé</Badge> : <Badge variant="neutral">À régler</Badge>}
      <BoutonRegle id={document.id} paye={Boolean(document.payeLe)} />
    </span>
  );
}

/** Facturation d'un mois (présentation seule : les données viennent de page.tsx). */
export function VueFacturation({ mois, moisPrecedent, termine, donnees }: { mois: string; moisPrecedent: string; termine: boolean; donnees: FacturationDuMois }) {
  const { emetteur, proprietaires, prestataires, documents } = donnees;
  const manque = mentionsManquantes(emetteur);
  const lien = (m: string) => `/admin/facturation?mois=${m}`;
  const doc = (type: TypeDocument, id: string) => documents.find((d) => d.type === type && (d.proprietaireId === id || d.prestataireId === id));
  const pasTermine = termine ? undefined : "le mois n'est pas terminé.";

  return (
    <div className={PAGE.large}>
      <EnTetePage
        surtitre="Facturation"
        titre="Relevés et factures"
        actions={
          <Link href="/admin/facturation/reglages" className="inline-flex h-11 items-center gap-2 rounded-sm border border-border bg-surface px-5 text-sm font-medium text-fg transition-colors hover:bg-bg-subtle">
            <Settings2 aria-hidden="true" className="h-4 w-4" />
            Réglages et taux
          </Link>
        }
      >
        Chaque mois terminé : un relevé de gestion et une facture de commission par propriétaire, un relevé de missions par
        prestataire. Un document émis reçoit un numéro et ne se modifie plus.
      </EnTetePage>

      {manque.length > 0 && (
        <div role="note" className="mt-8 flex gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 text-sm text-fg">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
          <p>
            <strong>Les factures ne peuvent pas encore être émises.</strong> Il manque : {manque.join(", ")}. Les relevés,
            eux, peuvent être émis.{" "}
            <Link href="/admin/facturation/reglages" className="text-accent underline">
              Compléter les réglages
            </Link>
          </p>
        </div>
      )}

      <div className="mt-10 flex items-center gap-2">
        <Link href={lien(decalerMois(mois, -1))} aria-label="Mois précédent" className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-surface">
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </Link>
        <h2 className="min-w-44 text-center font-display text-2xl font-semibold tracking-tight">{libelleMois(mois)}</h2>
        <Link href={lien(decalerMois(mois, 1))} aria-label="Mois suivant" className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-surface">
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </Link>
        {mois !== moisPrecedent && (
          <Link href="/admin/facturation" className="ml-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            Dernier mois terminé
          </Link>
        )}
        {!termine && <Badge variant="warning">Mois en cours : chiffres provisoires</Badge>}
      </div>

      {/* ── Propriétaires ── */}
      <section aria-labelledby="titre-proprietaires" className="mt-10">
        <TitreSection id="titre-proprietaires" compte={proprietaires.length}>
          Propriétaires
        </TitreSection>
        {proprietaires.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm text-fg-muted">Aucun propriétaire avec un logement pour l&apos;instant.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {proprietaires.map((p) => {
              const r = p.releve;
              const releve = doc("releve_proprietaire", p.id);
              const facture = doc("facture_commission", p.id);
              const blocage = r.blocages.join(" ");
              return (
                <li key={p.id} className="rounded-xl border border-border bg-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className="font-display text-xl font-semibold tracking-tight text-fg">{p.nom}</h3>
                    <p className="text-sm text-fg-muted">
                      {p.nombreLogements} logement{p.nombreLogements > 1 ? "s" : ""} · commission {p.tauxCommission === null ? "non renseignée" : `${p.tauxCommission} %`}
                    </p>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-bg-subtle p-4 text-sm lg:grid-cols-4">
                    <div>
                      <dt className="text-xs text-fg-muted">Revenus des séjours</dt>
                      <dd className="mt-1 font-display text-xl text-fg tabular-nums">{euros(r.revenus)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg-muted">Votre commission{emetteur.regimeTva === "assujetti" ? ", TVA comprise" : ""}</dt>
                      <dd className="mt-1 font-display text-xl text-fg tabular-nums">{euros(r.commissionTtc)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg-muted">Frais déduits</dt>
                      <dd className="mt-1 font-display text-xl text-fg tabular-nums">{euros(r.totalFrais)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg-muted">Net à reverser</dt>
                      <dd className="mt-1 font-display text-xl text-accent tabular-nums">{euros(r.netAReverser)}</dd>
                    </div>
                  </dl>
                  {r.blocages.length > 0 && !releve && (
                    <p className="mt-3 flex items-start gap-2 text-sm text-warning">
                      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                      {blocage}
                    </p>
                  )}
                  <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:items-start sm:gap-8">
                    {releve ? <LienDocument document={releve} /> : <BoutonEmettre type="releve_proprietaire" tiersId={p.id} mois={mois} libelle="Émettre le relevé de gestion" impossible={pasTermine ?? (blocage ? "voir ci-dessus." : undefined)} />}
                    {facture ? (
                      <LienDocument document={facture} />
                    ) : (
                      <BoutonEmettre
                        type="facture_commission"
                        tiersId={p.id}
                        mois={mois}
                        libelle="Émettre la facture de commission"
                        impossible={pasTermine ?? ((blocage ? "voir ci-dessus." : "") || (manque.length > 0 ? "vos mentions légales sont incomplètes." : r.commissionHt <= 0 ? "aucune commission ce mois-ci." : undefined))}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ── Prestataires ── */}
      <section aria-labelledby="titre-prestataires" className="mt-12">
        <TitreSection id="titre-prestataires" compte={prestataires.length}>
          Prestataires
        </TitreSection>
        {prestataires.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm text-fg-muted">Aucune mission terminée ce mois-ci.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
            {prestataires.map((p) => {
              const releve = doc("releve_prestataire", p.id);
              const blocage = p.releve.blocages.join(" ");
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
                  <span>
                    <span className="block font-medium text-fg">{p.nom}</span>
                    <span className="text-sm text-fg-muted">
                      {p.releve.missions.length} mission{p.releve.missions.length > 1 ? "s" : ""} · {euros(p.releve.total)}
                    </span>
                  </span>
                  {releve ? <LienDocument document={releve} /> : <BoutonEmettre type="releve_prestataire" tiersId={p.id} mois={mois} libelle="Émettre le relevé de missions" impossible={pasTermine ?? (blocage || undefined)} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
