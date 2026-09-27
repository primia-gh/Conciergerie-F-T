import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";
import { fraunces, karla } from "@/app/fonts-ft";
import { ToastContextProvider } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

// Chasse fixe : seulement dans l'espace du Gérant (contenu des fiches), donc
// pas préchargée sur les pages publiques.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Conciergerie F&T",
    template: "%s — Conciergerie F&T",
  },
  description:
    "Conciergerie F&T, conciergerie de location courte durée : nous gérons votre logement, de l'annonce au ménage.",
  appleWebApp: {
    title: "Conciergerie F&T",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#1b241e",
};

// « Nuit en forêt » (Karla, Fraunces) posé sur <html> : il sert aussi aux menus
// déroulants et fenêtres affichés hors de l'enveloppe de la page (globals.css).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${karla.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Premier élément au clavier : saute directement au contenu principal (#contenu). */}
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-[#f3ede2] focus:px-4 focus:py-3 focus:font-medium focus:text-[#1b241e] focus:outline-2 focus:outline-offset-2 focus:outline-[#e3a07a]"
        >
          Aller au contenu
        </a>
        <ToastContextProvider>
          {children}
          <Toaster />
        </ToastContextProvider>
      </body>
    </html>
  );
}
