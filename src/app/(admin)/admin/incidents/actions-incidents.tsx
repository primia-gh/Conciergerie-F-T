"use client";

import { useActionState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { ChampPhotos } from "@/components/gestion/champ-photos";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { GRAVITES, TYPES_INCIDENT, type StatutIncident } from "@/lib/incidents";
import { changerStatutIncident, declarerIncident, planifierIntervention, suivreIncident, type EtatFormulaire } from "@/server/gestion/incidents";

const initial: EtatFormulaire = { error: null };
type Choix = { id: string; nom: string };

function Message({ etat }: { etat: EtatFormulaire }) {
  if (etat.error) {
    return (
      <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
        {etat.error}
      </p>
    );
  }
  return etat.success ? (
    <p role="status" className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
      {etat.success}
    </p>
  ) : null;
}

function ChoixGravite({ id, valeur, disabled }: { id: string; valeur?: string | null; disabled?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Gravité</Label>
      <NativeSelect id={id} name="gravite" defaultValue={valeur ?? "moyenne"} disabled={disabled}>
        {Object.entries(GRAVITES).map(([cle, libelle]) => (
          <option key={cle} value={cle}>
            {libelle}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

/** Déclaration d'un incident, avec photos. */
export function FormulaireIncident({ logements }: { logements: Choix[] }) {
  const [etat, action, enCours] = useActionState(declarerIncident, initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="incident-logement">Logement</Label>
          <NativeSelect id="incident-logement" name="logementId" required defaultValue="" disabled={enCours}>
            <option value="" disabled>
              Choisir…
            </option>
            {logements.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="incident-type">Nature</Label>
          <NativeSelect id="incident-type" name="type" defaultValue="panne" disabled={enCours}>
            {Object.entries(TYPES_INCIDENT).map(([cle, libelle]) => (
              <option key={cle} value={cle}>
                {libelle}
              </option>
            ))}
          </NativeSelect>
        </div>
        <ChoixGravite id="incident-gravite" disabled={enCours} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="incident-description">Que se passe-t-il ?</Label>
        <textarea
          id="incident-description"
          name="description"
          required
          minLength={5}
          maxLength={2000}
          rows={3}
          disabled={enCours}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-base text-fg outline-none placeholder:text-fg-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20 sm:text-sm"
        />
      </div>
      <ChampPhotos id="incident-photos" libelle="Photos (facultatif)" disabled={enCours} />
      <Message etat={etat} />
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Déclarer l'incident"}
      </Button>
    </form>
  );
}

/** Boutons d'avancement d'un incident. */
export function BoutonsStatut({ id, statut }: { id: string; statut: string }) {
  const [enCours, demarrer] = useTransition();
  const passer = (vers: StatutIncident) => demarrer(() => changerStatutIncident(id, vers));
  return (
    <span className="flex flex-wrap gap-2">
      {statut === "ouvert" && (
        <Button type="button" variant="secondary" size="sm" disabled={enCours} onClick={() => passer("en_cours")}>
          Prendre en charge
        </Button>
      )}
      {statut !== "resolu" ? (
        <Button type="button" size="sm" disabled={enCours} onClick={() => passer("resolu")}>
          Marquer résolu
        </Button>
      ) : (
        <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => passer("ouvert")}>
          Rouvrir
        </Button>
      )}
    </span>
  );
}

/** Gravité, coûts et photos supplémentaires. */
export function FormulaireSuivi({ id, gravite, coutEstime, coutReel }: { id: string; gravite: string | null; coutEstime: number | null; coutReel: number | null }) {
  const [etat, action, enCours] = useActionState(suivreIncident.bind(null, id), initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <ChoixGravite id={`gravite-${id}`} valeur={gravite} disabled={enCours} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`estime-${id}`}>Coût estimé, en €</Label>
          <Input id={`estime-${id}`} name="coutEstime" inputMode="decimal" defaultValue={coutEstime ?? ""} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`reel-${id}`}>Coût réel, en €</Label>
          <Input id={`reel-${id}`} name="coutReel" inputMode="decimal" defaultValue={coutReel ?? ""} disabled={enCours} />
        </div>
      </div>
      <ChampPhotos id={`photos-${id}`} libelle="Ajouter des photos" disabled={enCours} />
      <Message etat={etat} />
      <Button type="submit" variant="secondary" size="sm" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

/** Envoie un prestataire : crée une intervention dans les missions. */
export function FormulaireIntervention({ id, prestataires }: { id: string; prestataires: Choix[] }) {
  const [etat, action, enCours] = useActionState(planifierIntervention.bind(null, id), initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`date-${id}`}>Date de l&apos;intervention</Label>
          <Input id={`date-${id}`} name="date" type="date" required disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`prestataire-${id}`}>Prestataire</Label>
          <NativeSelect id={`prestataire-${id}`} name="prestataireId" defaultValue="" disabled={enCours}>
            <option value="">À attribuer plus tard</option>
            {prestataires.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <Message etat={etat} />
      <Button type="submit" variant="secondary" size="sm" disabled={enCours} className="self-start">
        {enCours ? "Création…" : "Planifier l'intervention"}
      </Button>
    </form>
  );
}
