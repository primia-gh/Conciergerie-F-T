import { cn } from "@/lib/utils";

/**
 * Graphiques du pilotage, en HTML simple (aucune bibliothèque). Règles suivies :
 * une seule mesure par graphique (jamais deux échelles), une seule teinte quand
 * il n'y a qu'une série, barres fines à bout arrondi partant d'une même base,
 * étiquettes avec parcimonie, valeur exacte au survol, et un tableau des mêmes
 * chiffres toujours disponible sous le graphique.
 */

export type Point = { libelle: string; valeur: number; /** Valeur écrite : « 62 % », « 1 240 € ». */ texte: string };

/** Tableau des chiffres d'un graphique, replié par défaut. */
function Tableau({ titre, colonne, points }: { titre: string; colonne: string; points: Point[] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center text-accent">Voir les chiffres en tableau</summary>
      <table className="mt-2 w-full border-collapse text-left">
        <caption className="sr-only">{titre}</caption>
        <thead>
          <tr className="border-b border-border text-xs text-fg-muted">
            <th scope="col" className="py-2 pr-4 font-medium">
              {colonne}
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Valeur
            </th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.libelle} className="border-b border-border last:border-b-0">
              <th scope="row" className="py-2 pr-4 font-normal text-fg">
                {p.libelle}
              </th>
              <td className="py-2 text-right text-fg tabular-nums">{p.texte}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/**
 * Colonnes dans le temps (douze mois). `maximum` fixe le haut de l'échelle
 * (1 pour un taux) ; sinon c'est la plus grande valeur. Seule la colonne
 * `surligne` porte son étiquette ; les autres la donnent au survol.
 */
export function Colonnes({
  titre,
  colonne,
  points,
  maximum,
  surligne,
  repereHaut,
}: {
  titre: string;
  colonne: string;
  points: Point[];
  maximum?: number;
  surligne?: string;
  /** Étiquette du haut de l'échelle (« 100 % »). */
  repereHaut?: string;
}) {
  const haut = maximum ?? Math.max(...points.map((p) => p.valeur), 0);
  return (
    <figure>
      <div className="relative" role="img" aria-label={`${titre}. ${points.map((p) => `${p.libelle} : ${p.texte}`).join(", ")}.`}>
        {repereHaut && <span className="absolute top-0 left-0 -translate-y-1/2 bg-surface pr-2 text-[0.7rem] text-fg-muted">{repereHaut}</span>}
        <div className="flex h-44 items-end gap-[2px] border-t border-b border-border sm:gap-2">
          {points.map((p) => {
            const hauteur = haut > 0 ? (p.valeur / haut) * 100 : 0;
            const actif = p.libelle === surligne;
            return (
              <div key={p.libelle} title={`${p.libelle} : ${p.texte}`} className="group relative flex h-full flex-1 items-end justify-center">
                <span
                  className={cn("w-full max-w-6 rounded-t-[4px] transition-colors", actif ? "bg-accent" : "bg-accent/45 group-hover:bg-accent/80")}
                  // Une valeur non nulle garde un trait visible ; zéro reste vide.
                  style={{ height: p.valeur > 0 ? `max(${hauteur}%, 3px)` : 0 }}
                />
                {actif && p.valeur > 0 && (
                  <span className="absolute left-1/2 -translate-x-1/2 text-xs font-semibold whitespace-nowrap text-fg tabular-nums" style={{ bottom: `calc(${hauteur}% + 6px)` }}>
                    {p.texte}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex gap-[2px] sm:gap-2" aria-hidden="true">
          {points.map((p) => (
            <span key={p.libelle} className={cn("flex-1 truncate text-center text-[0.7rem]", p.libelle === surligne ? "font-semibold text-fg" : "text-fg-muted")}>
              {p.libelle.slice(0, 4)}
            </span>
          ))}
        </div>
      </div>
      <Tableau titre={titre} colonne={colonne} points={points} />
    </figure>
  );
}

/** Barres horizontales, une par élément (logement, canal), la valeur écrite au bout. */
export function Barres({ titre, colonne, points, maximum }: { titre: string; colonne: string; points: Point[]; maximum?: number }) {
  const haut = maximum ?? Math.max(...points.map((p) => p.valeur), 0);
  return (
    <figure>
      <ul className="flex flex-col gap-3" aria-label={titre}>
        {points.map((p) => (
          <li key={p.libelle} title={`${p.libelle} : ${p.texte}`} className="grid grid-cols-[minmax(6rem,11rem)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate text-fg">{p.libelle}</span>
            <span className="h-3 border-l border-border">
              <span className="block h-full rounded-r-[4px] bg-accent" style={{ width: haut > 0 && p.valeur > 0 ? `max(${(p.valeur / haut) * 100}%, 3px)` : 0 }} />
            </span>
            <span className="w-16 text-right font-medium text-fg tabular-nums">{p.texte}</span>
          </li>
        ))}
      </ul>
      <Tableau titre={titre} colonne={colonne} points={points} />
    </figure>
  );
}

/**
 * Couleurs des canaux dans les graphiques (contrôlées : écart suffisant entre
 * elles, y compris pour les daltoniens, et contraste avec le fond sombre).
 * L'ordre est fixe : la couleur suit le canal, pas son rang.
 */
export const COULEUR_CANAL: Record<string, string> = { booking: "#6a9bf4", airbnb: "#e8773a", direct: "#2fb383" };

/** Répartition entre quelques séries (les canaux) : une barre empilée, sa légende et ses valeurs. */
export function Repartition({ titre, parts }: { titre: string; parts: { cle: string; libelle: string; valeur: number; texte: string }[] }) {
  const total = parts.reduce((somme, p) => somme + p.valeur, 0);
  const presentes = parts.filter((p) => p.valeur > 0);
  if (total === 0) return null;
  return (
    <figure>
      <div className="flex h-4 gap-[2px]" role="img" aria-label={`${titre}. ${presentes.map((p) => `${p.libelle} : ${p.texte}`).join(", ")}.`}>
        {presentes.map((p) => (
          <span key={p.cle} title={`${p.libelle} : ${p.texte}`} className="h-full first:rounded-l-[4px] last:rounded-r-[4px]" style={{ width: `${(p.valeur / total) * 100}%`, background: COULEUR_CANAL[p.cle] ?? "#8f9891" }} />
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-2 text-sm">
        {presentes.map((p) => (
          <li key={p.cle} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-fg">
              <span aria-hidden="true" className="h-3 w-3 rounded-[3px]" style={{ background: COULEUR_CANAL[p.cle] ?? "#8f9891" }} />
              {p.libelle}
            </span>
            <span className="text-fg tabular-nums">
              {p.texte} <span className="text-fg-muted">· {Math.round((p.valeur / total) * 100)} %</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
