import type { NextConfig } from "next";

/** Anciennes URL de catégorie (/boutique?category=…) → pages catégories dédiées. */
const CATEGORY_REDIRECTS = [
  ["fleurs", "/fleurs-cbd"],
  ["resines", "/resine-cbd"],
  ["effets-puissants", "/cbd-puissant"],
  ["accessoires", "/accessoires-cbd"],
] as const;

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    // Vercel Image Optimization renvoie 402 sur ce plan : variantes WebP
    // pré-générées (scripts/image-variants.mjs) et servies par ce loader.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  async redirects() {
    return [
      // Un seul hôte indexable : www renvoie vers le domaine nu.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.impactflower.fr" }],
        destination: "https://impactflower.fr/:path*",
        permanent: true,
      },
      // Les paramètres restants (tri, recherche) suivent la redirection.
      ...CATEGORY_REDIRECTS.flatMap(([category, destination]) =>
        ["category", "categorie"].map((key) => ({
          source: "/boutique",
          has: [{ type: "query" as const, key, value: category }],
          destination,
          permanent: true,
        }))
      ),
    ];
  },
};

export default nextConfig;
