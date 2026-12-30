import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Conciergerie F&T",
    short_name: "Conciergerie",
    description: "Gestion de locations Airbnb et Booking.",
    // "/" redirige déjà vers le bon dashboard pour un utilisateur connecté
    // (voir src/app/(ft)/(site)/page.tsx).
    start_url: "/",
    display: "standalone",
    background_color: "#0d1411",
    theme_color: "#0d1411",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
      { src: "/icons/512?maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
