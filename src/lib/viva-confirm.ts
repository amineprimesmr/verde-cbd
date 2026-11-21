import type { AdminClient } from "@/lib/supabase/admin";
import { getVivaTransaction } from "@/lib/viva";
import { markOrderPaid } from "@/lib/order-payment";

/** Relit la transaction chez Viva et, si elle est réglée au bon montant, marque la commande payée. */
export async function confirmVivaPayment(
  admin: AdminClient,
  transactionId: string
): Promise<"paid" | "ignored" | "retry"> {
  const tx = await getVivaTransaction(transactionId);
  if (!tx) return "retry";
  if (tx.statusId !== "F" || !tx.orderCode) return "ignored";

  const { data: order } = await admin
    .from("orders")
    .select("order_number, total_cents")
    .eq("viva_order_code", tx.orderCode)
    .maybeSingle();
  if (!order) return "ignored";
  if (tx.amountCents !== order.total_cents) {
    console.error(`Viva : montant ${tx.amountCents} ≠ commande ${order.total_cents} (${order.order_number})`);
    return "ignored";
  }
  await markOrderPaid(admin, order.order_number, { column: "viva_order_code", value: tx.orderCode });
  return "paid";
}
