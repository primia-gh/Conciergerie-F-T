import { AlertTriangle, Package } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { EtatVide } from "@/components/espace/etat-vide";
import { Badge } from "@/components/ui/badge";
import { CATEGORIES_STOCK, enAlerte, type CategorieStock } from "@/lib/pilotage";
import { FormulaireArticle, ReglageArticle } from "./actions-stocks";

export type Article = { id: string; logementId: string | null; nom: string; categorie: string; quantite: number; seuilAlerte: number };

/** Stocks de linge et de produits (présentation seule : les données viennent de page.tsx). */
export function VueStocks({ logements, articles }: { logements: { id: string; nom: string }[]; articles: Article[] }) {
  const alertes = articles.filter(enAlerte);
  // Un groupe par lieu : la réserve commune d'abord, puis chaque logement qui a des articles.
  const lieux: { cle: string; nom: string; articles: Article[] }[] = [
    { cle: "commun", nom: "Réserve commune", articles: articles.filter((a) => a.logementId === null) },
    ...logements.map((l) => ({ cle: l.id, nom: l.nom, articles: articles.filter((a) => a.logementId === l.id) })),
  ].filter((lieu) => lieu.articles.length > 0);

  return (
    <div className={PAGE.large}>
      <EnTetePage surtitre="Pilotage" titre="Stocks">
        Linge, produits d&apos;accueil et produits d&apos;entretien, par logement ou en réserve commune. Une alerte s&apos;affiche
        quand un article atteint son seuil.
      </EnTetePage>

      {alertes.length > 0 && (
        <div role="alert" className="mt-8 flex gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 text-sm text-fg">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
          <p>
            <strong>
              {alertes.length} article{alertes.length > 1 ? "s" : ""} à réapprovisionner :
            </strong>{" "}
            {alertes.map((a) => `${a.nom} (${a.quantite})`).join(", ")}.
          </p>
        </div>
      )}

      {lieux.length === 0 ? (
        <EtatVide icone={Package} titre="Aucun article pour l'instant" className="mt-10">
          Ajoutez vos premiers articles avec le formulaire ci-dessous.
        </EtatVide>
      ) : (
        lieux.map((lieu) => (
          <section key={lieu.cle} aria-labelledby={`lieu-${lieu.cle}`} className="mt-10">
            <TitreSection id={`lieu-${lieu.cle}`} compte={lieu.articles.length}>
              {lieu.nom}
            </TitreSection>
            <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
              {lieu.articles.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-5">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-medium text-fg">
                      {a.nom}
                      {enAlerte(a) && <Badge variant="warning">À réapprovisionner</Badge>}
                    </span>
                    <span className="text-xs text-fg-muted">{CATEGORIES_STOCK[a.categorie as CategorieStock] ?? a.categorie}</span>
                  </span>
                  <ReglageArticle id={a.id} nom={a.nom} quantite={a.quantite} seuil={a.seuilAlerte} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <section aria-labelledby="titre-ajout-article" className="mt-12 rounded-xl border border-border bg-surface p-6">
        <h2 id="titre-ajout-article" className="mb-5 font-display text-xl font-semibold tracking-tight">
          Ajouter un article
        </h2>
        <FormulaireArticle logements={logements} />
      </section>
    </div>
  );
}
