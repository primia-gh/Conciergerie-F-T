"use client";

import { useActionState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { SOURCES_AVIS } from "@/lib/pilotage";
import { ajouterAvis, supprimerAvis, type EtatFormulaire } from "@/server/gestion/pilotage";

const initial: EtatFormulaire = { error: null };

/** Saisie d'un avis de voyageur. */
export function FormulaireAvis({ logements, aujourdhui }: { logements: { id: string; nom: string }[]; aujourdhui: string }) {
  const [etat, action, enCours] = useActionState(ajouterAvis, initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="avis-logement">Logement</Label>
          <NativeSelect id="avis-logement" name="logementId" required defaultValue="" disabled={enCours}>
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
          <Label htmlFor="avis-source">Reçu sur</Label>
          <NativeSelect id="avis-source" name="source" defaultValue="airbnb" disabled={enCours}>
            {Object.entries(SOURCES_AVIS).map(([cle, libelle]) => (
              <option key={cle} value={cle}>
                {libelle}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="avis-date">Date de l&apos;avis</Label>
          <Input id="avis-date" name="dateAvis" type="date" required max={aujourdhui} defaultValue={aujourdhui} disabled={enCours} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="avis-note">Note sur 5</Label>
            <Input id="avis-note" name="note" inputMode="decimal" required placeholder="4,5" disabled={enCours} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="avis-proprete">Propreté sur 5</Label>
            <Input id="avis-proprete" name="noteProprete" inputMode="decimal" placeholder="facultatif" disabled={enCours} />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="avis-commentaire">Commentaire du voyageur (facultatif)</Label>
        <textarea
          id="avis-commentaire"
          name="commentaire"
          maxLength={2000}
          rows={3}
          disabled={enCours}
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-base text-fg outline-none placeholder:text-fg-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20 sm:text-sm"
        />
      </div>
      {etat.error && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {etat.error}
        </p>
      )}
      {etat.success && (
        <p role="status" className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
          {etat.success}
        </p>
      )}
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Enregistrer l'avis"}
      </Button>
    </form>
  );
}

export function BoutonSupprimerAvis({ id }: { id: string }) {
  const [enCours, demarrer] = useTransition();
  return (
    <button
      type="button"
      disabled={enCours}
      onClick={() => demarrer(() => supprimerAvis(id))}
      aria-label="Supprimer cet avis"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-fg-muted hover:bg-bg-subtle hover:text-danger disabled:opacity-40"
    >
      <Trash2 aria-hidden="true" className="h-4 w-4" />
    </button>
  );
}
