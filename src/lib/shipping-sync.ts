/** Applique les bordereaux et le suivi Boxtal aux commandes — serveur uniquement. */
import type { AdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import type { BoxtalDocument, BoxtalTracking } from "@/lib/boxtal";
import { offerLabel } from "@/lib/boxtal";
import { sendShippingEmail } from "@/lib/emails";

type OrderUpdate = Database["public"]["Tables"]["orders"]["Update"];

const MOVING = new Set(["SHIPPED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "FAILED_ATTEMPT", "REACHED_DELIVERY_PICKUP_POINT"]);

export async function applyBoxtalDocuments(admin: AdminClient, boxtalOrderId: string, documents: BoxtalDocument[]) {
  const label = documents.find((d) => d.type === "LABEL") ?? documents[0];
  if (!label?.url) return;
  await admin.from("orders").update({ label_url: label.url }).eq("boxtal_order_id", boxtalOrderId);
}

/**
 * Met à jour le suivi. Au premier mouvement du colis, la commande passe en
 * « Expédiée » et le client reçoit son lien ; à la livraison, en « Livrée ».
 */
export async function applyBoxtalTracking(admin: AdminClient, boxtalOrderId: string, trackings: BoxtalTracking[]) {
  const t = trackings.find((x) => x.trackingNumber) ?? trackings[0];
  if (!t) return;

  const { data: order } = await admin
    .from("orders")
    .select("id, order_number, status, customer_email, shipping_first_name, tracking_number, shipping_offer_code")
    .eq("boxtal_order_id", boxtalOrderId)
    .maybeSingle();
  if (!order) return;

  const updates: OrderUpdate = {
    tracking_status: t.status ?? null,
    tracking_updated_at: new Date().toISOString(),
  };
  if (t.trackingNumber) updates.tracking_number = t.trackingNumber;
  if (t.packageTrackingUrl) updates.tracking_url = t.packageTrackingUrl;

  const moving = t.status ? MOVING.has(t.status) || t.status === "DELIVERED" : false;
  const becomesShipped = moving && (order.status === "paid" || order.status === "processing");
  if (becomesShipped) {
    updates.status = "shipped";
    updates.shipped_at = new Date().toISOString();
  }
  if (t.status === "DELIVERED" && order.status !== "delivered") {
    updates.status = "delivered";
    updates.delivered_at = new Date().toISOString();
  }

  await admin.from("orders").update(updates).eq("id", order.id);

  const trackingNumber = t.trackingNumber ?? order.tracking_number;
  if (becomesShipped && trackingNumber) {
    await sendShippingEmail({
      to: order.customer_email,
      firstName: order.shipping_first_name,
      orderNumber: order.order_number,
      trackingNumber,
      trackingUrl: t.packageTrackingUrl ?? "",
      carrier: offerLabel(order.shipping_offer_code).split(" ")[0] || undefined,
    });
  }
}
