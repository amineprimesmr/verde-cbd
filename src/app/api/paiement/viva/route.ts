import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createOrderAccessToken } from "@/lib/order-access";
import { confirmVivaPayment } from "@/lib/viva-confirm";

/**
 * Retour du client après Smart Checkout (URL de succès et d'échec de la source
 * de paiement Viva). Viva ajoute s = code de commande, t = transaction.
 * Le paiement est vérifié ici aussi, sans attendre le webhook.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const orderCode = url.searchParams.get("s") ?? "";
  const transactionId = url.searchParams.get("t") ?? "";
  const admin = getSupabaseAdmin();
  if (!/^\d{10,20}$/.test(orderCode) || !admin) return NextResponse.redirect(`${origin}/panier`);

  const { data: order } = await admin
    .from("orders")
    .select("order_number")
    .eq("viva_order_code", orderCode)
    .maybeSingle();
  if (!order) return NextResponse.redirect(`${origin}/panier`);

  if (transactionId) await confirmVivaPayment(admin, transactionId);

  const token = createOrderAccessToken(order.order_number);
  return NextResponse.redirect(`${origin}/commande/${encodeURIComponent(order.order_number)}?token=${token}`);
}
