import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { Barres, Colonnes, Repartition } from "@/components/gestion/graphiques";
import { LIBELLE_CANAL, type Canal } from "@/lib/adapters/pms/types";
import { decalerMois, libelleMois } from "@/lib/calendrier";
import { dateLongue } from "@/lib/dates";
import { moyenne, SOURCES_AVIS, type ChiffresMois, type SourceAvis } from "@/lib/pilotage";
import { BoutonSupprimerAvis, FormulaireAvis } from "./actions-pilotage";

export type AvisAffiche = { id: string; logementId: string; source: string; note: number; noteProprete: number | null; commentaire: string | null; dateAvis: string };

const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const pourcent = (taux: number | null) => (taux === null ? "—" : `${Math.round(taux * 100)} %`);
const sur5 = (note: number | null) => (note === null ? "—" : `${note.toLocaleString("fr-FR", { minimumFractionDigits: 1 })} / 5`);
const moisCourt = (mois: string) => new Date(`${mois}-01T12:00:00Z`).toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" });

function Tuile({ libelle, valeur, note, alerte }: { libelle: string; valeur: string; note?: string; alerte?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <dt className="text-sm text-fg-muted">{libelle}</dt>
      <dd className="mt-2 font-display text-4xl leading-none font-semibold tracking-tight text-fg tabular-nums">{valeur}</dd>
      {note && <dd className={`mt-2 text-xs leading-relaxed ${alerte ? "text-warning" : "text-fg-muted"}`}>{note}</dd>}
    </div>
  );
}

/** Pilotage : occupation, revenus, avis (présentation seule : les données viennent de page.tsx). */
export function VuePilotage({
  mois,
  moisCourant,
  aujourdhui,
  logements,
  chiffres,
  annee,
  commission,
  aucunTaux,
  coutMenages,
  coutIncidents,
  avis,
  notesPrestataires,
}: {
  mois: string;
  moisCourant: string;
  aujourdhui: string;
  logements: { id: string; nom: string }[];
  chiffres: ChiffresMois;
  /** Les douze mois qui se terminent par `mois`. */
  annee: ChiffresMois[];
  commission: { commission: number; logementsSansTaux: number };
  /** Aucun propriétaire n'a de taux de commission renseigné. */
  aucunTaux: boolean;
  coutMenages: number;
  coutIncidents: number;
  avis: AvisAffiche[];
  notesPrestataires: { nom: string; moyenne: number | null; nombre: number }[];
}) {
  const nomLogement = new Map(logements.map((l) => [l.id, l.nom]));
  const lien = (m: string) => `/admin/pilotage?mois=${m}`;
  const titreMois = libelleMois(mois);
  const noteMoyenne = moyenne(avis.map((a) => a.note));
  const propreteMoyenne = moyenne(avis.map((a) => a.noteProprete));
  const revenusAnnee = annee.reduce((total, c) => total + c.revenus, 0);

  return (
    <div className={PAGE.large}>
      <EnTetePage surtitre="Pilotage" titre="Occupation et revenus">
        Calculé à partir du calendrier. Les revenus ne comptent que les séjours dont vous avez saisi le montant : Airbnb et
        Booking ne le transmettent pas.
      </EnTetePage>

      {/* ── Choix du mois ── */}
      <div className="mt-10 flex items-center gap-2">
        <Link href={lien(decalerMois(mois, -1))} aria-label="Mois précédent" className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-surface">
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </Link>
        <h2 className="min-w-44 text-center font-display text-2xl font-semibold tracking-tight">{titreMois}</h2>
        <Link href={lien(decalerMois(mois, 1))} aria-label="Mois suivant" className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-surface">
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </Link>
        {mois !== moisCourant && (
          <Link href="/admin/pilotage" className="ml-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            Ce mois-ci
          </Link>
        )}
      </div>

      {logements.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-border px-5 py-10 text-center text-fg-muted">
          Aucun logement pour l&apos;instant : les chiffres apparaîtront dès qu&apos;un logement et ses séjours seront enregistrés.
        </p>
      ) : (
        <>
          {chiffres.sansMontant > 0 && (
            <div role="note" className="mt-6 flex gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 text-sm text-fg">
              <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
              <p>
                <strong>
                  {chiffres.sansMontant} séjour{chiffres.sansMontant > 1 ? "s" : ""} de {titreMois.toLowerCase()} sans montant.
                </strong>{" "}
                Les revenus affichés sont donc incomplets. Ouvrez le séjour dans le{" "}
                <Link href={`/admin/calendrier?mois=${mois}`} className="text-accent underline">
                  calendrier
                </Link>{" "}
                pour saisir son montant.
              </p>
            </div>
          )}

          {/* ── Les chiffres du mois ── */}
          <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tuile libelle="Taux d'occupation" valeur={pourcent(chiffres.occupation)} note={`${chiffres.nuits} nuits réservées sur ${chiffres.nuitsDisponibles}`} />
            <Tuile libelle="Séjours commencés" valeur={String(chiffres.sejours)} note={chiffres.sejours > 0 ? `${(chiffres.nuits / Math.max(1, chiffres.sejours)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} nuits par séjour en moyenne` : undefined} />
            <Tuile
              libelle="Revenus des séjours"
              valeur={euros(chiffres.revenus)}
              note={chiffres.sansMontant > 0 ? `Incomplet : ${chiffres.sansMontant} séjour${chiffres.sansMontant > 1 ? "s" : ""} sans montant` : "Montants saisis, au prorata des nuits du mois"}
              alerte={chiffres.sansMontant > 0}
            />
            <Tuile
              libelle="Votre commission"
              valeur={aucunTaux ? "—" : euros(commission.commission)}
              note={
                aucunTaux
                  ? "Aucun taux de commission renseigné sur vos propriétaires"
                  : commission.logementsSansTaux > 0
                    ? `Hors ${commission.logementsSansTaux} logement${commission.logementsSansTaux > 1 ? "s" : ""} sans taux`
                    : "Taux de chaque propriétaire appliqué aux revenus"
              }
              alerte={!aucunTaux && commission.logementsSansTaux > 0}
            />
            <Tuile libelle="Ménages et interventions" valeur={euros(coutMenages)} note="Missions terminées dans le mois" />
            <Tuile libelle="Incidents" valeur={euros(coutIncidents)} note="Coûts réels des incidents déclarés dans le mois" />
            <Tuile libelle="Note des voyageurs" valeur={sur5(noteMoyenne)} note={avis.length > 0 ? `Sur ${avis.length} avis saisi${avis.length > 1 ? "s" : ""}` : "Aucun avis saisi"} />
            <Tuile libelle="Propreté" valeur={sur5(propreteMoyenne)} note="Note de propreté donnée par les voyageurs" />
          </dl>

          {/* ── Douze mois : deux graphiques séparés, une mesure chacun ── */}
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="titre-occupation" className="rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-occupation" className="font-display text-xl font-semibold tracking-tight">
                Taux d&apos;occupation, 12 mois
              </h2>
              <p className="mt-1 mb-8 text-sm text-fg-muted">Part des nuits réservées, tous logements confondus.</p>
              <Colonnes
                titre="Taux d'occupation par mois"
                colonne="Mois"
                maximum={1}
                repereHaut="100 %"
                surligne={moisCourt(mois)}
                points={annee.map((c) => ({ libelle: moisCourt(c.mois), valeur: c.occupation ?? 0, texte: pourcent(c.occupation) }))}
              />
            </section>
            <section aria-labelledby="titre-revenus" className="rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-revenus" className="font-display text-xl font-semibold tracking-tight">
                Revenus des séjours, 12 mois
              </h2>
              <p className="mt-1 mb-8 text-sm text-fg-muted">{revenusAnnee > 0 ? `${euros(revenusAnnee)} sur la période, montants saisis seulement.` : "Aucun montant saisi sur la période."}</p>
              <Colonnes titre="Revenus des séjours par mois" colonne="Mois" surligne={moisCourt(mois)} points={annee.map((c) => ({ libelle: moisCourt(c.mois), valeur: c.revenus, texte: euros(c.revenus) }))} />
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="titre-logements" className="rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-logements" className="font-display text-xl font-semibold tracking-tight">
                Occupation par logement
              </h2>
              <p className="mt-1 mb-6 text-sm text-fg-muted">{titreMois}.</p>
              <Barres
                titre={`Taux d'occupation par logement, ${titreMois}`}
                colonne="Logement"
                maximum={1}
                points={logements.map((l) => {
                  const taux = (chiffres.parLogement[l.id]?.nuits ?? 0) / Math.max(1, chiffres.nuitsDisponibles / logements.length);
                  return { libelle: l.nom, valeur: taux, texte: pourcent(taux) };
                })}
              />
            </section>
            <section aria-labelledby="titre-canaux" className="rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-canaux" className="font-display text-xl font-semibold tracking-tight">
                Revenus par canal
              </h2>
              <p className="mt-1 mb-6 text-sm text-fg-muted">{titreMois}, montants saisis seulement.</p>
              {chiffres.revenus > 0 ? (
                <Repartition
                  titre={`Revenus par canal, ${titreMois}`}
                  parts={(["booking", "airbnb", "direct"] as const).map((canal) => ({
                    cle: canal,
                    libelle: LIBELLE_CANAL[canal as Canal],
                    valeur: chiffres.parCanal[canal] ?? 0,
                    texte: euros(chiffres.parCanal[canal] ?? 0),
                  }))}
                />
              ) : (
                <p className="text-sm text-fg-muted">Aucun montant saisi pour ce mois.</p>
              )}
            </section>
          </div>

          {/* ── Avis ── */}
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <section aria-labelledby="titre-avis">
              <TitreSection id="titre-avis" compte={avis.length}>
                Avis des voyageurs
              </TitreSection>
              {avis.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm text-fg-muted">
                  Aucun avis saisi. Airbnb et Booking ne les transmettent pas : recopiez-les ici pour suivre vos notes.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {avis.slice(0, 12).map((a) => (
                    <li key={a.id} className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
                      <span className="flex h-11 shrink-0 items-center gap-1 rounded-md bg-accent/15 px-2.5 font-display text-lg font-semibold text-accent tabular-nums">
                        <Star aria-hidden="true" className="h-4 w-4 fill-current" />
                        {a.note.toLocaleString("fr-FR", { minimumFractionDigits: 1 })}
                        <span className="sr-only"> sur 5</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-fg">
                          {nomLogement.get(a.logementId) ?? "Logement"} · {SOURCES_AVIS[a.source as SourceAvis] ?? a.source}
                        </span>
                        <span className="block text-xs text-fg-muted">
                          {dateLongue(a.dateAvis)}
                          {a.noteProprete !== null && <> · propreté {a.noteProprete.toLocaleString("fr-FR", { minimumFractionDigits: 1 })} / 5</>}
                        </span>
                        {/* Texte du voyageur, recopié par le Gérant : affiché tel quel, comme une donnée. */}
                        {a.commentaire && <span className="mt-2 block text-sm leading-relaxed whitespace-pre-wrap text-fg-muted">{a.commentaire}</span>}
                      </span>
                      <BoutonSupprimerAvis id={a.id} />
                    </li>
                  ))}
                </ul>
              )}
              {notesPrestataires.length > 0 && (
                <div className="mt-8">
                  <TitreSection id="titre-notes-menage">Vos notes de ménage, par prestataire</TitreSection>
                  <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
                    {notesPrestataires.map((p) => (
                      <li key={p.nom} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                        <span className="text-fg">{p.nom}</span>
                        <span className="text-fg tabular-nums">
                          {sur5(p.moyenne)} <span className="text-fg-muted">· {p.nombre} ménage{p.nombre > 1 ? "s" : ""} noté{p.nombre > 1 ? "s" : ""}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
            <section aria-labelledby="titre-saisie-avis" className="self-start rounded-xl border border-border bg-surface p-6">
              <h2 id="titre-saisie-avis" className="font-display text-xl font-semibold tracking-tight">
                Saisir un avis
              </h2>
              <p className="mt-2 mb-5 text-sm leading-relaxed text-fg-muted">Une note Booking est sur 10 : divisez-la par deux.</p>
              <FormulaireAvis logements={logements} aujourdhui={aujourdhui} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
