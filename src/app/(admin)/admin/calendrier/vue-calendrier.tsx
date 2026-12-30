import Link from "next/link";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, FileUp, Home, Link2, Share2, X } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { EtatVide } from "@/components/espace/etat-vide";
import { LIBELLE_CANAL, type Canal } from "@/lib/adapters/pms/types";
import {
  ajouterJours,
  decalerMois,
  joursDuMois,
  libelleMois,
  mouvements,
  nombreDeNuits,
  placeDansLeMois,
  tauxOccupation,
  trouverConflits,
  type Sejour,
  type NuitsIsolees,
} from "@/lib/calendrier";
import { dateLongue, ilYa } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { CopierLien } from "../fiches/_components/copier-lien";
import { CarteMessage } from "@/components/gestion/carte-message";
import type { MessagePret } from "@/server/gestion/messages-lecture";
import { BoutonAnnulerSejour, BoutonLienPublie, BoutonRenouvelerSejour, BoutonRetirerSource, ChoixCaution, BoutonSynchroniser, FormulaireReservation, FormulaireSejour, FormulaireSource } from "./actions-calendrier";

export type LogementCalendrier = { id: string; nom: string; statut: string; /** Clé du lien de calendrier publié par le site, s'il existe. */ jetonCalendrier: string | null };
export type SejourCalendrier = Sejour & {
  nomVoyageur: string | null;
  nombrePersonnes: number | null;
  montant: number | null;
  note: string | null;
  /** Clé du lien de la page de séjour envoyée au voyageur. */
  jetonSejour: string;
  cautionStatut: string | null;
  // Réponses du voyageur sur sa page de séjour.
  arriveePrevue: string | null;
  personnesAnnoncees: number | null;
  messageVoyageur: string | null;
  precheckinLe: string | null;
};
export type SourceCalendrier = {
  id: string;
  logementId: string;
  plateforme: string;
  /** Lien masqué : seulement le nom du site. */
  lien: string;
  derniereSynchronisation: string | null;
  derniereErreur: string | null;
};

const LETTRES = ["D", "L", "M", "M", "J", "V", "S"];

const libelleCanal = (canal: string | null) => LIBELLE_CANAL[(canal ?? "direct") as Canal] ?? canal ?? "Autre";

/** Couleur d'un séjour : une par canal, hachures pour les dates fermées. */
function couleur(sejour: Sejour): string {
  if (sejour.type === "blocage") {
    return "bg-[repeating-linear-gradient(135deg,var(--color-surface-raised)_0_6px,var(--color-border)_6px_12px)] text-fg-muted";
  }
  if (sejour.canal === "airbnb") return "bg-brand text-brand-fg";
  if (sejour.canal === "booking") return "bg-inverse-bg text-inverse-fg";
  return "bg-[#1f7a58] text-white";
}

function texteSejour(sejour: SejourCalendrier): string {
  if (sejour.type === "blocage") return "Fermé";
  return sejour.nomVoyageur ?? libelleCanal(sejour.canal);
}

const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

/** Calendrier des logements (présentation seule : les données viennent de page.tsx). */
export function VueCalendrier({
  mois,
  aujourdhui,
  logements,
  sejours,
  sources,
  sejourOuvert,
  messagesDuSejour,
  aSurveiller,
}: {
  mois: string;
  aujourdhui: string;
  logements: LogementCalendrier[];
  sejours: SejourCalendrier[];
  sources: SourceCalendrier[];
  sejourOuvert?: string;
  /** Messages remplis pour le séjour ouvert. */
  messagesDuSejour: MessagePret[];
  /** Repères sur les prochaines semaines : petits trous entre deux séjours, départ et arrivée le même jour. */
  aSurveiller: { nuits: NuitsIsolees[]; memeJour: { logementId: string; jour: string }[] };
}) {
  const jours = joursDuMois(mois);
  const n = jours.length;
  const conflits = trouverConflits(sejours);
  const enErreur = sources.filter((s) => s.derniereErreur);
  const ouvert = sejours.find((s) => s.id === sejourOuvert);
  const nomLogement = new Map(logements.map((l) => [l.id, l.nom]));
  const aVenir = mouvements(sejours, aujourdhui, ajouterJours(aujourdhui, 7));

  const lectures = sources.map((s) => (s.derniereSynchronisation ? Date.parse(s.derniereSynchronisation) : 0));
  const plusAncienne = lectures.length > 0 ? Math.min(...lectures) : null;
  const colonneDuJour = aujourdhui.startsWith(mois) ? Number(aujourdhui.slice(8)) - 1 : -1;
  const lienMois = (m: string) => `/admin/calendrier?mois=${m}`;

  return (
    <div className={PAGE.large}>
      <EnTetePage
        surtitre="Réservations"
        titre="Calendrier"
        actions={
          <>
            <Link
              href="/admin/calendrier/import"
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-border bg-surface px-5 text-sm font-medium text-fg transition-colors hover:bg-bg-subtle"
            >
              <FileUp aria-hidden="true" className="h-4 w-4" />
              Importer un relevé
            </Link>
            {sources.length > 0 && <BoutonSynchroniser derniereLecture={plusAncienne} />}
          </>
        }
      >
        Tous vos séjours Airbnb, Booking et directs sur une seule vue.
        {plusAncienne !== null && plusAncienne > 0 && <> Dernière lecture des plateformes : {ilYa(new Date(plusAncienne).toISOString())}.</>}
      </EnTetePage>

      {conflits.size > 0 && (
        <div role="alert" className="mt-8 flex gap-3 rounded-lg border border-danger/60 bg-danger/10 p-5 text-sm text-fg">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-danger" strokeWidth={1.5} />
          <p>
            <strong>Des séjours se chevauchent.</strong> {conflits.size} séjours sont en conflit sur les dates affichées
            (entourés en rouge) : vérifiez-les sur Airbnb et Booking.
          </p>
        </div>
      )}
      {enErreur.length > 0 && (
        <div role="note" className="mt-4 flex gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 text-sm text-fg">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
          <p>
            {enErreur.length === 1 ? "Un calendrier n'a pas pu être lu" : `${enErreur.length} calendriers n'ont pas pu être lus`} : ses
            dates ne sont peut-être plus à jour. Le détail est dans <a href="#liens" className="text-accent underline">« Liens de calendrier »</a>.
          </p>
        </div>
      )}

      {logements.length === 0 ? (
        <EtatVide
          icone={Home}
          titre="Aucun logement pour l'instant"
          className="mt-10"
          action={
            <Link href="/admin/fiches" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
              Ajouter un logement dans « Fiches »
            </Link>
          }
        >
          Le calendrier affiche une ligne par logement. Créez d&apos;abord vos logements, puis revenez ici coller leurs liens
          de calendrier.
        </EtatVide>
      ) : (
        <>
          {/* ── Navigation entre les mois ── */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Link
                href={lienMois(decalerMois(mois, -1))}
                aria-label="Mois précédent"
                className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-surface"
              >
                <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              </Link>
              <h2 className="min-w-44 text-center font-display text-2xl font-semibold tracking-tight">{libelleMois(mois)}</h2>
              <Link
                href={lienMois(decalerMois(mois, 1))}
                aria-label="Mois suivant"
                className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-surface"
              >
                <ChevronRight aria-hidden="true" className="h-5 w-5" />
              </Link>
              {colonneDuJour === -1 && (
                <Link href="/admin/calendrier" className="ml-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
                  Aujourd&apos;hui
                </Link>
              )}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-fg-muted">
              {(
                [
                  ["Airbnb", "bg-brand"],
                  ["Booking", "bg-inverse-bg"],
                  ["Direct", "bg-[#1f7a58]"],
                  ["Fermé", "bg-[repeating-linear-gradient(135deg,var(--color-surface-raised)_0_3px,var(--color-fg-faint)_3px_6px)]"],
                ] as const
              ).map(([libelle, classe]) => (
                <li key={libelle} className="flex items-center gap-2">
                  <span aria-hidden="true" className={cn("h-3 w-3 rounded-[3px]", classe)} />
                  {libelle}
                </li>
              ))}
            </ul>
          </div>

          {/* ── Grille : une ligne par logement, une colonne par jour ── */}
          <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-surface">
            <div className="grid min-w-[60rem] grid-cols-[13rem_1fr] text-sm" role="table" aria-label={`Séjours de ${libelleMois(mois)}`}>
              <div role="row" className="contents">
                <div role="columnheader" className="flex h-12 items-center border-r border-b border-border bg-bg-subtle px-4 font-medium text-fg-muted">
                  Logement
                </div>
                <div role="columnheader" className="grid border-b border-border bg-bg-subtle" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                  {jours.map((jour, i) => {
                    const semaine = new Date(`${jour}T12:00:00Z`).getUTCDay();
                    return (
                      <span
                        key={jour}
                        className={cn(
                          "flex flex-col items-center justify-center border-r border-border text-[0.7rem] leading-tight last:border-r-0",
                          (semaine === 0 || semaine === 6) && "bg-fg/[0.04]",
                          i === colonneDuJour ? "font-semibold text-accent" : "text-fg-muted",
                        )}
                      >
                        <span aria-hidden="true">{LETTRES[semaine]}</span>
                        <span className={cn("text-xs", i !== colonneDuJour && "text-fg")}>{i + 1}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {logements.map((logement) => {
                const duLogement = sejours.filter((s) => s.logementId === logement.id);
                const occupation = Math.round(tauxOccupation(sejours, logement.id, mois) * 100);
                return (
                  <div key={logement.id} role="row" className="contents">
                    <div role="rowheader" className="flex h-16 flex-col justify-center border-r border-b border-border px-4">
                      <span className="truncate font-medium text-fg">{logement.nom}</span>
                      <span className="text-xs text-fg-muted">{occupation} % occupé ce mois</span>
                    </div>
                    <div role="cell" className="relative h-16 border-b border-border">
                      <div aria-hidden="true" className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                        {jours.map((jour, i) => {
                          const semaine = new Date(`${jour}T12:00:00Z`).getUTCDay();
                          return (
                            <span
                              key={jour}
                              className={cn(
                                "border-r border-border last:border-r-0",
                                (semaine === 0 || semaine === 6) && "bg-fg/[0.04]",
                                i === colonneDuJour && "bg-accent/10",
                              )}
                            />
                          );
                        })}
                      </div>
                      {duLogement.map((sejour) => {
                        const place = placeDansLeMois(sejour, mois);
                        if (!place) return null;
                        // Arrivée l'après-midi, départ le matin : la barre commence et finit au milieu
                        // d'une case, ce qui laisse voir un départ et une arrivée le même jour.
                        const debut = place.coupeAvant ? place.debut : place.debut + 0.5;
                        const fin = Math.min(n, place.coupeApres ? place.debut + place.largeur : place.debut + place.largeur + 0.5);
                        const nuits = nombreDeNuits(sejour.dateArrivee, sejour.dateDepart);
                        return (
                          <Link
                            key={sejour.id}
                            href={`${lienMois(mois)}&sejour=${sejour.id}#detail`}
                            scroll={false}
                            title={`${texteSejour(sejour)} · ${nuits} nuit${nuits > 1 ? "s" : ""}`}
                            aria-label={`${nomLogement.get(sejour.logementId)}, ${libelleCanal(sejour.canal)}, ${texteSejour(sejour)}, du ${dateLongue(sejour.dateArrivee)} au ${dateLongue(sejour.dateDepart)}${conflits.has(sejour.id) ? ", en conflit" : ""}`}
                            className={cn(
                              "absolute top-3 flex h-10 items-center overflow-hidden px-2.5 text-xs font-semibold whitespace-nowrap shadow-[0_6px_14px_-8px_rgb(0_0_0/0.6)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                              couleur(sejour),
                              place.coupeAvant ? "rounded-l-none" : "rounded-l-lg",
                              place.coupeApres ? "rounded-r-none" : "rounded-r-lg",
                              conflits.has(sejour.id) && "ring-2 ring-danger ring-offset-2 ring-offset-surface",
                              sejour.id === sejourOuvert && "outline-2 outline-offset-2 outline-accent",
                            )}
                            style={{ left: `calc(${(debut / n) * 100}% + 2px)`, width: `calc(${((fin - debut) / n) * 100}% - 4px)` }}
                          >
                            <span className="truncate">{texteSejour(sejour)}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-fg-muted">
            Les liens de calendrier d&apos;Airbnb et de Booking ne donnent que les dates : ni le nom du voyageur, ni le
            montant. Booking ne distingue pas un séjour de dates que vous avez fermées.
          </p>

          {/* ── Détail du séjour choisi ── */}
          {ouvert && (
            <section id="detail" aria-labelledby="titre-detail" className="mt-8 scroll-mt-24 rounded-xl border border-accent/50 bg-surface p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-[0.2em] text-accent uppercase">{libelleCanal(ouvert.canal)}</p>
                  <h2 id="titre-detail" className="mt-2 font-display text-2xl font-semibold tracking-tight">
                    {ouvert.type === "blocage" ? "Dates fermées" : (ouvert.nomVoyageur ?? "Séjour")} · {nomLogement.get(ouvert.logementId)}
                  </h2>
                </div>
                <Link
                  href={lienMois(mois)}
                  scroll={false}
                  aria-label="Fermer le détail"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-bg-subtle hover:text-fg"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </Link>
              </div>
              <dl className="mt-5 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-fg-muted">{ouvert.type === "blocage" ? "Du" : "Arrivée"}</dt>
                  <dd className="mt-1 text-fg">{dateLongue(ouvert.dateArrivee)}</dd>
                </div>
                <div>
                  <dt className="text-fg-muted">{ouvert.type === "blocage" ? "Réouverture" : "Départ"}</dt>
                  <dd className="mt-1 text-fg">{dateLongue(ouvert.dateDepart)}</dd>
                </div>
                <div>
                  <dt className="text-fg-muted">Durée</dt>
                  <dd className="mt-1 text-fg">{nombreDeNuits(ouvert.dateArrivee, ouvert.dateDepart)} nuit(s)</dd>
                </div>
                {ouvert.nombrePersonnes !== null && (
                  <div>
                    <dt className="text-fg-muted">Personnes</dt>
                    <dd className="mt-1 text-fg">{ouvert.nombrePersonnes}</dd>
                  </div>
                )}
                {ouvert.montant !== null && (
                  <div>
                    <dt className="text-fg-muted">Montant</dt>
                    <dd className="mt-1 text-fg">{euros(ouvert.montant)}</dd>
                  </div>
                )}
                {ouvert.note && (
                  <div className="sm:col-span-2">
                    <dt className="text-fg-muted">Note</dt>
                    <dd className="mt-1 text-fg">{ouvert.note}</dd>
                  </div>
                )}
              </dl>
              {conflits.has(ouvert.id) && (
                <p className="mt-5 text-sm text-danger">Ce séjour en chevauche un autre dans le même logement.</p>
              )}
              {ouvert.type === "reservation" && (
                <div className="mt-5 border-t border-border pt-5">
                  <h3 className="text-sm font-medium text-fg">{ouvert.montant === null ? "Compléter ce séjour" : "Voyageur et montant"}</h3>
                  <p className="mt-1 mb-4 text-xs text-fg-muted">Le montant sert aux revenus du pilotage et à la facturation. Une prochaine lecture des calendriers ne l&apos;efface pas.</p>
                  <FormulaireSejour key={ouvert.id} id={ouvert.id} nomVoyageur={ouvert.nomVoyageur} nombrePersonnes={ouvert.nombrePersonnes} montant={ouvert.montant} note={ouvert.note} />
                </div>
              )}
              {ouvert.type === "reservation" && (
                <div className="mt-5 border-t border-border pt-5">
                  <h3 className="text-sm font-medium text-fg">Page de séjour du voyageur</h3>
                  <p className="mt-1 mb-4 text-xs text-fg-muted">
                    Un lien propre à ce séjour, à envoyer au voyageur. Il s&apos;ouvre trois jours avant l&apos;arrivée (adresse, livret, photos) et se ferme après le
                    départ. Aucun code d&apos;accès n&apos;y figure.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopierLien chemin={`/sejour/${ouvert.jetonSejour}`} label="Copier le lien du séjour" />
                    <BoutonRenouvelerSejour id={ouvert.id} />
                  </div>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-fg-muted">Réponse du voyageur</p>
                      {ouvert.precheckinLe ? (
                        <dl className="mt-2 flex flex-col gap-1 text-sm text-fg">
                          <div>
                            <dt className="inline text-fg-muted">Arrivée prévue : </dt>
                            <dd className="inline">{ouvert.arriveePrevue?.replace(":", " h ")}</dd>
                          </div>
                          <div>
                            <dt className="inline text-fg-muted">Personnes annoncées : </dt>
                            <dd className="inline">{ouvert.personnesAnnoncees}</dd>
                          </div>
                          {ouvert.messageVoyageur && (
                            <div>
                              <dt className="text-fg-muted">Son message :</dt>
                              {/* Texte écrit par le voyageur : affiché tel quel, jamais interprété. */}
                              <dd className="mt-1 whitespace-pre-wrap">{ouvert.messageVoyageur}</dd>
                            </div>
                          )}
                          <div className="text-xs text-fg-muted">Reçu le {dateLongue(ouvert.precheckinLe)}</div>
                        </dl>
                      ) : (
                        <p className="mt-2 text-sm text-fg">Pas encore de réponse.</p>
                      )}
                    </div>
                    <ChoixCaution key={`${ouvert.id}-${ouvert.cautionStatut ?? ""}`} id={ouvert.id} statut={ouvert.cautionStatut} />
                  </div>
                </div>
              )}
              {ouvert.type === "reservation" && (
                <div className="mt-5 border-t border-border pt-5">
                  <h3 className="text-sm font-medium text-fg">Messages pour ce séjour</h3>
                  {messagesDuSejour.length === 0 ? (
                    <p className="mt-1 text-xs text-fg-muted">
                      Aucun modèle n&apos;a encore de texte.{" "}
                      <Link href="/admin/messages" className="underline underline-offset-4 hover:text-fg">
                        Écrire vos modèles
                      </Link>
                    </p>
                  ) : (
                    <ul className="mt-3 grid gap-4 lg:grid-cols-2">
                      {messagesDuSejour.map((m) => (
                        <li key={m.modeleId} className="min-w-0">
                          <CarteMessage message={m} avecSejour={false} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div className="mt-5">
                {ouvert.canal === "direct" ? (
                  <BoutonAnnulerSejour id={ouvert.id} blocage={ouvert.type === "blocage"} />
                ) : (
                  <p className="text-xs text-fg-muted">
                    Ce séjour vient de {libelleCanal(ouvert.canal)} : il se modifie ou s&apos;annule sur la plateforme, et le
                    changement arrive ici à la lecture suivante.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* ── À surveiller : enchaînements et nuits isolées ── */}
          {(aSurveiller.memeJour.length > 0 || aSurveiller.nuits.length > 0) && (
            <section id="a-surveiller" aria-labelledby="titre-a-surveiller" className="mt-12 scroll-mt-24">
              <TitreSection id="titre-a-surveiller" compte={aSurveiller.memeJour.length + aSurveiller.nuits.length}>
                À surveiller
              </TitreSection>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-surface p-5">
                  <h3 className="text-sm font-medium text-fg">Départ et arrivée le même jour</h3>
                  <p className="mt-1 text-xs text-fg-muted">Quatorze prochains jours. Le ménage doit tenir entre les deux.</p>
                  {aSurveiller.memeJour.length === 0 ? (
                    <p className="mt-3 text-sm text-fg-muted">Aucun.</p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-2 text-sm text-fg">
                      {aSurveiller.memeJour.map((e) => (
                        <li key={`${e.logementId}-${e.jour}`}>
                          {dateLongue(e.jour)} · {nomLogement.get(e.logementId) ?? "Logement"}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-lg border border-border bg-surface p-5">
                  <h3 className="text-sm font-medium text-fg">Nuits isolées</h3>
                  <p className="mt-1 text-xs text-fg-muted">
                    Soixante prochains jours. Une ou deux nuits libres entre deux séjours, difficiles à louer : à proposer en prolongation, ou à fermer.
                  </p>
                  {aSurveiller.nuits.length === 0 ? (
                    <p className="mt-3 text-sm text-fg-muted">Aucune.</p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-2 text-sm text-fg">
                      {aSurveiller.nuits.map((n) => (
                        <li key={`${n.logementId}-${n.du}`}>
                          {nomLogement.get(n.logementId) ?? "Logement"} · {n.nuits === 1 ? `nuit du ${dateLongue(n.du)}` : `2 nuits à partir du ${dateLongue(n.du)}`}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ── Arrivées et départs à venir ── */}
          <section aria-labelledby="titre-mouvements" className="mt-12">
            <TitreSection id="titre-mouvements" compte={aVenir.length}>
              Arrivées et départs, 7 prochains jours
            </TitreSection>
            {aVenir.length === 0 ? (
              <p className="mt-4 text-sm text-fg-muted">Aucune arrivée ni départ dans les sept prochains jours.</p>
            ) : (
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {aVenir.map((m) => (
                  <li key={`${m.sejour.id}-${m.sens}`} className="flex items-center gap-4 rounded-lg border border-border bg-surface p-4">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                        m.sens === "arrivee" ? "bg-success/15 text-success" : "bg-accent/15 text-accent",
                      )}
                    >
                      {m.sens === "arrivee" ? <ArrowDownLeft aria-hidden="true" className="h-5 w-5" /> : <ArrowUpRight aria-hidden="true" className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-fg">
                        {m.sens === "arrivee" ? "Arrivée" : "Départ"} · {nomLogement.get(m.sejour.logementId)}
                      </span>
                      <span className="block truncate text-xs text-fg-muted">
                        {m.jour === aujourdhui ? "Aujourd'hui" : dateLongue(m.jour)} · {texteSejour(m.sejour as SejourCalendrier)}
                        {m.sejour.canal !== "direct" && m.sejour.type !== "blocage" ? "" : ` · ${libelleCanal(m.sejour.canal)}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ── Saisie et liens ── */}
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <section aria-labelledby="titre-saisie" className="rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-saisie" className="flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
                <CalendarDays aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
                Ajouter une réservation directe
              </h2>
              <p className="mt-2 mb-5 text-sm leading-relaxed text-fg-muted">
                Pour un séjour réservé hors plateforme, ou pour fermer des dates (travaux, usage personnel du propriétaire).
              </p>
              <FormulaireReservation logements={logements} aujourdhui={aujourdhui} />
            </section>

            <section id="liens" aria-labelledby="titre-liens" className="scroll-mt-24 rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-liens" className="flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
                <Link2 aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
                Liens de calendrier
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                Chaque annonce fournit un lien d&apos;export de son calendrier, à copier depuis Airbnb (Calendrier →
                Disponibilités → Synchroniser les calendriers) ou Booking (Tarifs et disponibilités → Synchroniser les
                calendriers). Collez-le ici : le site le relit chaque jour, et à chaque ouverture de cette page.
              </p>
              {sources.length > 0 && (
                <ul className="mt-5 divide-y divide-border border-y border-border">
                  {sources.map((source) => (
                    <li key={source.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm">
                      <span className="min-w-0">
                        <span className="block font-medium text-fg">
                          {nomLogement.get(source.logementId) ?? "Logement supprimé"} · {libelleCanal(source.plateforme)}
                        </span>
                        <span className="block truncate text-xs text-fg-muted">
                          {source.lien} ·{" "}
                          {source.derniereSynchronisation ? `lu ${ilYa(source.derniereSynchronisation)}` : "jamais lu"}
                        </span>
                        {source.derniereErreur && <span className="mt-1 block text-xs text-danger">{source.derniereErreur}</span>}
                      </span>
                      <BoutonRetirerSource id={source.id} />
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5">
                <FormulaireSource logements={logements} />
              </div>
            </section>
          </div>

          {/* ── Dans l'autre sens : le calendrier que le site publie ── */}
          <section aria-labelledby="titre-publies" className="mt-8 rounded-xl border border-border bg-surface p-6">
            <h2 id="titre-publies" className="flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
              <Share2 aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
              Fermer les dates sur Airbnb et Booking
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-fg-muted">
              Pour qu&apos;une réservation directe ou des dates fermées ici bloquent aussi les plateformes, donnez-leur le lien
              ci-dessous : sur Airbnb et sur Booking, dans « Synchroniser les calendriers », choisissez « Importer un
              calendrier » et collez-le. Elles le relisent toutes les quelques heures : entre-temps, les dates restent
              ouvertes chez elles. Le lien ne contient que des dates, jamais un nom ni un montant.
            </p>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {logements.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                  <span className="text-sm font-medium text-fg">{l.nom}</span>
                  <span className="flex flex-wrap items-start gap-2">
                    {l.jetonCalendrier && <CopierLien chemin={`/api/calendrier/${l.jetonCalendrier}.ics`} label="Copier le lien à donner" />}
                    <BoutonLienPublie logementId={l.id} existe={Boolean(l.jetonCalendrier)} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
