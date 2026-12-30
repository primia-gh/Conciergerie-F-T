import { Mail, Phone, Users } from "lucide-react";
import { EnTetePage, LienRetour, PAGE, TitreSection } from "@/components/espace/en-tete";
import { EtatVide } from "@/components/espace/etat-vide";
import { Badge } from "@/components/ui/badge";
import { dateLongue } from "@/lib/dates";
import { bilanPrestataires } from "@/lib/menages";
import { CopierLien } from "../../fiches/_components/copier-lien";
import { BoutonAction, ChoixPrestataire, FormulairePrestataire } from "../actions-menages";
import { euros, type LogementMenage, type Mission, type PrestataireMenage } from "../donnees";

/** Prestataires, logements attitrés et paiements (présentation seule). */
export function VueEquipe({
  logements,
  prestataires,
  terminees,
}: {
  logements: LogementMenage[];
  prestataires: PrestataireMenage[];
  terminees: Mission[];
}) {
  const bilan = bilanPrestataires(terminees.map((m) => ({ prestataireId: m.prestataireId, statut: m.statut, montant: m.montant, payeLe: m.payeLe })));
  const nomLogement = new Map(logements.map((l) => [l.id, l.nom]));
  const nomPrestataire = new Map(prestataires.map((p) => [p.id, p.nom]));
  const actifs = prestataires.filter((p) => p.actif).map((p) => ({ id: p.id, nom: p.nom }));
  const aPayer = terminees.filter((m) => !m.payeLe && m.prestataireId);
  const totalDu = aPayer.reduce((somme, m) => somme + (m.montant ?? 0), 0);

  return (
    <div className={PAGE.large}>
      <LienRetour href="/admin/menages">Ménages</LienRetour>
      <EnTetePage surtitre="Ménages et équipes" titre="Équipe et paiements">
        Vos prestataires, leur lien personnel pour suivre leurs missions, et ce qui leur est dû.
      </EnTetePage>

      {/* ── Prestataires ── */}
      <section aria-labelledby="titre-prestataires" className="mt-10">
        <TitreSection id="titre-prestataires" compte={prestataires.length}>
          Prestataires
        </TitreSection>
        {prestataires.length === 0 ? (
          <EtatVide icone={Users} titre="Aucun prestataire pour l'instant" className="mt-4">
            Ajoutez votre premier prestataire avec le formulaire ci-dessous.
          </EtatVide>
        ) : (
          <ul className="mt-4 grid gap-4 lg:grid-cols-2">
            {prestataires.map((p) => {
              const b = bilan.get(p.id);
              return (
                <li key={p.id} className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold tracking-tight text-fg">{p.nom}</p>
                      <p className="mt-1 text-sm text-fg-muted">
                        {p.metier}
                        {p.zone && <> · {p.zone}</>}
                        {p.tarif !== null && (
                          <>
                            {" "}
                            · {euros(p.tarif)} {p.modeTarif === "horaire" ? "de l'heure" : "par mission"}
                          </>
                        )}
                      </p>
                    </div>
                    <Badge variant={p.actif ? "success" : "neutral"}>{p.actif ? "Actif" : "Désactivé"}</Badge>
                  </div>
                  {(p.telephone || p.email) && (
                    <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      {p.telephone && (
                        <a href={`tel:${p.telephone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 text-accent hover:underline">
                          <Phone aria-hidden="true" className="h-4 w-4" /> {p.telephone}
                        </a>
                      )}
                      {p.email && (
                        <a href={`mailto:${p.email}`} className="inline-flex min-h-11 items-center gap-2 text-accent hover:underline">
                          <Mail aria-hidden="true" className="h-4 w-4" /> {p.email}
                        </a>
                      )}
                    </p>
                  )}
                  <dl className="grid grid-cols-3 gap-3 rounded-lg bg-bg-subtle p-4 text-sm">
                    <div>
                      <dt className="text-xs text-fg-muted">Missions terminées</dt>
                      <dd className="mt-1 font-display text-xl text-fg">{b?.terminees ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg-muted">Total</dt>
                      <dd className="mt-1 font-display text-xl text-fg">{euros(b?.total ?? 0)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg-muted">Reste à payer</dt>
                      <dd className="mt-1 font-display text-xl text-accent">{euros(b?.restantDu ?? 0)}</dd>
                    </div>
                  </dl>
                  {b && b.sansMontant > 0 && (
                    <p className="text-xs text-warning">
                      {b.sansMontant} mission{b.sansMontant > 1 ? "s" : ""} terminée{b.sansMontant > 1 ? "s" : ""} sans montant : non comptée{b.sansMontant > 1 ? "s" : ""} dans le total.
                    </p>
                  )}
                  <div className="flex flex-wrap items-start gap-2">
                    {p.jeton && p.actif && <CopierLien chemin={`/equipe/${p.jeton}`} label="Copier son lien personnel" />}
                    <BoutonAction action={{ type: "lien", id: p.id }} variante="ghost" confirmer="Oui, remplacer le lien">
                      Renouveler le lien
                    </BoutonAction>
                    <BoutonAction action={{ type: "actif", id: p.id, actif: !p.actif }} variante="ghost" confirmer={p.actif ? "Oui, désactiver" : undefined}>
                      {p.actif ? "Désactiver" : "Réactiver"}
                    </BoutonAction>
                  </div>
                  <details className="border-t border-border pt-3">
                    <summary className="flex min-h-11 cursor-pointer items-center text-sm text-accent">Modifier la fiche</summary>
                    <div className="mt-3">
                      <FormulairePrestataire prestataire={p} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-fg-muted">
          Le lien personnel ouvre, sans mot de passe, la liste des missions du prestataire : il peut les confirmer, les
          déclarer terminées et signaler un problème. Il n&apos;y voit que l&apos;adresse et les consignes, jamais un code
          d&apos;accès. Envoyez-le seulement à la personne concernée ; « Renouveler le lien » coupe l&apos;ancien.
        </p>
      </section>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        {/* ── Ajouter un prestataire ── */}
        <section aria-labelledby="titre-ajout-prestataire" className="rounded-xl border border-border bg-surface p-6">
          <h2 id="titre-ajout-prestataire" className="mb-5 font-display text-xl font-semibold tracking-tight">
            Ajouter un prestataire
          </h2>
          <FormulairePrestataire />
        </section>

        {/* ── Prestataire attitré de chaque logement ── */}
        <section aria-labelledby="titre-attitres" className="rounded-xl border border-border bg-surface p-6">
          <h2 id="titre-attitres" className="font-display text-xl font-semibold tracking-tight">
            Prestataires par logement
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            L&apos;attitré reçoit d&apos;office les prochains ménages du logement. Le remplaçant vous est proposé, en un clic, quand l&apos;attitré n&apos;a pas confirmé à deux jours de la mission. Vous pouvez toujours changer mission par mission.
          </p>
          {logements.length === 0 ? (
            <p className="mt-5 text-sm text-fg-muted">Aucun logement pour l&apos;instant.</p>
          ) : (
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {logements.map((l) => (
                <li key={l.id} className="flex flex-col gap-3 py-3">
                  <span className="text-sm font-medium text-fg">{l.nom}</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-xs text-fg-muted">
                      Attitré
                      <ChoixPrestataire cible="logement" id={l.id} valeur={l.prestataireMenageId} prestataires={actifs} libelle={`Prestataire attitré de ${l.nom}`} vide="Aucun" />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-fg-muted">
                      Remplaçant
                      <ChoixPrestataire
                        cible="remplacant"
                        id={l.id}
                        valeur={l.prestataireRemplacantId}
                        prestataires={actifs.filter((p) => p.id !== l.prestataireMenageId)}
                        libelle={`Prestataire remplaçant de ${l.nom}`}
                        vide="Aucun"
                      />
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ── Missions terminées à payer ── */}
      <section aria-labelledby="titre-a-payer" className="mt-12">
        <TitreSection id="titre-a-payer" compte={aPayer.length}>
          Missions à payer{aPayer.length > 0 ? ` · ${euros(totalDu)}` : ""}
        </TitreSection>
        {aPayer.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm text-fg-muted">
            Aucune mission terminée en attente de paiement.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
            {aPayer.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm sm:px-5">
                <span className="text-fg">
                  {dateLongue(m.date)} · {nomLogement.get(m.logementId) ?? "Logement"} · {m.prestataireId ? nomPrestataire.get(m.prestataireId) : ""}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-fg-muted">{m.montant !== null ? euros(m.montant) : "Montant à préciser"}</span>
                  <BoutonAction action={{ type: "payee", id: m.id, payee: true }}>Marquer payé</BoutonAction>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
