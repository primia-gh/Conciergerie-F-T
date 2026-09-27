import type { ReactNode } from "react";
import Link from "next/link";
import type { Profile } from "@/server/auth/session";
import { BarreEspace } from "./barre-espace";
import { ESPACE_GERANT } from "./navigation";

/**
 * Enveloppe de l'espace du Gérant, en « Nuit en forêt » comme tout le site :
 * barre du haut, contenu, pied de page.
 */
export function CadreEspace({
  profile,
  children,
}: {
  profile: Pick<Profile, "first_name" | "last_name">;
  children: ReactNode;
}) {
  const nomComplet = [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Mon compte";

  return (
    <div className="theme-ft flex min-h-dvh flex-1 flex-col">
      <BarreEspace prenom={profile.first_name} nomComplet={nomComplet} />
      <main id="contenu" className="flex flex-1 flex-col">
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-xs text-fg-muted sm:px-6">
          <p>{ESPACE_GERANT.nom}</p>
          <nav aria-label="Liens utiles" className="flex gap-6">
            <Link href="/confidentialite" className="hover:text-fg">
              Confidentialité
            </Link>
            <Link href={ESPACE_GERANT.voirLeSite} className="hover:text-fg">
              Voir le site
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
