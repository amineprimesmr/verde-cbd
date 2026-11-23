/** Transitions de paiement communes à Mollie, Viva et Stripe — serveur uniquement. */
import type { AdminClient } from "@/lib/supabase/admin";
import { restoreStock } from "@/lib/supabase/admin";
import { sendNewOrderNotificationEmail, sendOrderConfirmationEmail } from "@/lib/emails";

type Match = { column: "mollie_payment_id" | "viva_order_code" | "stripe_session_id"; value: string };

/**
 * Passe la commande en payée puis envoie la confirmation au client et l'alerte
 * à la boutique. Transition conditionnelle : un appel rejoué n'envoie rien deux fois.
 */
export async function markOrderPaid(admin: AdminClient, orderNumber: string, match: Match) {
  const { data: order } = await admin
    .from("orders")
    .update({ payment_status: "paid", status: "processing" })
    .eq("order_number", orderNumber)
    .eq(match.column, match.value)
    .neq("payment_status", "paid")
    .select(
      "id, customer_email, total_cents, shipping_cents, customer_notes, shipping_first_name, shipping_last_name, shipping_company, shipping_address_line1, shipping_address_line2, shipping_postal_code, shipping_city, shipping_country, shipping_phone"
    )
    .maybeSingle();
  if (!order) return false;

  const { data: items } = await admin
    .from("order_items")
    .select("product_name, quantity, unit_price_cents, total_cents")
    .eq("order_id", order.id);

  await sendOrderConfirmationEmail({
    to: order.customer_email,
    orderNumber,
    items: items ?? [],
    totalCents: order.total_cents,
  });
  await sendNewOrderNotificationEmail({
    orderNumber,
    items: items ?? [],
    totalCents: order.total_cents,
    shippingCents: order.shipping_cents,
    customerEmail: order.customer_email,
    notes: order.customer_notes,
    shipping: {
      name: `${order.shipping_first_name} ${order.shipping_last_name}`,
      company: order.shipping_company,
      line1: order.shipping_address_line1,
      line2: order.shipping_address_line2,
      postalCode: order.shipping_postal_code,
      city: order.shipping_city,
      country: order.shipping_country,
      phone: order.shipping_phone,
    },
  });
  return true;
}

/** Annule une commande encore en attente et remet son stock. */
export async function failPendingOrder(admin: AdminClient, orderId: string) {
  const { data: order } = await admin
    .from("orders")
    .update({ payment_status: "failed", status: "cancelled" })
    .eq("id", orderId)
    .eq("payment_status", "pending")
    .select("id")
    .maybeSingle();
  if (!order) return false;
  const { data: items } = await admin
    .from("order_items")
    .select("product_id, quantity")
    .eq("order_id", orderId);
  await restoreStock(
    admin,
    (items ?? []).flatMap((i) => (i.product_id ? [{ product_id: i.product_id, quantity: i.quantity }] : []))
  );
  return true;
}

/**
 * Viva ne prévient pas quand une commande de paiement expire (30 min) : les
 * commandes carte restées en attente plus de 45 min sont annulées et leur stock remis.
 */
export async function expireStalePendingOrders(admin: AdminClient) {
  const cutoff = new Date(Date.now() - 45 * 60_000).toISOString();
  const { data } = await admin
    .from("orders")
    .select("id")
    .eq("payment_status", "pending")
    .eq("payment_method", "card")
    .not("viva_order_code", "is", null)
    .lt("created_at", cutoff)
    .limit(50);
  for (const o of data ?? []) await failPendingOrder(admin, o.id);
  return data?.length ?? 0;
}
