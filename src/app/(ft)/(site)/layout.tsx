import Image from "next/image";
import Link from "next/link";
import { Apparitions } from "@/components/site/apparitions";

const LIENS = [
  { href: "/#services", libelle: "Services" },
  { href: "/#automatisations", libelle: "Au quotidien" },
  { href: "/#deroule", libelle: "Déroulé" },
  { href: "/#questions", libelle: "Questions" },
  { href: "/proprietaires", libelle: "L'offre en détail" },
];

/**
 * Habillage du site public F&T : en-tête et pied de page communs. Sur
 * l'accueil (« Encre & cuivre »), l'en-tête se pose sur la photo d'ouverture
 * (voir `.ft-entete` dans globals.css). Seuls les liens vers des pages ou des
 * sections qui existent sont affichés.
 */
export default function FtSiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="ft-entete border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <Image src="/brand/cle-ft-clair.svg" alt="" width={36} height={40} className="h-10 w-auto" unoptimized priority />
            <span className="font-display text-lg font-semibold tracking-tight text-fg">Conciergerie F&amp;T</span>
          </Link>
          <nav
            aria-label="Site F&T"
            className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] p-1.5 text-sm font-medium backdrop-blur-md lg:flex"
          >
            {LIENS.map((lien) => (
              <Link
                key={lien.href}
                href={lien.href}
                className="rounded-full px-4 py-2 text-fg/85 transition-colors hover:bg-white/10 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
              >
                {lien.libelle}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="hidden min-h-11 items-center text-sm font-medium text-fg underline-offset-4 hover:underline sm:flex"
            >
              Se connecter
            </Link>
            <Link
              href="/#estimation"
              className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold whitespace-nowrap text-brand-fg transition hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <span className="sm:hidden">Estimer</span>
              <span className="hidden sm:inline">Estimer mes revenus</span>
            </Link>
          </div>
        </div>
      </header>
      <main id="contenu" className="flex flex-1 flex-col">{children}</main>
      <Apparitions />
      <footer className="border-t border-border bg-bg-subtle">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-10 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left">
          <div className="flex items-center gap-3">
            <Image src="/brand/cle-ft-clair.svg" alt="" width={28} height={31} className="h-8 w-auto" unoptimized />
            <span className="font-display text-lg font-semibold tracking-tight text-fg">Conciergerie F&amp;T</span>
          </div>
          <nav aria-label="Liens utiles" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            <Link href="/proprietaires" className="text-fg-muted hover:text-fg">
              L&apos;offre en détail
            </Link>
            <Link href="/confidentialite" className="text-fg-muted hover:text-fg">
              Confidentialité
            </Link>
            <Link href="/login" className="text-fg-muted hover:text-fg">
              Se connecter
            </Link>
          </nav>
          <p className="text-xs text-fg-muted">© {new Date().getFullYear()} Conciergerie F&amp;T</p>
        </div>
      </footer>
    </>
  );
}
