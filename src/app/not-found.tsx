import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: { absolute: "Page introuvable" },
  robots: { index: false },
};

/** Page 404 du site. */
export default function NotFound() {
  return (
    <main
      id="contenu"
      className="theme-ft grain flex min-h-dvh flex-1 flex-col items-center justify-center gap-10 px-6 py-16 text-center"
    >
      <Image src="/brand/cle-ft-clair.svg" alt="" width={58} height={64} className="h-16 w-auto" unoptimized />
      <div className="flex flex-col items-center gap-5">
        <p className="font-display text-7xl text-accent italic sm:text-8xl">404</p>
        <h1 className="font-display text-4xl font-light sm:text-5xl">Cette page n&apos;existe pas.</h1>
        <p className="max-w-md text-lg leading-relaxed text-fg-muted">
          Le lien est peut-être incomplet, ou la page a changé d&apos;adresse.
        </p>
      </div>
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-full bg-brand px-7 font-bold text-brand-fg transition-colors hover:bg-[#e6dccb] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          Retour à l&apos;accueil
        </Link>
        <Link href="/login" className="text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline">
          Accéder à mon espace
        </Link>
      </div>
    </main>
  );
}
