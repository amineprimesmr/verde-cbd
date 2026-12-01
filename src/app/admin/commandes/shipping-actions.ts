"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin, restoreStock } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { getMollie } from "@/lib/mollie";
import type { ActionResult } from "./actions";

function done(message: string): ActionResult {
  revalidatePath("/admin", "layout");
  return { ok: true, message };
}

function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Erreur inconnue";
}

/** Rembourse réellement le client (Stripe ou Mollie) puis met la commande à jour. */
export async function refundOrder(orderId: string): Promise<ActionResult> {
  await requireAdmin("/admin/commandes");
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, message: "Base indisponible." };
  const { data: order } = await admin
    .from("orders")
    .select("id, status, payment_status, payment_method, total_cents, stripe_session_id, mollie_payment_id, viva_order_code")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { ok: false, message: "Commande introuvable." };
  if (order.payment_status !== "paid") return { ok: false, message: "Seule une commande payée peut être remboursée." };

  try {
    if (order.stripe_session_id) {
      const stripe = getStripe();
      if (!stripe) return { ok: false, message: "Stripe n'est pas configuré." };
      const session = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      if (!intent) return { ok: false, message: "Paiement Stripe introuvable." };
      await stripe.refunds.create({ payment_intent: intent }, { idempotencyKey: `refund-${order.id}` });
    } else if (order.mollie_payment_id) {
      const mollie = getMollie();
      if (!mollie) return { ok: false, message: "Mollie n'est pas configuré." };
      await mollie.paymentRefunds.create({
        paymentId: order.mollie_payment_id,
        amount: { currency: "EUR", value: (order.total_cents / 100).toFixed(2) },
      });
    } else if (order.viva_order_code) {
      return {
        ok: false,
        message:
          "Paiement Viva : remboursez depuis votre espace Viva (Ventes > la transaction > Rembourser), puis utilisez « Marquer comme remboursée ».",
      };
    } else {
      return {
        ok: false,
        message: "Paiement par virement : faites le virement de retour depuis votre banque, puis « Marquer comme remboursée ».",
      };
    }
  } catch (err) {
    return { ok: false, message: `Le remboursement a échoué : ${errorMessage(err)}` };
  }

  await admin
    .from("orders")
    .update({ payment_status: "refunded", status: "refunded", refunded_at: new Date().toISOString() })
    .eq("id", orderId);

  // Colis jamais parti : le stock revient en vente.
  if (order.status === "paid" || order.status === "processing") {
    const { data: items } = await admin.from("order_items").select("product_id, quantity").eq("order_id", orderId);
    await restoreStock(
      admin,
      (items ?? []).flatMap((i) => (i.product_id ? [{ product_id: i.product_id, quantity: i.quantity }] : []))
    );
  }
  return done("Client remboursé. L'argent arrive sur sa carte sous 5 à 10 jours.");
}
