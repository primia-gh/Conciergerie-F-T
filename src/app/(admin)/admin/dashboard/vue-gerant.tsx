import Link from "next/link";
import { AlertTriangle, ArrowRight, FileEdit, Inbox, UserPlus } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { NIVEAU_AUTONOMIE, libelleTache } from "@/components/espace/libelles";
import { dateLongue } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type DonneesGerant = {
  prenom: string | null;
  aTraiter: {
    escalades: number;
    escaladesUrgentes: number;
    brouillons: number;
    prospects: number;
  };
  /** Tâches de l'assistant qui ne sont pas au niveau « Propose ». */
  reglesAutonomes: { tache: string; niveau: string }[];
  ft: { logements: number; logementsActifs: number; prospectsTotal: number };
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
        <Icone
          aria-hidden="true"
          className={cn("h-5 w-5", urgent ? "text-danger" : vide ? "text-fg-faint" : "text-accent")}
          strokeWidth={1.5}
        />
        <ArrowRight
          aria-hidden="true"
          className="h-4 w-4 text-fg-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transition-none"
        />
      </span>
      <span>
        <span className={cn("block font-display text-4xl leading-none", vide ? "text-fg-muted" : "text-fg")}>
          {valeur}
        </span>
        <span className="mt-2 block text-sm text-fg">{libelle}</span>
        {detail && <span className={cn("mt-1 block text-xs", urgent ? "text-danger" : "text-fg-muted")}>{detail}</span>}
      </span>
    </Link>
  );
}

function Chiffre({ libelle, valeur, note }: { libelle: string; valeur: string; note?: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <dt className="text-sm text-fg-muted">{libelle}</dt>
      <dd className="mt-2 font-display text-3xl leading-none text-fg">{valeur}</dd>
      {note && <dd className="mt-2 text-xs text-fg-muted">{note}</dd>}
    </div>
  );
}

/** Tableau de bord du Gérant (présentation seule). */
export function VueGerant({ d }: { d: DonneesGerant }) {
  const t = d.aTraiter;
  const total = t.escalades + t.brouillons + t.prospects;

  return (
    <div className={PAGE.large}>
      <EnTetePage surtitre={dateLongue(new Date())} titre={`Bonjour ${d.prenom ?? ""}`}>
        {total === 0
          ? "Rien ne vous attend pour le moment."
          : "Voici ce qui vous attend."}
      </EnTetePage>

      {d.reglesAutonomes.length > 0 && (
        <div role="note" className="mt-8 flex flex-col gap-3 rounded-lg border border-warning/60 bg-warning/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex gap-3 text-sm text-fg">
            <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} />
            <span>
              {d.reglesAutonomes.length === 1
                ? "Une tâche de l'assistant peut agir sans votre clic : "
                : `${d.reglesAutonomes.length} tâches de l'assistant peuvent agir sans votre clic : `}
              {d.reglesAutonomes
                .map((r) => `« ${libelleTache(r.tache)} » (${NIVEAU_AUTONOMIE[r.niveau]?.libelle ?? r.niveau})`)
                .join(", ")}
              .
            </span>
          </p>
          <Link
            href="/admin/ft/regles"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium text-accent"
          >
            Voir les réglages
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      )}

      <section aria-labelledby="a-traiter" className="mt-10">
        <TitreSection id="a-traiter">À traiter</TitreSection>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          <CarteATraiter
            href="/admin/boite"
            icone={Inbox}
            valeur={t.escalades}
            libelle="Messages à traiter par vous"
            detail={t.escaladesUrgentes > 0 ? `dont ${t.escaladesUrgentes} urgent${t.escaladesUrgentes > 1 ? "s" : ""}` : "Boîte de réception"}
            urgent={t.escaladesUrgentes > 0}
          />
          <CarteATraiter
            href="/admin/boite"
            icone={FileEdit}
            valeur={t.brouillons}
            libelle="Brouillons à relire"
            detail="Boîte de réception"
          />
          <CarteATraiter
            href="/admin/ft?statut=prospect"
            icone={UserPlus}
            valeur={t.prospects}
            libelle="Propriétaires à contacter"
            detail="Nouveaux prospects"
          />
        </div>
      </section>

      <div className="mt-12">
        <section aria-labelledby="titre-ft">
          <TitreSection id="titre-ft">Logements et propriétaires</TitreSection>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <Chiffre
              libelle="Logements actifs"
              valeur={`${d.ft.logementsActifs} / ${d.ft.logements}`}
              note={
                d.ft.logements - d.ft.logementsActifs > 0
                  ? `${d.ft.logements - d.ft.logementsActifs} à compléter dans « Fiches »`
                  : "Utilisables par l'assistant"
              }
            />
            <Chiffre libelle="Propriétaires prospects" valeur={String(d.ft.prospectsTotal)} note="Tous statuts confondus" />
          </dl>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <Link href="/admin/calendrier" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Calendrier
            </Link>
            <Link href="/admin/menages" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Ménages
            </Link>
            <Link href="/admin/incidents" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Incidents
            </Link>
            <Link href="/admin/pilotage" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Pilotage
            </Link>
            <Link href="/admin/stocks" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Stocks
            </Link>
            <Link href="/admin/facturation" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Facturation
            </Link>
            <Link href="/admin/fiches" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Fiches et logements
            </Link>
            <Link href="/admin/ft" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Prospects
            </Link>
            <Link href="/admin/ft/regles" className="inline-flex min-h-11 items-center text-accent hover:underline">
              Réglages d&apos;autonomie
            </Link>
          </div>
        </section>

      </div>
    </div>
  );
}
