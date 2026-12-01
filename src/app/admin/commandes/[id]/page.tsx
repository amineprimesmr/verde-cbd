import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/types";
import { Badge } from "@/components/ui/badge";
import { isBoxtalConfigured, isBoxtalTestMode, offerLabel, offersFor, TRACKING_STATUS_LABELS } from "@/lib/boxtal";
import { suggestedWeightKg } from "../shipping-actions";
import { ShippingPanel } from "./shipping-panel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commande" };

const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
const COUNTRY: Record<string, string> = { FR: "France", BE: "Belgique", CH: "Suisse" };

function paymentLabel(o: { payment_method: string; stripe_session_id?: string | null; viva_order_code?: string | null; mollie_payment_id?: string | null }) {
  if (o.payment_method === "bank_transfer") return "Virement";
  if (o.stripe_session_id) return "Carte (Stripe)";
  if (o.viva_order_code) return "Carte (Viva)";
  if (o.mollie_payment_id) return "Carte (Mollie)";
  return "Carte";
}

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin("/admin/commandes");
  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();

  const { data: items } = await supabase
    .from("order_items")
    .select("product_name, product_sku, quantity, unit_price_cents, total_cents")
    .eq("order_id", id);
  const o = { ...order, order_items: items ?? [] };
  const status = o.status as OrderStatus;
  const paid = o.payment_status === "paid";
  const weight = paid ? await suggestedWeightKg(o.id) : 0.5;
  const offers = offersFor(o.shipping_country).map((x) => ({ code: x.code, label: x.label }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/admin/commandes" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Toutes les commandes
      </Link>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">{o.order_number}</h1>
          <p className="text-sm text-zinc-500">{dateFmt.format(new Date(o.created_at))}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{ORDER_STATUS_LABELS[status]}</Badge>
          <span className="text-xl font-bold">{formatPrice(o.total_cents)}</span>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <a href={`/admin/commandes/${o.id}/imprimer?doc=preparation`} target="_blank" className="rounded-full border border-zinc-300 bg-white px-4 py-2 hover:border-emerald-700">
          Bon de préparation
        </a>
        <a href={`/admin/commandes/${o.id}/imprimer?doc=facture`} target="_blank" className="rounded-full border border-zinc-300 bg-white px-4 py-2 hover:border-emerald-700">
          Facture
        </a>
      </div>

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-900">Expédition</h2>
        {o.shipping_offer_code && <p className="mt-1 text-sm text-zinc-600">{offerLabel(o.shipping_offer_code)}</p>}
        {o.tracking_status && (
          <p className="mt-2 text-sm">
            <strong>{TRACKING_STATUS_LABELS[o.tracking_status] ?? o.tracking_status}</strong>
            {o.tracking_updated_at && (
              <span className="text-zinc-500"> · mis à jour le {dateFmt.format(new Date(o.tracking_updated_at))}</span>
            )}
          </p>
        )}
        {o.tracking_number && (
          <p className="mt-1 text-sm text-zinc-600">
            Suivi :{" "}
            {o.tracking_url ? (
              <a href={o.tracking_url} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
                {o.tracking_number}
              </a>
            ) : (
              o.tracking_number
            )}
          </p>
        )}
        <div className="mt-4">
          <ShippingPanel
            orderId={o.id}
            status={status}
            paid={paid}
            refundable={paid}
            boxtalReady={isBoxtalConfigured()}
            testMode={isBoxtalTestMode()}
            offers={offers}
            defaultWeight={weight}
            hasLabel={Boolean(o.boxtal_order_id)}
            labelUrl={o.label_url ?? null}
          />
        </div>
      </section>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">Articles</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {o.order_items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  <strong>{item.quantity} ×</strong> {item.product_name}
                  <span className="ml-1 text-xs text-zinc-400">{item.product_sku}</span>
                </span>
                <span className="shrink-0">{formatPrice(item.total_cents)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-zinc-100 pt-2 text-zinc-600">
              <span>Livraison</span>
              <span>{o.shipping_cents === 0 ? "Offerte" : formatPrice(o.shipping_cents)}</span>
            </li>
            <li className="flex justify-between font-semibold">
              <span>Total</span>
              <span>{formatPrice(o.total_cents)}</span>
            </li>
          </ul>
          <p className="mt-3 text-sm text-zinc-500">
            Paiement : {paymentLabel(o)} ·{" "}
            {o.payment_status === "paid" ? "payé" : o.payment_status === "refunded" ? "remboursé" : o.payment_status === "failed" ? "échoué" : "en attente"}
          </p>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">Client</h2>
          <p className="mt-3 text-sm leading-relaxed">
            <strong>
              {o.shipping_first_name} {o.shipping_last_name}
            </strong>
            {o.shipping_company && <><br />{o.shipping_company}</>}
            <br />
            {o.shipping_address_line1}
            {o.shipping_address_line2 && <><br />{o.shipping_address_line2}</>}
            <br />
            {o.shipping_postal_code} {o.shipping_city}
            <br />
            {COUNTRY[o.shipping_country] ?? o.shipping_country}
          </p>
          <p className="mt-2 text-sm text-zinc-600">
            {o.shipping_phone && (
              <>
                <a href={`tel:${o.shipping_phone}`} className="text-emerald-700 hover:underline">{o.shipping_phone}</a>
                <br />
              </>
            )}
            <a href={`mailto:${o.customer_email}`} className="text-emerald-700 hover:underline">{o.customer_email}</a>
          </p>
          {o.customer_notes && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Note : {o.customer_notes}</p>
          )}
        </section>
      </div>
    </div>
  );
}
