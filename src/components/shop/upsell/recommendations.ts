import type { Product, ProductCategory } from "@/types";

/** Catégorie « petit panier » mise en avant dans les ventes additionnelles. */
export const ADDON_CATEGORY: ProductCategory = "accessoires";

interface PickOptions {
  /** Produits à exclure (déjà dans le panier, produit courant…). */
  excludeIds?: Iterable<string>;
  /** Catégories déjà présentes : on privilégie les autres. */
  contextCategories?: Iterable<ProductCategory>;
  limit?: number;
  maxPriceCents?: number;
  /** Nombre max de produits d'une même catégorie avant de compléter. */
  perCategory?: number;
}

function score(p: Product, context: Set<ProductCategory>) {
  let s = 0;
  if (p.category === ADDON_CATEGORY) s += 3;
  if (!context.has(p.category)) s += 2;
  if (p.is_featured) s += 0.5;
  return s;
}

/**
 * Sélection générique de produits complémentaires : accessoires et autres
 * catégories d'abord, prix bas en priorité, avec diversité de catégories.
 * Fonctionne quelle que soit la taille du catalogue.
 */
export function pickComplementaryProducts(
  catalog: Product[],
  {
    excludeIds = [],
    contextCategories = [],
    limit = 4,
    maxPriceCents,
    perCategory = 2,
  }: PickOptions = {}
): Product[] {
  const excluded = new Set(excludeIds);
  const context = new Set(contextCategories);
  const candidates = catalog
    .filter(
      (p) =>
        p.is_active &&
        p.stock > 0 &&
        !excluded.has(p.id) &&
        (maxPriceCents === undefined || p.price_cents <= maxPriceCents)
    )
    .sort(
      (a, b) =>
        score(b, context) - score(a, context) || a.price_cents - b.price_cents
    );

  const picked: Product[] = [];
  const perCat = new Map<ProductCategory, number>();
  for (const p of candidates) {
    if (picked.length >= limit) break;
    const n = perCat.get(p.category) ?? 0;
    if (n >= perCategory) continue;
    perCat.set(p.category, n + 1);
    picked.push(p);
  }
  // Complète si la diversité a trop filtré.
  for (const p of candidates) {
    if (picked.length >= limit) break;
    if (!picked.includes(p)) picked.push(p);
  }
  return picked;
}

/** Petit article idéal pour un order bump au checkout. */
export function pickOrderBump(
  catalog: Product[],
  excludeIds: Iterable<string>,
  maxPriceCents = 1500
): Product | null {
  const excluded = new Set(excludeIds);
  const pool = catalog.filter(
    (p) => p.is_active && p.stock > 0 && !excluded.has(p.id) && p.price_cents <= maxPriceCents
  );
  const accessories = pool.filter((p) => p.category === ADDON_CATEGORY);
  const source = accessories.length ? accessories : pool;
  return [...source].sort((a, b) => a.price_cents - b.price_cents)[0] ?? null;
}
