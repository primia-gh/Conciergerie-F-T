import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Espace du Gérant, liens personnels (voyageurs, propriétaires) et pages techniques.
      disallow: ["/admin/", "/account", "/guide/", "/proprietaire/", "/design-system"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
