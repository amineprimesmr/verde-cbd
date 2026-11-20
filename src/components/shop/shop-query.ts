import { CATEGORY_PATHS } from "@/lib/seo";
import type { Product, ProductCategory, VapeSubcategory } from "@/types";

export const SORT_OPTIONS = [
  { value: "", label: "Pertinence" },
  { value: "popular", label: "Popularité" },
  { value: "newest", label: "Nouveautés" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
] as const;

export interface ShopQuery {
  category?: ProductCategory | null;
  subcategory?: VapeSubcategory | null;
  q?: string | null;
  sort?: string | null;
}

/**
 * Construit l'URL de la boutique en conservant les paramètres non surchargés.
 * Une catégorie qui a sa page dédiée (/fleurs-cbd…) y renvoie directement.
 */
export function buildShopHref(current: ShopQuery, overrides: ShopQuery = {}): string {
  const merged = { ...current, ...overrides };
  const landing = merged.category ? CATEGORY_PATHS[merged.category] : undefined;
  const params = new URLSearchParams();
  if (merged.category && !landing) params.set("category", merged.category);
  if (merged.subcategory && merged.category === "vapes") params.set("subcategory", merged.subcategory);
  if (merged.q && merged.q.trim()) params.set("q", merged.q.trim());
  if (merged.sort) params.set("sort", merged.sort);
  const qs = params.toString();
  const base = landing ?? "/boutique";
  return qs ? `${base}?${qs}` : base;
}

const isPopular = (p: Product) => p.is_featured || p.tags.includes("best-seller");

export function sortProducts(products: Product[], sort?: string): Product[] {
  const list = [...products];

  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => a.price_cents - b.price_cents);
    case "price-desc":
      return list.sort((a, b) => b.price_cents - a.price_cents);
    case "newest":
      // Produits tagués « nouveau » d'abord, puis par date de création.
      return list.sort(
        (a, b) =>
          Number(b.tags.includes("nouveau")) - Number(a.tags.includes("nouveau")) ||
          Date.parse(b.created_at) - Date.parse(a.created_at)
      );
    case "popular":
      // Array.prototype.sort est stable : l'ordre du catalogue est conservé à égalité.
      return list.sort((a, b) => Number(isPopular(b)) - Number(isPopular(a)));
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    default:
      return list;
  }
}

/** Recherche saisie par le visiteur, nettoyée. */
export function cleanQuery(raw?: string): string | undefined {
  return (raw ?? "").trim().slice(0, 80) || undefined;
}
