"use client";

import { useActionState, useTransition } from "react";
import { Check } from "lucide-react";
import { ChampPhotos } from "@/components/gestion/champ-photos";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { confirmerMission, terminerMission, type EtatMission } from "@/server/gestion/equipe-public";

const initial: EtatMission = { error: null };
const bouton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-display font-semibold transition disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

/** « Je confirme » : un seul geste, gros bouton (la page se lit surtout sur téléphone). */
export function BoutonConfirmer({ jeton, missionId }: { jeton: string; missionId: string }) {
  const [enCours, demarrer] = useTransition();
  return (
    <button type="button" disabled={enCours} aria-busy={enCours} onClick={() => demarrer(() => confirmerMission(jeton, missionId))} className={`${bouton} cu-bouton`}>
      <Check aria-hidden="true" className="h-5 w-5" />
      {enCours ? "Envoi…" : "Je confirme cette mission"}
    </button>
  );
}

/** « Mission terminée », avec des photos et un problème à signaler si besoin. */
export function FormulaireTerminer({ jeton, missionId }: { jeton: string; missionId: string }) {
  const [etat, action, enCours] = useActionState(terminerMission.bind(null, jeton, missionId), initial);
  return (
    <form onSubmit={envoyerSansVider(action)} className="flex flex-col gap-3">
      <ChampPhotos id={`photos-${missionId}`} libelle="Photos du logement, une fois terminé (facultatif)" disabled={enCours} />
      <label htmlFor={`anomalie-${missionId}`} className="text-sm font-medium text-fg">
        Un problème à signaler ? <span className="font-normal text-fg-muted">(facultatif)</span>
      </label>
      <textarea
        id={`anomalie-${missionId}`}
        name="anomalie"
        rows={3}
        maxLength={1000}
        disabled={enCours}
        placeholder="Casse, panne, objet oublié, linge manquant…"
        className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-base text-fg outline-none placeholder:text-fg-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
      />
      {etat.error && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {etat.error}
        </p>
      )}
      <button type="submit" disabled={enCours} aria-busy={enCours} className={`${bouton} bg-inverse-bg text-inverse-fg hover:brightness-90`}>
        {enCours ? "Envoi…" : "Mission terminée"}
      </button>
    </form>
  );
}
