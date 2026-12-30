import Link from "next/link";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Home, ListChecks, Repeat, Sparkles, Users, Wrench } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { EtatVide } from "@/components/espace/etat-vide";
import { Galerie, type PhotoGalerie } from "@/components/gestion/galerie";
import { Badge } from "@/components/ui/badge";
import { ajouterJours } from "@/lib/calendrier";
import { dateLongue } from "@/lib/dates";
import { LIBELLE_STATUT, LIBELLE_TYPE, missionsNonConfirmees, rotationsDuJour, type ReservationPourMenage, type StatutMission } from "@/lib/menages";
import { cn } from "@/lib/utils";
import { BoutonAction, BoutonRemplacant, ChoixPrestataire, FormulaireMission, FormulaireNouvelleMission, NoteMenage } from "./actions-menages";
import { euros, type LogementMenage, type Mission, type PrestataireMenage } from "./donnees";

const VARIANTE_STATUT: Record<string, "neutral" | "accent" | "success" | "warning" | "danger"> = {
  planifie: "warning",
  confirme: "accent",
  termine: "success",
  annule: "neutral",
};

function BadgeStatut({ mission, aujourdhui }: { mission: Mission; aujourdhui: string }) {
  const ouverte = mission.statut === "planifie" || mission.statut === "confirme";
  if (ouverte && mission.date < aujourdhui) return <Badge variant="danger">En retard</Badge>;
  if (ouverte && !mission.prestataireId) return <Badge variant="danger">À attribuer</Badge>;
  return <Badge variant={VARIANTE_STATUT[mission.statut] ?? "neutral"}>{LIBELLE_STATUT[mission.statut as StatutMission] ?? mission.statut}</Badge>;
}

/** Ménages et interventions du Gérant (présentation seule : les données viennent de page.tsx). */
export function VueMenages({
  aujourdhui,
  logements,
  prestataires,
  missions,
  reservations,
  photos = {},
}: {
  /** Photos de fin de mission, par identifiant de mission. */
  photos?: Record<string, PhotoGalerie[]>;
  aujourdhui: string;
  logements: LogementMenage[];
  prestataires: PrestataireMenage[];
  missions: Mission[];
  reservations: ReservationPourMenage[];
}) {
  const demain = ajouterJours(aujourdhui, 1);
  const nomLogement = new Map(logements.map((l) => [l.id, l.nom]));
  const nomPrestataire = new Map(prestataires.map((p) => [p.id, p.nom]));
  const actifs = prestataires.filter((p) => p.actif).map((p) => ({ id: p.id, nom: p.nom }));
  // Missions attribuées mais pas confirmées à deux jours ou moins : à relancer, ou à confier au remplaçant.
  const nonConfirmees = new Set(missionsNonConfirmees(missions, aujourdhui).map((m) => m.id));
  const remplacantDe = new Map(
    logements.flatMap((l) => {
      const p = actifs.find((x) => x.id === l.prestataireRemplacantId);
      return p ? [[l.id, p] as const] : [];
    }),
  );
  const ouvertes = missions.filter((m) => m.statut === "planifie" || m.statut === "confirme");
  const aAttribuer = ouvertes.filter((m) => !m.prestataireId && m.date >= aujourdhui);
  const enRetard = ouvertes.filter((m) => m.date < aujourdhui);
  const aVenir = ouvertes.filter((m) => m.date >= aujourdhui);
  const recentes = missions.filter((m) => m.statut === "termine").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  // Une arrivée le jour d'une mission : le ménage doit être fini avant.
  const arrivees = new Set(reservations.filter((r) => r.type === "reservation").map((r) => `${r.logementId}|${r.dateArrivee}`));
  const parJour = new Map<string, Mission[]>();
  for (const m of [...enRetard, ...aVenir]) parJour.set(m.date, [...(parJour.get(m.date) ?? []), m]);

  return (
    <div className={PAGE.large}>
      <EnTetePage
        surtitre="Ménages et équipes"
        titre="Ménages"
        actions={
          <>
            <Link
              href="/admin/menages/recurrentes"
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-border bg-surface px-5 text-sm font-medium text-fg transition-colors hover:bg-bg-subtle"
            >
              <Repeat aria-hidden="true" className="h-4 w-4" />
              Tâches récurrentes
            </Link>
            <Link
              href="/admin/menages/equipe"
              className="inline-flex h-11 items-center gap-2 rounded-sm border border-border bg-surface px-5 text-sm font-medium text-fg transition-colors hover:bg-bg-subtle"
            >
              <Users aria-hidden="true" className="h-4 w-4" />
              Équipe et paiements
            </Link>
          </>
        }
      >
        Un ménage est créé d&apos;office à chaque départ de voyageurs, et attribué au prestataire attitré du logement.
      </EnTetePage>

      {(aAttribuer.length > 0 || enRetard.length > 0) && (
        <div role="alert" className="mt-8 flex gap-3 rounded-lg border border-danger/60 bg-danger/10 p-5 text-sm text-fg">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-danger" strokeWidth={1.5} />
          <p>
            {aAttribuer.length > 0 && (
              <>
                <strong>
                  {aAttribuer.length} mission{aAttribuer.length > 1 ? "s" : ""} sans prestataire.
                </strong>{" "}
              </>
            )}
            {enRetard.length > 0 && (
              <>
                <strong>
                  {enRetard.length} mission{enRetard.length > 1 ? "s" : ""} passée{enRetard.length > 1 ? "s" : ""} non terminée{enRetard.length > 1 ? "s" : ""}.
                </strong>{" "}
              </>
            )}
            Elles sont en tête de la liste ci-dessous.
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
          Les ménages se rattachent à un logement. Créez d&apos;abord vos logements.
        </EtatVide>
      ) : (
        <>
          {/* ── Rotations d'aujourd'hui et de demain ── */}
          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {(
              [
                ["Aujourd'hui", aujourdhui],
                ["Demain", demain],
              ] as const
            ).map(([libelle, jour]) => {
              const rotations = rotationsDuJour(reservations, jour);
              return (
                <section key={jour} aria-labelledby={`rotations-${jour}`}>
                  <TitreSection id={`rotations-${jour}`} compte={rotations.length}>
                    {libelle} · {dateLongue(jour)}
                  </TitreSection>
                  {rotations.length === 0 ? (
                    <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-6 text-sm text-fg-muted">Ni départ ni arrivée.</p>
                  ) : (
                    <ul className="mt-4 flex flex-col gap-3">
                      {rotations.map((rotation) => {
                        const mission = missions.find((m) => m.logementId === rotation.logementId && m.date === jour && m.statut !== "annule" && m.type === "menage");
                        return (
                          <li
                            key={rotation.logementId}
                            className={cn("rounded-lg border bg-surface p-4", rotation.depart && rotation.arrivee ? "border-accent/60" : "border-border")}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium text-fg">{nomLogement.get(rotation.logementId) ?? "Logement"}</span>
                              <span className="flex flex-wrap gap-1.5">
                                {rotation.depart && (
                                  <Badge variant="accent">
                                    <ArrowUpRight aria-hidden="true" className="h-3 w-3" /> Départ
                                  </Badge>
                                )}
                                {rotation.arrivee && (
                                  <Badge variant="success">
                                    <ArrowDownLeft aria-hidden="true" className="h-3 w-3" /> Arrivée
                                  </Badge>
                                )}
                              </span>
                            </div>
                            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
                              {mission ? (
                                <>
                                  <Sparkles aria-hidden="true" className="h-4 w-4 text-accent" strokeWidth={1.5} />
                                  {mission.prestataireId ? nomPrestataire.get(mission.prestataireId) : "Personne"}
                                  <BadgeStatut mission={mission} aujourdhui={aujourdhui} />
                                </>
                              ) : rotation.depart ? (
                                <span className="text-danger">Aucun ménage prévu après ce départ.</span>
                              ) : (
                                "Arrivée seule : pas de ménage ce jour-là."
                              )}
                            </p>
                            {rotation.depart && rotation.arrivee && (
                              <p className="mt-2 text-xs text-accent">Enchaînement : le ménage doit être fini avant l&apos;arrivée.</p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          {/* ── Missions à venir, jour par jour ── */}
          <section aria-labelledby="titre-missions" className="mt-12">
            <TitreSection id="titre-missions" compte={enRetard.length + aVenir.length}>
              Missions à faire, 3 prochaines semaines
            </TitreSection>
            {parJour.size === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm text-fg-muted">
                Aucune mission prévue. Elles apparaîtront ici dès qu&apos;un séjour sera enregistré dans le calendrier.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-6">
                {[...parJour.entries()].map(([jour, duJour]) => (
                  <div key={jour}>
                    <h3 className={cn("mb-2 text-sm font-medium", jour < aujourdhui ? "text-danger" : "text-fg")}>
                      {jour === aujourdhui ? "Aujourd'hui" : jour === demain ? "Demain" : dateLongue(jour)}
                    </h3>
                    <ul className="flex flex-col gap-3">
                      {duJour.map((mission) => (
                        <li key={mission.id} className="rounded-lg border border-border bg-surface p-4 sm:p-5">
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
                                {mission.type === "intervention" ? (
                                  <Wrench aria-hidden="true" className="h-4 w-4 text-accent" strokeWidth={1.5} />
                                ) : (
                                  <Sparkles aria-hidden="true" className="h-4 w-4 text-accent" strokeWidth={1.5} />
                                )}
                                {LIBELLE_TYPE[mission.type] ?? mission.type} · {nomLogement.get(mission.logementId) ?? "Logement"}
                                <BadgeStatut mission={mission} aujourdhui={aujourdhui} />
                              </p>
                              <p className="mt-1 text-xs text-fg-muted">
                                {mission.montant !== null ? euros(mission.montant) : "Montant à préciser"}
                                {arrivees.has(`${mission.logementId}|${mission.date}`) && <span className="text-accent"> · Arrivée de voyageurs le même jour</span>}
                                {mission.note && <> · {mission.note}</>}
                              </p>
                              {nonConfirmees.has(mission.id) && (
                                <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-warning">
                                  Pas encore confirmée par {nomPrestataire.get(mission.prestataireId ?? "") ?? "le prestataire"}.
                                  {(() => {
                                    const remplacant = remplacantDe.get(mission.logementId);
                                    return remplacant && remplacant.id !== mission.prestataireId ? <BoutonRemplacant missionId={mission.id} nom={remplacant.nom} /> : null;
                                  })()}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <ChoixPrestataire
                                cible="mission"
                                id={mission.id}
                                valeur={mission.prestataireId}
                                prestataires={actifs}
                                libelle={`Prestataire de la mission du ${dateLongue(mission.date)}, ${nomLogement.get(mission.logementId) ?? ""}`}
                                vide="À attribuer"
                              />
                              <BoutonAction action={{ type: "statut", id: mission.id, statut: "termine" }}>Terminé</BoutonAction>
                              <BoutonAction action={{ type: "statut", id: mission.id, statut: "annule" }} variante="ghost" confirmer="Oui, annuler">
                                Annuler
                              </BoutonAction>
                            </div>
                          </div>
                          <details className="mt-3 border-t border-border pt-3">
                            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-accent">Montant et consignes</summary>
                            <div className="mt-2">
                              <FormulaireMission id={mission.id} montant={mission.montant} note={mission.note} />
                            </div>
                          </details>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ── Dernières missions terminées ── */}
          {recentes.length > 0 && (
            <section aria-labelledby="titre-recentes" className="mt-12">
              <TitreSection id="titre-recentes">Terminées récemment</TitreSection>
              <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
                {recentes.map((mission) => (
                  <li key={mission.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm sm:px-5">
                    <span className="min-w-0">
                      <span className="block text-fg">
                        {dateLongue(mission.date)} · {nomLogement.get(mission.logementId) ?? "Logement"} ·{" "}
                        {mission.prestataireId ? nomPrestataire.get(mission.prestataireId) : "sans prestataire"}
                      </span>
                      {mission.anomalie && (
                        <span className="mt-1 flex items-start gap-1.5 text-xs text-warning">
                          <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          Signalé : {mission.anomalie}
                        </span>
                      )}
                      {mission.pointsFaits.length > 0 && (
                        <details className="mt-1 text-xs text-fg-muted">
                          <summary className="flex min-h-8 cursor-pointer items-center gap-1.5">
                            <ListChecks aria-hidden="true" className="h-3.5 w-3.5" />
                            Check-list : {mission.pointsFaits.length} point{mission.pointsFaits.length > 1 ? "s" : ""} coché{mission.pointsFaits.length > 1 ? "s" : ""} par le prestataire
                          </summary>
                          <ul className="mt-1 flex flex-col gap-1 pl-5">
                            {mission.pointsFaits.map((point) => (
                              <li key={point} className="list-disc">
                                {point}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                      <Galerie photos={photos[mission.id] ?? []} description="Photo de fin de ménage" className="mt-2 grid w-full max-w-md grid-cols-6 gap-1.5" />
                    </span>
                    <span className="flex flex-wrap items-center gap-3">
                      {mission.type === "menage" && <NoteMenage id={mission.id} note={mission.noteQualite} />}
                      {mission.montant !== null && <span className="text-fg-muted">{euros(mission.montant)}</span>}
                      {mission.payeLe ? <Badge variant="success">Payé</Badge> : <Badge variant="neutral">À payer</Badge>}
                      <BoutonAction action={{ type: "statut", id: mission.id, statut: "planifie" }} variante="ghost">
                        Rouvrir
                      </BoutonAction>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ── Ajouter une mission à la main ── */}
          <section aria-labelledby="titre-ajout" className="mt-12 rounded-xl border border-border bg-surface p-6">
            <h2 id="titre-ajout" className="font-display text-xl font-semibold tracking-tight">
              Ajouter une mission
            </h2>
            <p className="mt-2 mb-5 text-sm leading-relaxed text-fg-muted">
              Pour un ménage hors séjour (avant une mise en location, après des travaux) ou une intervention : réparation,
              livraison de linge, contrôle.
            </p>
            <FormulaireNouvelleMission logements={logements} prestataires={actifs} />
          </section>
        </>
      )}
    </div>
  );
}
