import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarX2,
  Check,
  CircleAlert,
  FileEdit,
  FileText,
  Hourglass,
  Inbox,
  Package,
  Sparkles,
  UserPlus,
  UserX,
  Wrench,
} from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { CarteMessage } from "@/components/gestion/carte-message";
import type { MessagePret } from "@/server/gestion/messages-lecture";
import { NIVEAU_AUTONOMIE, libelleTache } from "@/components/espace/libelles";
import { Badge } from "@/components/ui/badge";
import { LIBELLE_CANAL, type Canal } from "@/lib/adapters/pms/types";
import { dateLongue } from "@/lib/dates";
import { LIBELLE_STATUT, type StatutMission } from "@/lib/menages";
import { cn } from "@/lib/utils";

export type MouvementDuJour = { sens: "arrivee" | "depart"; logement: string; qui: string | null; canal: string | null };
export type MissionDuJour = { id: string; type: string; statut: string; logement: string; prestataire: string | null };

export type DonneesGerant = {
  prenom: string | null;
  /** Messages aux voyageurs à envoyer maintenant, prêts à copier. */
  messages: MessagePret[];
  aujourdhui: string;
  demain: string;
  aTraiter: {
    conflits: number;
    sansPrestataire: number;
    enRetard: number;
    nonConfirmees: number;
    nuitsIsolees: number;
    enchainements: number;
    incidents: number;
    incidentsGraves: number;
    stocks: number;
    escalades: number;
    escaladesUrgentes: number;
    brouillons: number;
    prospects: number;
  };
  calendriersEnErreur: number;
  /** Tâches de l'assistant qui ne sont pas au niveau « Propose ». */
  reglesAutonomes: { tache: string; niveau: string }[];
  /** Aujourd'hui, puis demain. */
  jours: { jour: string; mouvements: MouvementDuJour[]; missions: MissionDuJour[] }[];
  /** Mois dernier à facturer, s'il a des séjours et aucun document émis. */
  facturation: { mois: string; libelle: string; sejours: number } | null;
  /** Étapes de mise en route déjà faites. */
  demarrage: { logement: boolean; calendrier: boolean; prestataire: boolean; taux: boolean; mentions: boolean };
  logements: number;
  logementsActifs: number;
};

function CarteATraiter({
  href,
  icone: Icone,
  valeur,
  libelle,
  detail,
  urgent,
}: {
  href: string;
  icone: typeof Inbox;
  valeur: number;
  libelle: string;
  detail?: string;
  urgent?: boolean;
}) {
  const vide = valeur === 0;
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-4 rounded-lg border p-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        urgent ? "border-danger/60 bg-danger/5 hover:bg-danger/10" : vide ? "border-border hover:bg-surface" : "border-accent/60 bg-surface hover:bg-surface-raised",
      )}
    >
      <span className="flex items-center justify-between">
        <Icone aria-hidden="true" className={cn("h-5 w-5", urgent ? "text-danger" : vide ? "text-fg-faint" : "text-accent")} strokeWidth={1.5} />
        <ArrowRight
          aria-hidden="true"
          className="h-4 w-4 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transition-none"
        />
      </span>
      <span>
        <span className={cn("block font-display text-4xl leading-none", vide ? "text-fg-muted" : "text-fg")}>{valeur}</span>
        <span className="mt-2 block text-sm text-fg">{libelle}</span>
        {detail && <span className={cn("mt-1 block text-xs", urgent ? "text-danger" : "text-fg-muted")}>{detail}</span>}
      </span>
    </Link>
  );
}

const ETAPES: { cle: keyof DonneesGerant["demarrage"]; libelle: string; href: string }[] = [
  { cle: "logement", libelle: "Créer votre premier logement", href: "/admin/fiches#logements" },
  { cle: "calendrier", libelle: "Coller le lien de calendrier d'une annonce Airbnb ou Booking", href: "/admin/calendrier#liens" },
  { cle: "prestataire", libelle: "Ajouter un prestataire de ménage", href: "/admin/menages/equipe" },
  { cle: "taux", libelle: "Renseigner le taux de commission de chaque propriétaire", href: "/admin/facturation/reglages" },
  { cle: "mentions", libelle: "Saisir vos mentions légales, pour pouvoir émettre des factures", href: "/admin/facturation/reglages" },
];

/** « Aujourd'hui » : l'accueil du Gérant (présentation seule). */
export function VueGerant({ d }: { d: DonneesGerant }) {
  const t = d.aTraiter;
  const total = t.conflits + t.sansPrestataire + t.enRetard + t.nonConfirmees + t.incidents + t.stocks + t.escalades + t.brouillons + t.prospects;
  const restantes = ETAPES.filter((e) => !d.demarrage[e.cle]);

  return (
    <div className={PAGE.large}>
      <EnTetePage surtitre={dateLongue(d.aujourdhui)} titre={`Bonjour ${d.prenom ?? ""}`}>
        {total === 0 ? "Rien ne vous attend pour le moment." : "Voici ce qui vous attend."}
      </EnTetePage>

      {/* ── Mise en route : disparaît une fois les cinq étapes faites ── */}
      {restantes.length > 0 && (
        <section aria-labelledby="titre-demarrage" className="mt-8 rounded-xl border border-accent/50 bg-surface p-6">
          <h2 id="titre-demarrage" className="font-display text-xl font-semibold tracking-tight">
            Mise en route · {ETAPES.length - restantes.length} étape{ETAPES.length - restantes.length > 1 ? "s" : ""} sur {ETAPES.length}
          </h2>
          <ol className="mt-4 flex flex-col gap-1">
            {ETAPES.map((etape) => {
              const faite = d.demarrage[etape.cle];
              return (
                <li key={etape.cle}>
                  {faite ? (
                    <span className="flex min-h-11 items-center gap-3 text-sm text-fg-muted line-through decoration-fg-faint">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/20 text-success">
                        <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                      {etape.libelle}
                      <span className="sr-only"> (fait)</span>
                    </span>
                  ) : (
                    <Link href={etape.href} className="group flex min-h-11 items-center gap-3 text-sm text-fg hover:text-accent">
                      <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full border border-fg-faint" />
                      {etape.libelle}
                      <ArrowRight aria-hidden="true" className="h-4 w-4 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transition-none" />
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {d.reglesAutonomes.length > 0 && (
        <div role="note" className="mt-6 flex flex-col gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex gap-3 text-sm text-fg">
            <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
            <span>
              {d.reglesAutonomes.length === 1 ? "Une tâche de l'assistant peut agir sans votre clic : " : `${d.reglesAutonomes.length} tâches de l'assistant peuvent agir sans votre clic : `}
              {d.reglesAutonomes.map((r) => `« ${libelleTache(r.tache)} » (${NIVEAU_AUTONOMIE[r.niveau]?.libelle ?? r.niveau})`).join(", ")}.
            </span>
          </p>
          <Link href="/admin/ft/regles" className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-accent">
            Voir les réglages
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      )}
      {d.calendriersEnErreur > 0 && (
        <p role="note" className="mt-4 flex gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 text-sm text-fg">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
          <span>
            {d.calendriersEnErreur === 1 ? "Un calendrier n'a pas pu être lu" : `${d.calendriersEnErreur} calendriers n'ont pas pu être lus`} : les dates affichées ne sont peut-être plus à jour.{" "}
            <Link href="/admin/calendrier#liens" className="text-accent underline">
              Voir les liens
            </Link>
          </span>
        </p>
      )}

      {/* ── Messages aux voyageurs dus maintenant ── */}
      {d.messages.length > 0 && (
        <section aria-labelledby="titre-messages" className="mt-10">
          <TitreSection id="titre-messages" compte={d.messages.length}>
            Messages à envoyer
          </TitreSection>
          <p className="mt-2 text-sm text-fg-muted">
            Copiez le message dans Airbnb ou Booking, puis marquez-le envoyé.{" "}
            <Link href="/admin/messages" className="underline underline-offset-4 hover:text-fg">
              Modifier les modèles
            </Link>
          </p>
          <ul className="mt-4 grid gap-4 lg:grid-cols-2">
            {d.messages.map((m) => (
              <li key={`${m.sejourId}-${m.modeleId}`} className="min-w-0">
                <CarteMessage message={m} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── À traiter ── */}
      <section aria-labelledby="a-traiter" className="mt-10">
        <TitreSection id="a-traiter" compte={total}>
          À traiter
        </TitreSection>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <CarteATraiter href="/admin/calendrier" icone={CircleAlert} valeur={t.conflits} libelle="Séjours en conflit" detail="Double réservation à vérifier" urgent={t.conflits > 0} />
          <CarteATraiter href="/admin/menages" icone={UserX} valeur={t.sansPrestataire} libelle="Missions sans prestataire" detail="Trois prochaines semaines" urgent={t.sansPrestataire > 0} />
          <CarteATraiter href="/admin/menages" icone={Sparkles} valeur={t.enRetard} libelle="Missions en retard" detail="Date passée, non terminées" urgent={t.enRetard > 0} />
          <CarteATraiter href="/admin/menages" icone={Hourglass} valeur={t.nonConfirmees} libelle="Missions non confirmées" detail="À deux jours ou moins" urgent={t.nonConfirmees > 0} />
          <CarteATraiter
            href="/admin/incidents"
            icone={Wrench}
            valeur={t.incidents}
            libelle="Incidents en cours"
            detail={t.incidentsGraves > 0 ? `dont ${t.incidentsGraves} de gravité haute` : "Pannes, dégâts, signalements"}
            urgent={t.incidentsGraves > 0}
          />
          <CarteATraiter href="/admin/stocks" icone={Package} valeur={t.stocks} libelle="Articles à réapprovisionner" detail="Stocks sous leur seuil" />
          <CarteATraiter
            href="/admin/boite"
            icone={Inbox}
            valeur={t.escalades}
            libelle="Messages à traiter par vous"
            detail={t.escaladesUrgentes > 0 ? `dont ${t.escaladesUrgentes} urgent${t.escaladesUrgentes > 1 ? "s" : ""}` : "Boîte de réception"}
            urgent={t.escaladesUrgentes > 0}
          />
          <CarteATraiter href="/admin/boite" icone={FileEdit} valeur={t.brouillons} libelle="Brouillons à relire" detail="Boîte de réception" />
          <CarteATraiter href="/admin/ft?statut=prospect" icone={UserPlus} valeur={t.prospects} libelle="Propriétaires à contacter" detail="Nouveaux prospects" />
          <CarteATraiter href="/admin/calendrier#a-surveiller" icone={ArrowLeftRight} valeur={t.enchainements} libelle="Départ et arrivée le même jour" detail="Sept prochains jours" />
          <CarteATraiter href="/admin/calendrier#a-surveiller" icone={CalendarX2} valeur={t.nuitsIsolees} libelle="Nuits isolées" detail="Une ou deux nuits libres entre deux séjours" />
        </div>
      </section>

      {/* ── Aujourd'hui et demain ── */}
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        {d.jours.map(({ jour, mouvements, missions }) => (
          <section key={jour} aria-labelledby={`jour-${jour}`}>
            <TitreSection id={`jour-${jour}`} compte={mouvements.length + missions.length}>
              {jour === d.aujourdhui ? "Aujourd'hui" : "Demain"} · {dateLongue(jour)}
            </TitreSection>
            {mouvements.length + missions.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border px-5 py-6 text-sm text-fg-muted">Ni départ, ni arrivée, ni mission.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
                {mouvements.map((m, i) => (
                  <li key={`m-${i}`} className="flex items-center gap-4 px-4 py-3">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", m.sens === "arrivee" ? "bg-success/15 text-success" : "bg-accent/15 text-accent")}>
                      {m.sens === "arrivee" ? <ArrowDownLeft aria-hidden="true" className="h-4 w-4" /> : <ArrowUpRight aria-hidden="true" className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-fg">
                        {m.sens === "arrivee" ? "Arrivée" : "Départ"} · {m.logement}
                      </span>
                      <span className="block truncate text-xs text-fg-muted">{[m.qui, LIBELLE_CANAL[(m.canal ?? "direct") as Canal] ?? m.canal].filter(Boolean).join(" · ")}</span>
                    </span>
                  </li>
                ))}
                {missions.map((m) => (
                  <li key={m.id} className="flex items-center gap-4 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-fg/10 text-fg">
                      {m.type === "intervention" ? <Wrench aria-hidden="true" className="h-4 w-4" /> : <Sparkles aria-hidden="true" className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-fg">
                        {m.type === "intervention" ? "Intervention" : "Ménage"} · {m.logement}
                      </span>
                      <span className={cn("block truncate text-xs", m.prestataire ? "text-fg-muted" : "text-danger")}>{m.prestataire ?? "Personne n'est attribué"}</span>
                    </span>
                    <Badge variant={m.statut === "confirme" ? "accent" : "warning"}>{LIBELLE_STATUT[m.statut as StatutMission] ?? m.statut}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6 text-sm">
        <Link href="/admin/calendrier" className="inline-flex min-h-11 items-center text-accent hover:underline">
          Ouvrir le calendrier
        </Link>
        <Link href="/admin/menages" className="inline-flex min-h-11 items-center text-accent hover:underline">
          Ouvrir les ménages
        </Link>
      </div>

      {d.facturation && (
        <Link
          href={`/admin/facturation?mois=${d.facturation.mois}`}
          className="group mt-8 flex items-center gap-4 rounded-lg border border-accent/60 bg-surface p-5 transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.5} />
          <span className="flex-1 text-sm text-fg">
            <strong>
              {d.facturation.sejours} séjour{d.facturation.sejours > 1 ? "s" : ""} terminé{d.facturation.sejours > 1 ? "s" : ""} en {d.facturation.libelle}
            </strong>{" "}
            : aucun relevé n&apos;est encore émis pour ce mois.
          </span>
          <ArrowRight aria-hidden="true" className="h-4 w-4 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transition-none" />
        </Link>
      )}

      <p className="mt-10 text-sm text-fg-muted">
        {d.logements} logement{d.logements > 1 ? "s" : ""}, dont {d.logementsActifs} actif{d.logementsActifs > 1 ? "s" : ""} pour l&apos;assistant.
      </p>
    </div>
  );
}
