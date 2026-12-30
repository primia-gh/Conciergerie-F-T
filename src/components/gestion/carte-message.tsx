"use client";

import { useState, useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VARIABLES } from "@/lib/messages";
import { dateCourte } from "@/lib/dates";
import { marquerMessage } from "@/server/gestion/messages";
import type { MessagePret } from "@/server/gestion/messages-lecture";

const AIDE = new Map<string, string>(VARIABLES.map((v) => [v.cle, v.aide]));

/**
 * Un message rempli pour un séjour : le texte, « Copier », puis « Marquer
 * envoyé ». Le site n'envoie rien : le Gérant colle le message dans Airbnb ou
 * Booking.
 */
export function CarteMessage({ message, avecSejour = true }: { message: MessagePret; avecSejour?: boolean }) {
  const [copie, setCopie] = useState(false);
  const [aLaMain, setALaMain] = useState(false);
  const [enCours, demarrer] = useTransition();

  async function copier() {
    try {
      await navigator.clipboard.writeText(message.texte);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      // Presse-papiers refusé par le navigateur : le texte reste affiché, à sélectionner à la main.
      setALaMain(true);
    }
  }

  return (
    <article className="rounded-lg border border-border bg-surface p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-medium text-fg">{message.modele}</h3>
        <p className="text-xs text-fg-muted">{message.moment}</p>
      </header>
      {avecSejour && (
        <p className="mt-1 text-sm text-fg-muted">
          {message.logement} · {message.voyageur ?? "Voyageur non renseigné"} · du {dateCourte(message.dateArrivee)} au {dateCourte(message.dateDepart)}
        </p>
      )}
      {/* Texte rédigé par le Gérant, champs remplis : affiché tel quel. */}
      <p className="mt-4 rounded-md border border-border bg-bg p-4 text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-fg select-all">{message.texte}</p>
      {message.manquants.length > 0 && (
        <p role="note" className="mt-3 text-sm text-warning">
          À compléter avant d&apos;envoyer : {message.manquants.map((c) => AIDE.get(c)?.toLowerCase() ?? c).join(" ; ")}. Renseignez-le dans le détail du séjour, ou corrigez le
          texte après l&apos;avoir collé.
        </p>
      )}
      {aLaMain && <p className="mt-3 text-xs text-fg-muted">Votre navigateur a refusé la copie : sélectionnez le texte ci-dessus et copiez-le.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={copier}>
          {copie ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
          <span aria-live="polite">{copie ? "Copié" : "Copier le message"}</span>
        </Button>
        {message.envoye ? (
          <>
            <span className="flex items-center gap-1 text-sm text-fg-muted">
              <Check aria-hidden="true" className="h-4 w-4" /> Marqué envoyé
            </span>
            <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => demarrer(() => marquerMessage(message.sejourId, message.modeleId, false))}>
              Annuler
            </Button>
          </>
        ) : (
          <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => demarrer(() => marquerMessage(message.sejourId, message.modeleId, true))}>
            {enCours ? "Enregistrement…" : "Marquer envoyé"}
          </Button>
        )}
      </div>
    </article>
  );
}
