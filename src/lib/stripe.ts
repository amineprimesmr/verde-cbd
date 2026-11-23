/**
 * Stripe Checkout — serveur uniquement.
 * Variables : STRIPE_SECRET_KEY (clé restreinte rk_… de préférence, sinon sk_…)
 * et STRIPE_WEBHOOK_SECRET (whsec_…, secret de signature du webhook).
 */
import Stripe from "stripe";

let client: Stripe | null = null;

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function getStripe(): Stripe | null {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

/** Crée la page de paiement hébergée par Stripe, au montant total recalculé côté serveur. */
export async function createStripeCheckout(params: {
  amountCents: number;
  orderNumber: string;
  orderId: string;
  email: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ sessionId: string; checkoutUrl: string }> {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe non configuré");
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: params.email,
      client_reference_id: params.orderNumber,
      locale: "fr",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: params.amountCents,
            product_data: { name: `Commande ${params.orderNumber} — Impact Flower` },
          },
        },
      ],
      metadata: { order_number: params.orderNumber, order_id: params.orderId },
      payment_intent_data: {
        description: `Commande ${params.orderNumber} — Impact Flower`,
        metadata: { order_number: params.orderNumber },
      },
      // 30 min, comme Viva : le stock réservé est rendu ensuite.
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
    },
    { idempotencyKey: `checkout-${params.orderNumber}` }
  );
  if (!session.url) throw new Error("Stripe : session sans URL");
  return { sessionId: session.id, checkoutUrl: session.url };
}
