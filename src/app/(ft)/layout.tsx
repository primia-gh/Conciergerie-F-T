import type { Viewport } from "next";
import { policesFt } from "@/app/fonts-ft";

export const viewport: Viewport = {
  themeColor: "#0d1411",
};

/**
 * Thème Conciergerie F&T pour toutes ses pages publiques : le site (`(site)`)
 * mais aussi les liens envoyés au voyageur (guide logement) et au
 * propriétaire (portail), qui n'ont ni en-tête ni sélecteur.
 */
export default function FtLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${policesFt} theme-ft flex flex-1 flex-col`}>{children}</div>;
}
