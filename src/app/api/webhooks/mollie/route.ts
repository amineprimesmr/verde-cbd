import { NextResponse } from "next/server";
import { getMollie } from "@/lib/mollie";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { failPendingOrder, markOrderPaid } from "@/lib/order-payment";

export async function POST(request: Request) {
  const mollie = getMollie();
  if (!mollie) {
    return NextResponse.json({ received: true });
  }

  const formData = await request.formData();
  const paymentId = formData.get("id");

  if (typeof paymentId !== "string") {
    return NextResponse.json({ error: "Missing payment id" }, { status: 400 });
  }

  // Le statut est toujours relu chez Mollie : le corps du webhook n'est pas fiable.
  const payment = await mollie.payments.get(paymentId);
  const orderNumber = payment.metadata
    ? (payment.metadata as { order_number?: string }).order_number
    : undefined;

  const admin = getSupabaseAdmin();
  if (!orderNumber || !admin) {
    if (orderNumber) console.error("Webhook Mollie : SUPABASE_SERVICE_ROLE_KEY manquante.");
    return NextResponse.json({ received: true });
  }

  if (payment.status === "paid") {
    await markOrderPaid(admin, orderNumber, { column: "mollie_payment_id", value: paymentId });
  } else if (["expired", "canceled", "failed"].includes(payment.status)) {
    const { data: order } = await admin
      .from("orders")
      .select("id")
      .eq("order_number", orderNumber)
      .eq("mollie_payment_id", paymentId)
      .maybeSingle();
    if (order) await failPendingOrder(admin, order.id);
  }

  return NextResponse.json({ received: true });
}
