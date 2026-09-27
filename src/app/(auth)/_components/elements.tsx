import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

/** Titre commun des pages de connexion : surtitre terre cuite + grand titre Fraunces. */
export function TitreAuth({ surtitre, titre, texte }: { surtitre: string; titre: string; texte?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">{surtitre}</p>
      <h1 className="font-display text-4xl leading-tight font-light sm:text-5xl">{titre}</h1>
      {texte && <p className="leading-relaxed text-fg-muted">{texte}</p>}
    </div>
  );
}

/** Bouton d'envoi crème, désactivé pendant l'envoi pour éviter les doubles clics. */
export function BoutonEnvoi({
  enCours,
  texteEnCours,
  children,
}: {
  enCours: boolean;
  texteEnCours: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={enCours}
      aria-busy={enCours}
      className="group mt-1 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-brand px-6 text-base font-bold text-brand-fg transition-colors hover:bg-[#e6dccb] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-70"
    >
      {enCours ? texteEnCours : children}
      {!enCours && (
        <ArrowRight
          aria-hidden="true"
          strokeWidth={1.5}
          className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        />
      )}
    </button>
  );
}
