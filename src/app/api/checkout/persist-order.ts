import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import {
  getSupabaseAdmin,
  reserveStock,
  restoreStock,
  type AdminClient,
} from "@/lib/supabase/admin";
import type { PricedLine } from "@/lib/pricing";
import type { Database } from "@/types/database";

type OrderInsert = Database["public"]["Tables"]["orders"]["Insert"];

export type PersistResult =
  | { ok: true; orderId: string | null; admin: AdminClient | null }
  | { ok: false; status: number; error: string };

/** Utilisateur connecté (lecture seule via le client à cookies). */
export async function getCurrentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Réserve le stock puis enregistre commande + lignes avec le client
 * service_role (la RLS interdit ces écritures au rôle anon).
 * Sans Supabase configuré (dev local), rien n'est persisté.
 */
export async function persistOrder(
  orderData: OrderInsert,
  lines: PricedLine[]
): Promise<PersistResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 503, error: "Le service de commande est momentanément indisponible." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    console.error("SUPABASE_SERVICE_ROLE_KEY manquante : commande non enregistrée.");
    return { ok: false, status: 500, error: "Le service de commande est momentanément indisponible." };
  }

  const reserved = await reserveStock(admin, lines);
  if (!reserved.ok) {
    const line = lines.find((l) => l.product_id === reserved.productId);
    return {
      ok: false,
      status: 409,
      error: `« ${line?.product_name ?? "Un article"} » vient de passer en rupture de stock. Ajustez votre panier puis réessayez.`,
    };
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert(orderData)
    .select("id")
    .single();

  if (orderError || !order) {
    console.error("Order insert error:", orderError);
    await restoreStock(admin, lines);
    return { ok: false, status: 500, error: "Erreur lors de la création de la commande. Aucun paiement n'a été effectué." };
  }

  const { error: itemsError } = await admin
    .from("order_items")
    .insert(lines.map((line) => ({ order_id: order.id, ...line })));

  if (itemsError) {
    console.error("Order items error:", itemsError);
    await cancelOrder(admin, order.id, lines);
    return { ok: false, status: 500, error: "Erreur lors de la création de la commande. Aucun paiement n'a été effectué." };
  }

  return { ok: true, orderId: order.id, admin };
}

/** Annule une commande non payée et restitue son stock. */
export async function cancelOrder(admin: AdminClient, orderId: string, lines: PricedLine[]) {
  await admin
    .from("orders")
    .update({ status: "cancelled", payment_status: "failed" })
    .eq("id", orderId);
  await restoreStock(admin, lines);
}
