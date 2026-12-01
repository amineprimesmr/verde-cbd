"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin, restoreStock } from "@/lib/supabase/admin";
import {
  cancelBoxtalShipment,
  createBoxtalShipment,
  getBoxtalDocuments,
  getBoxtalTracking,
  isBoxtalConfigured,
  offersFor,
  subscribeBoxtalWebhooks,
} from "@/lib/boxtal";
import { applyBoxtalDocuments, applyBoxtalTracking } from "@/lib/shipping-sync";
import { getStripe } from "@/lib/stripe";
import { getMollie } from "@/lib/mollie";
import type { ActionResult } from "./actions";

const PACKAGING_GRAMS = 150;
const DEFAULT_ITEM_GRAMS = 100;

function done(message: string): ActionResult {
  revalidatePath("/admin", "layout");
  return { ok: true, message };
}

function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Erreur inconnue";
}

/** Poids estimé du colis : produits + emballage. */
async function estimateWeightKg(orderId: string) {
  const admin = getSupabaseAdmin();
  if (!admin) return 0.5;
  const { data: items } = await admin.from("order_items").select("quantity, product_id").eq("order_id", orderId);
  const ids = (items ?? []).map((i) => i.product_id).filter((x): x is string => Boolean(x));
  const { data: products } = ids.length
    ? await admin.from("products").select("id, weight_grams").in("id", ids)
    : { data: [] as { id: string; weight_grams: number | null }[] };
  const weights = new Map((products ?? []).map((p) => [p.id, p.weight_grams]));
  const grams = (items ?? []).reduce(
    (sum, i) => sum + i.quantity * ((i.product_id && weights.get(i.product_id)) || DEFAULT_ITEM_GRAMS),
    PACKAGING_GRAMS
  );
  return Math.max(0.1, Math.ceil(grams / 10) / 100);
}

export async function suggestedWeightKg(orderId: string) {
  await requireAdmin("/admin/commandes");
  return estimateWeightKg(orderId);
}

/** Commande l'étiquette chez Boxtal pour une commande payée. */
export async function createLabel(orderId: string, offerCode: string, weightKg: number): Promise<ActionResult> {
  await requireAdmin("/admin/commandes");
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, message: "Base indisponible." };
  if (!isBoxtalConfigured()) return { ok: false, message: "Boxtal n'est pas encore relié au site." };

  const { data: order } = await admin
    .from("orders")
    .select(
      "id, order_number, payment_status, status, boxtal_order_id, subtotal_cents, customer_email, shipping_first_name, shipping_last_name, shipping_company, shipping_address_line1, shipping_address_line2, shipping_postal_code, shipping_city, shipping_country, shipping_phone"
    )
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { ok: false, message: "Commande introuvable." };
  if (order.payment_status !== "paid") return { ok: false, message: "La commande doit être payée." };
  if (order.boxtal_order_id) return { ok: false, message: "Une étiquette existe déjà pour cette commande." };
  if (!offersFor(order.shipping_country).some((o) => o.code === offerCode)) {
    return { ok: false, message: "Transporteur non disponible pour ce pays." };
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 30) {
    return { ok: false, message: "Poids invalide (entre 0,1 et 30 kg)." };
  }
  if (!order.shipping_phone) return { ok: false, message: "Il manque le téléphone du client." };

  try {
    const shipment = await createBoxtalShipment({
      orderNumber: order.order_number,
      offerCode,
      weightKg,
      valueEuros: order.subtotal_cents / 100,
      recipient: {
        firstName: order.shipping_first_name,
        lastName: order.shipping_last_name,
        company: order.shipping_company,
        email: order.customer_email,
        phone: order.shipping_phone,
        line1: order.shipping_address_line1,
        line2: order.shipping_address_line2,
        postalCode: order.shipping_postal_code,
        city: order.shipping_city,
        country: order.shipping_country,
      },
    });
    await admin
      .from("orders")
      .update({
        boxtal_order_id: shipment.id,
        shipping_offer_code: offerCode,
        status: order.status === "paid" ? "processing" : order.status,
      })
      .eq("id", orderId);
    return done("Étiquette commandée. Elle apparaît ici dans quelques secondes (bouton « Actualiser » sinon).");
  } catch (err) {
    return { ok: false, message: `Boxtal a refusé l'envoi : ${errorMessage(err)}` };
  }
}

/** Relit le bordereau et le suivi chez Boxtal (si un webhook n'est pas arrivé). */
export async function refreshShipment(orderId: string): Promise<ActionResult> {
  await requireAdmin("/admin/commandes");
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, message: "Base indisponible." };
  const { data: order } = await admin.from("orders").select("boxtal_order_id").eq("id", orderId).maybeSingle();
  if (!order?.boxtal_order_id) return { ok: false, message: "Aucune étiquette pour cette commande." };
  const [documents, trackings] = await Promise.all([
    getBoxtalDocuments(order.boxtal_order_id),
    getBoxtalTracking(order.boxtal_order_id),
  ]);
  await applyBoxtalDocuments(admin, order.boxtal_order_id, documents);
  await applyBoxtalTracking(admin, order.boxtal_order_id, trackings);
  return done(documents.length ? "Envoi actualisé." : "L'étiquette n'est pas encore prête, réessayez dans un instant.");
}

/** Annule l'étiquette (avant dépôt du colis) pour pouvoir en refaire une. */
export async function cancelLabel(orderId: string): Promise<ActionResult> {
  await requireAdmin("/admin/commandes");
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, message: "Base indisponible." };
  const { data: order } = await admin.from("orders").select("boxtal_order_id, status").eq("id", orderId).maybeSingle();
  if (!order?.boxtal_order_id) return { ok: false, message: "Aucune étiquette à annuler." };
  try {
    await cancelBoxtalShipment(order.boxtal_order_id);
  } catch (err) {
    return { ok: false, message: `Annulation refusée par Boxtal : ${errorMessage(err)}` };
  }
  await admin
    .from("orders")
    .update({
      boxtal_order_id: null,
      shipping_offer_code: null,
      label_url: null,
      tracking_status: null,
      tracking_number: null,
      tracking_url: null,
    })
    .eq("id", orderId);
  return done("Étiquette annulée. Boxtal ne la facture pas si le colis n'a pas été déposé.");
}

/** Abonne le site aux bordereaux et au suivi Boxtal. */
export async function activateBoxtalTracking(): Promise<ActionResult> {
  await requireAdmin("/admin/commandes");
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://impactflower.fr").replace(/\/$/, "");
  try {
    await subscribeBoxtalWebhooks(`${site}/api/webhooks/boxtal`);
    return done("Suivi automatique activé.");
  } catch (err) {
    return { ok: false, message: errorMessage(err) };
  }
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
