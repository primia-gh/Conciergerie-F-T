import type { ReactNode } from "react";
import type { Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { policesFt } from "@/app/fonts-ft";
import { PHOTOS_FT } from "@/components/ft/photos";

export const viewport: Viewport = {
  themeColor: "#0d1411",
};

/**
 * Connexion et mot de passe oublié, en « Encre & cuivre » comme le site
 * public (2026-12-30). Formulaire à gauche, photo d'ambiance à droite sur
 * grand écran.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${policesFt} theme-ft grain flex min-h-dvh flex-1`}>
      <main id="contenu" className="flex w-full flex-col px-6 py-8 sm:px-10 lg:w-1/2 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-3 font-display text-lg font-semibold tracking-tight whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <Image src="/brand/cle-ft-clair.svg" alt="" width={36} height={40} className="h-10 w-auto" unoptimized />
            Conciergerie F&amp;T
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
      <aside aria-hidden="true" className="relative isolate hidden overflow-hidden lg:block lg:w-1/2">
        <Image src={PHOTOS_FT.salon.src} alt="" fill sizes="50vw" className="cu-photo -z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(13,20,17,0.35)_0%,rgba(13,20,17,0.2)_40%,rgba(13,20,17,0.92)_100%)]" />
        <p className="absolute inset-x-12 bottom-14 max-w-lg font-display text-4xl leading-[1.05] font-semibold tracking-[-0.03em]">
          Votre logement géré de bout en bout, <em className="cu-serif text-accent">sans y passer vos soirées.</em>
        </p>
      </aside>
    </div>
  );
}
