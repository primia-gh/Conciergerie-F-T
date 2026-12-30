import type { Metadata } from "next";
import { MessageFormulaire } from "@/components/site/champ-mot-de-passe";
import { TitreAuth } from "../_components/elements";
import { FormulaireConnexion } from "./formulaire";

export const metadata: Metadata = {
  title: { absolute: "Connexion — Conciergerie F&T" },
  robots: { index: false },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const suite = typeof params.next === "string" ? params.next : "";
  const lienExpire = params.lien === "expire";

  return (
    <div className="flex flex-col gap-8">
      <TitreAuth surtitre="Espace du Gérant" titre="Connexion" />
      {lienExpire && (
        <MessageFormulaire erreur="Ce lien n'est plus valide (déjà utilisé ou expiré). Connectez-vous, ou demandez un nouveau lien." />
      )}
      <FormulaireConnexion suite={suite} />
      {/* Lien simple (et non <Link>) : la démonstration est un dossier de fichiers figés. */}
      <a
        href="/demo"
        className="flex min-h-11 items-center text-sm text-fg-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
      >
        Voir une démonstration de l&apos;espace, sans compte
      </a>
    </div>
  );
}
