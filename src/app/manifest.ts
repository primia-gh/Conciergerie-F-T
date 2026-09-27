import type { MetadataRoute } from "next";

// Manifeste de l'espace du Gérant installé sur l'écran d'accueil. L'app de
// l'équipe terrain aura le sien, limité à son adresse (lot G5).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Conciergerie F&T",
    short_name: "F&T",
    description: "Conciergerie de location courte durée : gestion des logements, séjours et équipe.",
    // Sans session, la page protégée renvoie vers la connexion.
    start_url: "/admin/dashboard",
    display: "standalone",
    background_color: "#1b241e",
    theme_color: "#1b241e",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
      { src: "/icons/512?maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
