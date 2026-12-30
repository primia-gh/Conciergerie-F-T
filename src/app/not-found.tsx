import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { policesFt } from "@/app/fonts-ft";

export const metadata: Metadata = {
  title: { absolute: "Page introuvable" },
  robots: { index: false },
};

/** Page 404 du site, en « Encre & cuivre ». */
export default function NotFound() {
  return (
    <main
      id="contenu"
      className={`${policesFt} theme-ft grain flex min-h-dvh flex-1 flex-col items-center justify-center gap-10 px-6 py-16 text-center`}
    >
      <Image src="/brand/cle-ft-clair.svg" alt="" width={58} height={64} className="h-16 w-auto" unoptimized />
      <div className="flex flex-col items-center gap-5">
        <p className="cu-serif text-8xl leading-none text-accent sm:text-9xl">404</p>
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">Cette page n&apos;existe pas.</h1>
        <p className="max-w-md text-lg leading-relaxed text-fg-muted">
          Le lien est peut-être incomplet, ou la page a changé d&apos;adresse. Reprenez depuis l&apos;accueil.
        </p>
      </div>
      <Link
        href="/"
        className="cu-bouton group inline-flex min-h-14 items-center gap-3 rounded-xl px-7 font-display text-[1.05rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        Retour à l&apos;accueil
        <ArrowRight aria-hidden="true" className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>
      <Link href="/login" className="text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline">
        Accéder à mon espace
      </Link>
    </main>
  );
}
