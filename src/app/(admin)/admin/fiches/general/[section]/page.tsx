import { notFound } from "next/navigation";
import { trouverSection } from "@/lib/agent/fiches-modele";
import { EditeurSection } from "../../_components/editeur-section";

/** Fiches générales (sans logement) : l'offre F&T. */
export default async function AdminFicheGeneralePage({ params }: PageProps<"/admin/fiches/general/[section]">) {
  const { section: cle } = await params;

  const section = trouverSection("globale", cle);
  if (!section) notFound();

  return (
    <EditeurSection
      logementId={null}
      section={section}
      retour={{ href: "/admin/fiches", libelle: "Retour aux fiches" }}
      titre={section.libelle}
    />
  );
}
