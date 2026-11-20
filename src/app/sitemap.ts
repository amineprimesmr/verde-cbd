import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/data/products";
import { CATEGORY_SEO } from "@/lib/data/category-seo";
import { absoluteUrl, canonicalVariant, groupFamilies, productPath } from "@/lib/seo";

type Entry = MetadataRoute.Sitemap[number];

const PAGES: { path: string; priority: number; changeFrequency: Entry["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/boutique", priority: 0.8, changeFrequency: "daily" },
  ...CATEGORY_SEO.map((c) => ({ path: c.path, priority: 0.9, changeFrequency: "weekly" as const })),
  { path: "/cbd-pas-cher", priority: 0.8, changeFrequency: "weekly" },
  { path: "/varietes-cbd", priority: 0.7, changeFrequency: "weekly" },
  { path: "/livraison", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/a-propos", priority: 0.5, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.4, changeFrequency: "yearly" },
  { path: "/cgv", priority: 0.2, changeFrequency: "yearly" },
  { path: "/mentions-legales", priority: 0.2, changeFrequency: "yearly" },
  { path: "/politique-confidentialite", priority: 0.2, changeFrequency: "yearly" },
  { path: "/politique-cookies", priority: 0.2, changeFrequency: "yearly" },
];

/**
 * Seules les URL canoniques figurent dans le sitemap : une fiche par famille
 * de produits (le plus petit format), les autres formats y renvoient.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();

  const pages: MetadataRoute.Sitemap = PAGES.map(({ path, priority, changeFrequency }) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  }));

  const productEntries: MetadataRoute.Sitemap = groupFamilies(products).map((variants) => {
    const lead = canonicalVariant(variants);
    const images = (lead.images.length > 0 ? lead.images : [lead.image_url]).filter(Boolean);
    return {
      url: absoluteUrl(productPath(lead)),
      lastModified: lead.created_at ? new Date(lead.created_at) : undefined,
      changeFrequency: "weekly",
      priority: 0.7,
      images: images.map(absoluteUrl),
    };
  });

  return [...pages, ...productEntries];
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
