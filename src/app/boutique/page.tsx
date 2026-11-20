import type { Metadata } from "next";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { cleanQuery, sortProducts } from "@/components/shop/shop-query";
import { JsonLd } from "@/components/seo/json-ld";
import { getProducts, CATEGORIES, VAPE_SUBCATEGORIES } from "@/lib/data/products";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import type { ProductCategory, VapeSubcategory } from "@/types";

interface PageProps {
  searchParams: Promise<{
    category?: string;
    subcategory?: string;
    q?: string;
    search?: string;
    sort?: string;
  }>;
}

const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.id));
const VALID_SUBCATEGORIES = new Set<string>(VAPE_SUBCATEGORIES.map((c) => c.id));

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  // Les pages de résultats de recherche interne restent hors de l'index ;
  // le tri et les filtres gardent /boutique comme URL canonique.
  return pageMetadata({
    title: "Boutique CBD en ligne : fleurs, résines et accessoires",
    description:
      "Tous nos produits CBD : fleurs CBD, résines CBD, pre-rolls et accessoires, de 1 à 10 g. THC ≤ 0,3 %, expédition le jour même, livraison Colissimo offerte dès 70 €.",
    path: "/boutique",
    noindex: !!cleanQuery(params.q ?? params.search),
  });
}

export default async function BoutiquePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const category =
    params.category && VALID_CATEGORIES.has(params.category)
      ? (params.category as ProductCategory)
      : undefined;
  const subcategory =
    category === "vapes" && params.subcategory && VALID_SUBCATEGORIES.has(params.subcategory)
      ? (params.subcategory as VapeSubcategory)
      : undefined;
  const q = cleanQuery(params.q ?? params.search);
  const sort = params.sort;

  const products = sortProducts(
    await getProducts({ category, subcategory, search: q }),
    sort
  );

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: "Boutique", path: "/boutique" },
        ])}
      />
      <ShopCatalog
        products={products}
        categories={CATEGORIES}
        vapeSubcategories={VAPE_SUBCATEGORIES}
        activeCategory={category}
        activeSubcategory={subcategory}
        query={q}
        sort={sort}
        heading={category || q ? undefined : "Boutique CBD en ligne"}
        intro={
          category || q
            ? undefined
            : "Fleurs CBD, résines CBD, pre-rolls et accessoires, de 1 à 10 g. THC ≤ 0,3 %, expédition le jour même avant 14 h."
        }
      />
    </>
  );
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
