"use client";

import { useActionState } from "react";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { annoncerArrivee, type EtatArrivee } from "@/server/gestion/sejour-public";

const initial: EtatArrivee = { error: null };
const champ =
  "h-12 w-full rounded-xl border border-border bg-bg px-4 text-base text-fg outline-none placeholder:text-fg-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30";

/** Formulaire d'arrivée du voyageur : heure prévue, nombre de personnes, un mot pour la conciergerie. */
export function FormulaireArrivee({
  jeton,
  arriveePrevue,
  personnes,
  message,
  capacite,
}: {
  jeton: string;
  arriveePrevue: string | null;
  personnes: number | null;
  message: string | null;
  capacite: number | null;
}) {
  const [etat, action, enCours] = useActionState(annoncerArrivee.bind(null, jeton), initial);
  return (
    <form onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="arrivee" className="text-sm font-medium text-fg">
            Heure d&apos;arrivée prévue
          </label>
          <input id="arrivee" name="arrivee" type="time" required defaultValue={arriveePrevue ?? ""} disabled={enCours} className={champ} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="personnes" className="text-sm font-medium text-fg">
            Nombre de personnes
          </label>
          <input
            id="personnes"
            name="personnes"
            type="number"
            inputMode="numeric"
            min={1}
            max={capacite ?? 50}
            required
            defaultValue={personnes ?? ""}
            disabled={enCours}
            className={champ}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-sm font-medium text-fg">
          Un mot pour la conciergerie <span className="font-normal text-fg-muted">(facultatif)</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          maxLength={600}
          defaultValue={message ?? ""}
          disabled={enCours}
          className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-base text-fg outline-none placeholder:text-fg-faint focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
        />
      </div>
      {etat.error && (
        <p role="alert" className="text-sm text-danger">
          {etat.error}
        </p>
      )}
      {etat.success && (
        <p role="status" className="text-sm font-medium text-fg">
          {etat.success}
        </p>
      )}
      <button
        type="submit"
        disabled={enCours}
        aria-busy={enCours}
        className="cu-bouton inline-flex min-h-12 items-center justify-center rounded-xl px-6 font-display font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
      >
        {enCours ? "Envoi…" : arriveePrevue ? "Mettre à jour" : "Envoyer"}
      </button>
    </form>
  );
}
