import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { EnTetePage, PAGE, TitreSection } from "@/components/espace/en-tete";
import { EtatVide } from "@/components/espace/etat-vide";
import { Galerie, type PhotoGalerie } from "@/components/gestion/galerie";
import { Badge } from "@/components/ui/badge";
import { dateLongue } from "@/lib/dates";
import { GRAVITES, STATUTS_INCIDENT, TYPES_INCIDENT, type Gravite, type StatutIncident, type TypeIncident } from "@/lib/incidents";
import { BoutonsStatut, FormulaireIncident, FormulaireIntervention, FormulaireSuivi } from "./actions-incidents";

export type IncidentAffiche = {
  id: string;
  logementId: string;
  type: string;
  gravite: string | null;
  statut: string;
  description: string;
  coutEstime: number | null;
  coutReel: number | null;
  /** Nom du prestataire qui l'a signalé, ou `null` si c'est le Gérant. */
  declarePar: string | null;
  createdAt: string;
  resoluLe: string | null;
  photos: PhotoGalerie[];
};

const VARIANTE_GRAVITE: Record<string, "danger" | "warning" | "neutral"> = { haute: "danger", moyenne: "warning", faible: "neutral" };
const VARIANTE_STATUT: Record<string, "danger" | "accent" | "success"> = { ouvert: "danger", en_cours: "accent", resolu: "success" };
const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

function CarteIncident({ incident, logement, prestataires }: { incident: IncidentAffiche; logement: string; prestataires: { id: string; nom: string }[] }) {
  const resolu = incident.statut === "resolu";
  return (
    <li className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
            {TYPES_INCIDENT[incident.type as TypeIncident] ?? "Incident"} · {logement}
            <Badge variant={VARIANTE_STATUT[incident.statut] ?? "neutral"}>{STATUTS_INCIDENT[incident.statut as StatutIncident] ?? incident.statut}</Badge>
            {incident.gravite && <Badge variant={VARIANTE_GRAVITE[incident.gravite] ?? "neutral"}>Gravité {GRAVITES[incident.gravite as Gravite]?.toLowerCase()}</Badge>}
          </p>
          <p className="mt-1 text-xs text-fg-muted">
            Déclaré le {dateLongue(incident.createdAt)}
            {incident.declarePar && <> par {incident.declarePar}, en fin de ménage</>}
            {resolu && incident.resoluLe && <> · résolu le {dateLongue(incident.resoluLe)}</>}
          </p>
        </div>
        <BoutonsStatut id={incident.id} statut={incident.statut} />
      </div>
      {/* Texte saisi par le Gérant ou un prestataire : affiché tel quel, comme une donnée. */}
      <p className="mt-4 leading-relaxed whitespace-pre-wrap text-fg">{incident.description}</p>
      {(incident.coutEstime !== null || incident.coutReel !== null) && (
        <p className="mt-3 text-sm text-fg-muted">
          {incident.coutEstime !== null && <>Coût estimé : {euros(incident.coutEstime)}</>}
          {incident.coutEstime !== null && incident.coutReel !== null && " · "}
          {incident.coutReel !== null && <>Coût réel : {euros(incident.coutReel)}</>}
        </p>
      )}
      <Galerie photos={incident.photos} description="Photo de l'incident" className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8" />
      {!resolu && (
        <div className="mt-4 flex flex-col gap-1 border-t border-border pt-2">
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-accent">Gravité, coûts et photos</summary>
            <div className="mt-2 mb-3">
              <FormulaireSuivi id={incident.id} gravite={incident.gravite} coutEstime={incident.coutEstime} coutReel={incident.coutReel} />
            </div>
          </details>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-accent">Envoyer un prestataire</summary>
            <div className="mt-2 mb-3">
              <FormulaireIntervention id={incident.id} prestataires={prestataires} />
            </div>
          </details>
        </div>
      )}
    </li>
  );
}

/** Incidents des logements (présentation seule : les données viennent de page.tsx). */
export function VueIncidents({
  logements,
  prestataires,
  incidents,
}: {
  logements: { id: string; nom: string }[];
  prestataires: { id: string; nom: string }[];
  incidents: IncidentAffiche[];
}) {
  const nomLogement = new Map(logements.map((l) => [l.id, l.nom]));
  const enCours = incidents.filter((i) => i.statut !== "resolu");
  const resolus = incidents.filter((i) => i.statut === "resolu").slice(0, 20);

  return (
    <div className={PAGE.large}>
      <EnTetePage surtitre="Logements" titre="Incidents">
        Pannes, dégâts et signalements, avec leurs photos. Un problème signalé par un prestataire en fin de ménage arrive
        ici tout seul.
      </EnTetePage>

      <section aria-labelledby="titre-en-cours" className="mt-10">
        <TitreSection id="titre-en-cours" compte={enCours.length}>
          À traiter
        </TitreSection>
        {enCours.length === 0 ? (
          <EtatVide icone={CheckCircle2} titre="Aucun incident en cours" className="mt-4">
            Tout est en ordre dans vos logements.
          </EtatVide>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {enCours.map((i) => (
              <CarteIncident key={i.id} incident={i} logement={nomLogement.get(i.logementId) ?? "Logement"} prestataires={prestataires} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titre-declarer" className="mt-12 rounded-xl border border-border bg-surface p-6">
        <h2 id="titre-declarer" className="flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
          Déclarer un incident
        </h2>
        {logements.length === 0 ? (
          <p className="mt-3 text-sm text-fg-muted">Créez d&apos;abord un logement dans « Fiches ».</p>
        ) : (
          <div className="mt-5">
            <FormulaireIncident logements={logements} />
          </div>
        )}
      </section>

      {resolus.length > 0 && (
        <section aria-labelledby="titre-resolus" className="mt-12">
          <TitreSection id="titre-resolus" compte={resolus.length}>
            Résolus
          </TitreSection>
          <ul className="mt-4 flex flex-col gap-4">
            {resolus.map((i) => (
              <CarteIncident key={i.id} incident={i} logement={nomLogement.get(i.logementId) ?? "Logement"} prestataires={prestataires} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
