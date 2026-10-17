import type { ProductCategory, VapeSubcategory } from "@/types";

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

/** Construit une URL /boutique en conservant les paramètres non surchargés. */
export function buildShopHref(current: ShopQuery, overrides: ShopQuery = {}): string {
  const merged = { ...current, ...overrides };
  const params = new URLSearchParams();
  if (merged.category) params.set("category", merged.category);
  if (merged.subcategory && merged.category === "vapes") params.set("subcategory", merged.subcategory);
  if (merged.q && merged.q.trim()) params.set("q", merged.q.trim());
  if (merged.sort) params.set("sort", merged.sort);
  const qs = params.toString();
  return qs ? `/boutique?${qs}` : "/boutique";
}
