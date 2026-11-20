"use server";

import { revalidatePath } from "next/cache";
import { colissimoTrackingUrl, requireAdmin } from "@/lib/admin";
import { sendShippingEmail } from "@/lib/emails";
import type { OrderStatus } from "@/types";

export type ActionResult = { ok: boolean; message: string };

/** Passe une commande en « Expédiée », enregistre le suivi et prévient le client. */
export async function shipOrder(orderId: string, trackingNumber: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin("/admin/commandes");
  const tracking = trackingNumber.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z0-9]{8,20}$/.test(tracking)) {
    return { ok: false, message: "Numéro de suivi invalide (8 à 20 lettres ou chiffres)." };
  }
  const trackingUrl = colissimoTrackingUrl(tracking);

  const { data: order, error } = await supabase
    .from("orders")
    .update({
      status: "shipped",
      tracking_number: tracking,
      tracking_url: trackingUrl,
      shipped_at: new Date().toISOString(),
    })
    .eq("id", orderId)
    .eq("payment_status", "paid")
    .select("order_number, customer_email, shipping_first_name")
    .maybeSingle();

  if (error || !order) {
    return { ok: false, message: "Impossible de mettre à jour : la commande doit être payée." };
  }

  await sendShippingEmail({
    to: order.customer_email,
    firstName: order.shipping_first_name,
    orderNumber: order.order_number,
    trackingNumber: tracking,
    trackingUrl,
  });

  revalidatePath("/admin", "layout");
  return { ok: true, message: "Commande expédiée, le client a reçu son numéro de suivi." };
}

const MANUAL_STATUSES: OrderStatus[] = ["processing", "delivered", "cancelled", "refunded"];

/** Changement de statut manuel (livrée, annulée, remboursée…). */
export async function setOrderStatus(orderId: string, status: OrderStatus): Promise<ActionResult> {
  const { supabase } = await requireAdmin("/admin/commandes");
  if (!MANUAL_STATUSES.includes(status)) return { ok: false, message: "Statut non autorisé." };

  const updates: { status: OrderStatus; delivered_at?: string; payment_status?: string } = { status };
  if (status === "delivered") updates.delivered_at = new Date().toISOString();
  if (status === "refunded") updates.payment_status = "refunded";

  const { error } = await supabase.from("orders").update(updates).eq("id", orderId);
  if (error) return { ok: false, message: "La mise à jour a échoué." };

  revalidatePath("/admin", "layout");
  return { ok: true, message: "Statut mis à jour." };
}
