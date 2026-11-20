import { cache } from "react";
import type { Product, ProductCategory, ShippingRate, VapeSubcategory } from "@/types";
import {
  STATIC_PRODUCTS,
  STATIC_SHIPPING_RATES,
} from "@/lib/data/catalog";
import { isSupabaseConfigured, withTimeout } from "@/lib/supabase/config";
import { COMMERCE_ENABLED } from "@/lib/commerce";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Le catalogue est public : lecture avec la clé anonyme, sans cookies. Les pages
 * restent ainsi générées statiquement (ISR) au lieu d'être rendues à chaque visite.
 */
function publicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
}

// Le build génère des dizaines de pages en parallèle : délai plus large.
const DB_TIMEOUT_MS = process.env.NEXT_PHASE === "phase-production-build" ? 15000 : 3000;

function isAllowedProduct(product: Product): boolean {
  return !/h4[-\s]?cbd|h2[-\s]?cbd|hhc|thcp|puff|jetable/i.test(
    `${product.name} ${product.slug} ${product.tags.join(" ")}`
  );
}

// Le catalogue du code reste la référence pour l'ordre d'affichage et les photos de détail.
const STATIC_INDEX = new Map(STATIC_PRODUCTS.map((p, i) => [p.slug, i]));
const byCatalogOrder = (a: Product, b: Product) =>
  (STATIC_INDEX.get(a.slug) ?? Infinity) - (STATIC_INDEX.get(b.slug) ?? Infinity);

function mapDbProduct(row: Record<string, unknown>): Product {
  const known = STATIC_PRODUCTS[STATIC_INDEX.get(row.slug as string) ?? -1];
  return {
    detail_images: known?.detail_images,
    id: row.id as string,
    name: row.name as string,
    slug: row.slug as string,
    description: row.description as string,
    short_description: row.short_description as string,
    category: row.category as ProductCategory,
    price_cents: row.price_cents as number,
    compare_at_price_cents: row.compare_at_price_cents as number | null,
    thc_percent: Number(row.thc_percent),
    cbd_percent: Number(row.cbd_percent),
    weight_grams: row.weight_grams == null ? null : Number(row.weight_grams),
    stock: row.stock as number,
    sku: row.sku as string,
    image_url: row.image_url as string,
    images: (row.images as string[]) || [],
    coa_url: row.coa_url as string | null,
    is_featured: row.is_featured as boolean,
    is_active: row.is_active as boolean,
    tags: (row.tags as string[]) || [],
    created_at: row.created_at as string,
  };
}

function filterStaticProducts(options?: {
  category?: ProductCategory;
  subcategory?: VapeSubcategory;
  featured?: boolean;
  search?: string;
}): Product[] {
  let products = STATIC_PRODUCTS.filter((p) => p.is_active);

  if (options?.category) {
    products = products.filter((p) => p.category === options.category);
  }
  if (options?.subcategory) {
    products = products.filter((p) => p.tags.includes(options.subcategory!));
  }
  if (options?.featured) {
    products = products.filter((p) => p.is_featured);
  }
  if (options?.search) {
    const q = options.search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  return products;
}

async function fetchProductsFromDb(options?: {
  category?: ProductCategory;
  subcategory?: VapeSubcategory;
  featured?: boolean;
  search?: string;
}): Promise<Product[] | null> {
  if (!COMMERCE_ENABLED || !isSupabaseConfigured()) return null;

  try {
    const supabase = publicClient();
    let query = supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (options?.category) {
      query = query.eq("category", options.category);
    }
    if (options?.subcategory) {
      query = query.contains("tags", [options.subcategory]);
    }
    if (options?.featured) {
      query = query.eq("is_featured", true);
    }
    if (options?.search) {
      query = query.or(
        `name.ilike.%${options.search}%,description.ilike.%${options.search}%`
      );
    }

    const result = await withTimeout(
      query.then((response) => response),
      DB_TIMEOUT_MS,
      null
    );

    if (result && !result.error && result.data) {
      return result.data.map(mapDbProduct).filter(isAllowedProduct).sort(byCatalogOrder);
    }
  } catch {
    // fallback to static catalog
  }

  return null;
}

export const getProducts = cache(async (options?: {
  category?: ProductCategory;
  subcategory?: VapeSubcategory;
  featured?: boolean;
  search?: string;
}): Promise<Product[]> => {
  const fromDb = await fetchProductsFromDb(options);
  if (fromDb) return fromDb;
  if (COMMERCE_ENABLED) throw new Error("Le catalogue est momentanément indisponible.");
  return filterStaticProducts(options);
});

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  if (COMMERCE_ENABLED && isSupabaseConfigured()) {
    try {
      const supabase = publicClient();
      const query = supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      const result = await withTimeout(
        query.then((response) => response),
        DB_TIMEOUT_MS,
        null
      );

      if (result && !result.error && result.data) {
        const product = mapDbProduct(result.data);
        return isAllowedProduct(product) ? product : null;
      }
    } catch {
      // fallback
    }
  }

  if (COMMERCE_ENABLED) return null;
  return STATIC_PRODUCTS.find((p) => p.slug === slug && p.is_active) ?? null;
});

export async function getShippingRates(
  subtotalCents: number
): Promise<ShippingRate[]> {
  let rates = STATIC_SHIPPING_RATES;

  if (isSupabaseConfigured()) {
    try {
      const supabase = publicClient();
      const query = supabase
        .from("shipping_rates")
        .select("*")
        .eq("is_active", true);

      const result = await withTimeout(
        query.then((response) => response),
        DB_TIMEOUT_MS,
        null
      );

      if (result && !result.error && result.data && result.data.length > 0) {
        rates = result.data.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          price_cents: r.price_cents,
          min_order_cents: r.min_order_cents,
          estimated_days: r.estimated_days,
        }));
      }
    } catch {
      // fallback
    }
  }

  return rates.filter((r) => subtotalCents >= r.min_order_cents && !/relais|mondial/i.test(r.name));
}

export { CATEGORIES, VAPE_SUBCATEGORIES, getBestShippingRate } from "@/lib/data/catalog";
