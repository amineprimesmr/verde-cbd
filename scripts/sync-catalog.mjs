import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { STATIC_PRODUCTS, STATIC_SHIPPING_RATES } from "../src/lib/data/catalog.ts";

process.loadEnvFile(".env.local");
const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const existing = await client.from("products").select("*");
if (existing.error) throw new Error(existing.error.message);
fs.mkdirSync(".vercel", { recursive: true });
fs.writeFileSync(".vercel/catalog-before-sync.json", JSON.stringify(existing.data, null, 2));
const bySlug = new Map(existing.data.map((p) => [p.slug, p]));
const rows = STATIC_PRODUCTS.map(({ id, detail_images, ...product }) => {
  void id; void detail_images;
  const previous = bySlug.get(product.slug);
  return { ...product, stock: previous?.stock ?? product.stock, id: previous?.id ?? crypto.randomUUID() };
});
const result = await client.from("products").upsert(rows, { onConflict: "slug" });
if (result.error) throw new Error(result.error.message);
const keep = new Set(STATIC_PRODUCTS.map((p) => p.slug));
const stale = existing.data.filter((p) => !keep.has(p.slug)).map((p) => p.slug);
const disabled = stale.length ? await client.from("products").update({ is_active: false }).in("slug", stale) : { error: null };
if (disabled.error) throw new Error(disabled.error.message);
const check = await client.from("products").select("slug", { count: "exact" }).eq("is_active", true);
if (check.error || check.count !== STATIC_PRODUCTS.length) throw new Error("Catalogue verification failed");
// Tarifs de livraison : on désactive les anciens et on insère la grille du catalogue.
const offRates = await client.from("shipping_rates").update({ is_active: false }).eq("is_active", true);
if (offRates.error) throw new Error(offRates.error.message);
const newRates = await client.from("shipping_rates").insert(STATIC_SHIPPING_RATES.map(({ id, ...r }) => { void id; return { ...r, is_active: true }; }));
if (newRates.error) throw new Error(newRates.error.message);
console.log(`Catalogue synchronisé : ${check.count} références actives. Stocks existants préservés.`);
