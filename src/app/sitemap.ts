import type { MetadataRoute } from "next";

// Seules les pages publiques validées par le Gérant y figurent : une page
// publique encore coupée par une variable (catalogue, réservation…) n'y entre
// qu'une fois ouverte (docs/gestion-locative/regles-gestion-locative.md).
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const now = new Date();

  return [
    { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/proprietaires`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/confidentialite`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
