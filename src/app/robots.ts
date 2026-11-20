import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Le panier, la connexion et les résultats de recherche ne sont pas bloqués
 * ici : ils portent un <meta name="robots" content="noindex">, que Google
 * ne verrait pas si l'URL lui était interdite.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/compte", "/api/", "/auth/", "/checkout", "/commande/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
