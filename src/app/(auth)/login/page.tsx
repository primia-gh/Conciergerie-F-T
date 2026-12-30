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
    </div>
  );
}
