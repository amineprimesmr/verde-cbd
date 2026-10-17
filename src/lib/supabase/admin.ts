import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

if (typeof window !== "undefined") {
  throw new Error("src/lib/supabase/admin.ts ne doit jamais être importé côté client.");
}

export type AdminClient = SupabaseClient<Database>;

/**
 * Client Supabase service_role — serveur uniquement (route handlers).
 * Contourne la RLS : ne jamais l'utiliser avec des données non validées.
 * Renvoie null si Supabase ou la clé service_role ne sont pas configurés.
 */
export function getSupabaseAdmin(): AdminClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

type StockLine = { product_id: string; quantity: number };

async function callDecrement(admin: AdminClient, productId: string, qty: number) {
  // decrement_stock n'est pas dans les types générés : appel non typé.
  const { data, error } = await (admin.rpc as unknown as (
    fn: string,
    args: Record<string, unknown>
  ) => Promise<{ data: boolean | null; error: { message: string } | null }>)(
    "decrement_stock",
    { p_product_id: productId, p_qty: qty }
  );
  if (error) throw new Error(error.message);
  return data === true;
}

/**
 * Réserve le stock de façon atomique. En cas d'échec sur une ligne, le stock
 * déjà décrémenté est restitué et la fonction renvoie l'id du produit fautif.
 */
export async function reserveStock(
  admin: AdminClient,
  lines: StockLine[]
): Promise<{ ok: true } | { ok: false; productId: string }> {
  const done: StockLine[] = [];
  for (const line of lines) {
    let ok = false;
    try {
      ok = await callDecrement(admin, line.product_id, line.quantity);
    } catch (e) {
      console.error("decrement_stock error:", e);
    }
    if (!ok) {
      await restoreStock(admin, done);
      return { ok: false, productId: line.product_id };
    }
    done.push(line);
  }
  return { ok: true };
}

/** Restitue du stock (quantité négative passée à decrement_stock). */
export async function restoreStock(admin: AdminClient, lines: StockLine[]) {
  for (const line of lines) {
    try {
      await callDecrement(admin, line.product_id, -line.quantity);
    } catch (e) {
      console.error("restore stock error:", e);
    }
  }
}
