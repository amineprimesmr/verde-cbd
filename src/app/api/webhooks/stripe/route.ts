import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { failPendingOrder, markOrderPaid } from "@/lib/order-payment";

/**
 * Événements Stripe Checkout. La signature est vérifiée avant tout traitement ;
 * la commande n'est marquée payée que si le montant correspond.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "Stripe non configuré" }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signature manquante" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Base indisponible" }, { status: 500 });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status === "unpaid") break; // paiement différé : on attend async_payment_succeeded
      const orderNumber = session.metadata?.order_number;
      if (!orderNumber) break;
      const { data: order } = await admin
        .from("orders")
        .select("total_cents")
        .eq("order_number", orderNumber)
        .eq("stripe_session_id", session.id)
        .maybeSingle();
      if (!order) break;
      if (session.amount_total !== order.total_cents || session.currency !== "eur") {
        console.error(`Stripe : montant ${session.amount_total} ≠ commande ${order.total_cents} (${orderNumber})`);
        break;
      }
      await markOrderPaid(admin, orderNumber, { column: "stripe_session_id", value: session.id });
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      const { data: order } = await admin
        .from("orders")
        .select("id")
        .eq("stripe_session_id", session.id)
        .maybeSingle();
      if (order) await failPendingOrder(admin, order.id);
      break;
    }
  }

  return NextResponse.json({ received: true });
}
