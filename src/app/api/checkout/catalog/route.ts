import { NextResponse } from "next/server";
import { getProducts } from "@/lib/data/products";

/**
 * Liste légère des produits disponibles, utilisée côté client pour les
 * recommandations (drawer, fiche produit, order bump) et pour resynchroniser
 * prix/stock du panier persisté.
 */
export async function GET() {
  const products = await getProducts();
  const payload = products
    .filter((p) => p.is_active)
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: "",
      short_description: p.short_description,
      category: p.category,
      price_cents: p.price_cents,
      compare_at_price_cents: p.compare_at_price_cents,
      thc_percent: p.thc_percent,
      cbd_percent: p.cbd_percent,
      weight_grams: p.weight_grams,
      stock: p.stock,
      sku: p.sku,
      image_url: p.image_url,
      images: [],
      coa_url: p.coa_url,
      is_featured: p.is_featured,
      is_active: p.is_active,
      tags: p.tags,
      created_at: p.created_at,
    }));

  return NextResponse.json(
    { products: payload },
    { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } }
  );
}
