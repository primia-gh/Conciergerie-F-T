import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/server/auth/session";
import { signOut } from "@/server/auth/actions";

export const metadata: Metadata = {
  title: { absolute: "Accès en attente" },
  robots: { index: false },
};

/**
 * Un compte existe mais n'a pas (encore) de rôle : seul le Gérant utilise
 * l'espace connecté. Sans session, retour à la connexion ; un Gérant qui
 * arriverait ici repart vers son tableau de bord.
 */
export default async function AccesEnAttentePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect("/admin/dashboard");

  return (
    <main
      id="contenu"
      className="theme-ft grain flex min-h-dvh flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center"
    >
      <Image src="/brand/cle-ft-clair.svg" alt="" width={58} height={64} className="h-16 w-auto" unoptimized />
      <div className="flex flex-col items-center gap-4">
        <h1 className="font-display text-4xl font-light sm:text-5xl">Votre accès n&apos;est pas encore ouvert.</h1>
        <p className="max-w-md text-lg leading-relaxed text-fg-muted">
          Ce compte existe, mais aucun espace ne lui est encore attribué. Si vous travaillez avec
          Conciergerie F&amp;T, demandez au Gérant de vous l&apos;ouvrir.
        </p>
      </div>
      <form action={signOut}>
        <button
          type="submit"
          className="inline-flex min-h-12 items-center rounded-full bg-brand px-7 font-bold text-brand-fg transition-colors hover:bg-[#e6dccb] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          Se déconnecter
        </button>
      </form>
    </main>
  );
}
