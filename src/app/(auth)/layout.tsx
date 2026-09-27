import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Connexion et mot de passe oublié, en « Nuit en forêt » comme tout le site.
 * Formulaire à gauche ; à droite, sur grand écran, la marque sur l'arche vert
 * nuit de l'accueil (aucune photo de banque d'images pour F&T : ses visuels
 * seront de vraies photos des logements).
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-ft grain flex min-h-dvh flex-1">
      <main id="contenu" className="flex w-full flex-col px-6 py-8 sm:px-10 lg:w-1/2 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <Image src="/brand/cle-ft-clair.svg" alt="" width={32} height={35} className="h-9 w-auto" unoptimized />
            <span className="font-display text-xl whitespace-nowrap sm:text-2xl">
              Conciergerie <em className="text-accent">F&amp;T</em>
            </span>
          </Link>
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 text-sm whitespace-nowrap text-fg-muted transition-colors hover:text-fg"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Retour au site</span>
            <span aria-hidden="true" className="sm:hidden">Retour</span>
          </Link>
        </div>
        <div className="flex flex-1 items-center py-12">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-bg-subtle lg:flex lg:w-1/2 lg:items-center lg:justify-center"
      >
        <span className="absolute -bottom-40 left-1/2 h-[720px] w-[540px] -translate-x-1/2 rounded-t-[999px] bg-[radial-gradient(ellipse_at_50%_35%,#3a4a3f_0%,#22302a_70%)] opacity-90" />
        <div className="relative flex flex-col items-center gap-8 px-12 text-center">
          <Image src="/brand/cle-ft-clair.svg" alt="" width={65} height={72} className="h-20 w-auto" unoptimized />
          <p className="max-w-sm font-display text-3xl leading-snug font-light">
            Propriétaires : nous gérons <em className="text-accent">votre logement.</em>
          </p>
          <p className="text-sm text-fg-faint">Gestion locative · Accueil · Ménage · Séjours</p>
        </div>
      </aside>
    </div>
  );
}
