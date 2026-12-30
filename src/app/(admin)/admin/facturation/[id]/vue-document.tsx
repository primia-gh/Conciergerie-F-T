import { LienRetour, PAGE } from "@/components/espace/en-tete";
import { libelleMois } from "@/lib/calendrier";
import { TYPES_DOCUMENT, type ContenuDocument, type TypeDocument } from "@/lib/facturation";
import { BoutonImprimer, BoutonRegle } from "../actions-facturation";

const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/**
 * Un document émis, tel qu'il a été figé. La feuille est claire et s'imprime
 * seule (classe `.feuille`, voir la règle d'impression dans globals.css) :
 * « Imprimer » donne le PDF à envoyer.
 */
export function VueDocument({
  id,
  type,
  numero,
  periode,
  contenu,
  emisLe,
  payeLe,
}: {
  id: string;
  type: TypeDocument;
  numero: string;
  periode: string;
  contenu: ContenuDocument;
  emisLe: string;
  payeLe: string | null;
}) {
  const e = contenu.emetteur;
  const facture = type === "facture_commission";
  const destinataire = type === "releve_prestataire" ? "Prestataire" : facture ? "Facturé à" : "Propriétaire";

  return (
    <div className={PAGE.moyenne}>
      <div className="print:hidden">
        <LienRetour href={`/admin/facturation?mois=${periode}`}>Facturation</LienRetour>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg-muted">{payeLe ? `Réglé le ${jour(payeLe)}.` : "Pas encore réglé."}</p>
          <span className="flex flex-wrap gap-2">
            <BoutonRegle id={id} paye={Boolean(payeLe)} />
            <BoutonImprimer />
          </span>
        </div>
      </div>

      <article className="feuille theme-cuivre-clair rounded-xl p-8 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] sm:p-12">
        <header className="flex flex-wrap items-start justify-between gap-8">
          <div className="text-sm leading-relaxed">
            <p className="font-display text-xl font-semibold tracking-tight">{e.raisonSociale ?? "Conciergerie F&T"}</p>
            {e.adresse && <p className="text-fg-muted">{e.adresse}</p>}
            {e.siret && <p className="text-fg-muted">SIRET {e.siret}</p>}
            {(e.email || e.telephone) && <p className="text-fg-muted">{[e.email, e.telephone].filter(Boolean).join(" · ")}</p>}
          </div>
          <div className="text-right">
            <h1 className="font-display text-3xl font-semibold tracking-tight">{TYPES_DOCUMENT[type].libelle}</h1>
            <p className="mt-1 text-sm text-fg-muted">N° {numero}</p>
            <p className="text-sm text-fg-muted">Émis le {jour(emisLe)}</p>
            <p className="text-sm text-fg-muted">Période : {libelleMois(periode).toLowerCase()}</p>
          </div>
        </header>

        <section aria-label={destinataire} className="mt-10 text-sm leading-relaxed">
          <p className="text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">{destinataire}</p>
          <p className="mt-1 font-medium">{contenu.tiers.nom}</p>
          {contenu.tiers.adresse && <p className="text-fg-muted">{contenu.tiers.adresse}</p>}
        </section>

        {contenu.sections.map((section) => (
          <table key={section.titre} className="mt-10 w-full border-collapse text-left text-sm">
            <caption className="mb-3 text-left text-xs font-semibold tracking-[0.2em] text-fg-muted uppercase">{section.titre}</caption>
            <thead>
              <tr className="border-b border-fg/30 text-xs text-fg-muted">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Désignation
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Montant
                </th>
              </tr>
            </thead>
            <tbody>
              {section.lignes.map((ligne, i) => (
                <tr key={i} className="border-b border-border align-top">
                  <td className="py-3 pr-4">
                    {ligne.libelle}
                    {ligne.detail && <span className="block text-xs text-fg-muted">{ligne.detail}</span>}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap tabular-nums">{euros(ligne.montant)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}

        <dl className="mt-8 ml-auto flex w-full max-w-sm flex-col text-sm">
          {contenu.synthese.map((ligne) => (
            <div key={ligne.libelle} className={`flex items-baseline justify-between gap-6 py-2 ${ligne.fort ? "mt-2 border-t-2 border-fg pt-3 font-display text-lg font-semibold" : "text-fg-muted"}`}>
              <dt>{ligne.libelle}</dt>
              <dd className="whitespace-nowrap text-fg tabular-nums">{euros(ligne.montant)}</dd>
            </div>
          ))}
        </dl>

        {contenu.mentions.length > 0 && (
          <footer className="mt-12 border-t border-border pt-5 text-xs leading-relaxed text-fg-muted">
            {/* Mentions figées à l'émission ; les conditions de paiement sont un texte saisi par le Gérant. */}
            {contenu.mentions.map((mention, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {mention}
              </p>
            ))}
          </footer>
        )}
      </article>
    </div>
  );
}
