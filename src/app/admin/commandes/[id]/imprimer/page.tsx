import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { formatPrice } from "@/lib/utils";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Impression" };

const SELLER = [
  "PIGEON & CO — Impact Flower",
  "SAS au capital de 1 000 € · RCS Rennes 914 262 126",
  "TVA intracommunautaire FR34914262126",
  "7 rue Lucie Aubrac, 35150 Corps-Nuds",
  "contact@impactflower.fr · impactflower.fr",
];

const day = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ doc?: string }>;
}) {
  const [{ id }, { doc }] = await Promise.all([params, searchParams]);
  const { supabase } = await requireAdmin("/admin/commandes");
  const { data } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const { data: items } = await supabase
    .from("order_items")
    .select("product_name, product_sku, quantity, unit_price_cents, total_cents")
    .eq("order_id", id);
  const o = { ...data, order_items: items ?? [] };
  const invoice = doc === "facture";
  const ht = o.total_cents - o.tax_cents;

  return (
    <div className="mx-auto max-w-[800px] bg-white px-8 py-10 text-[13px] text-black print:p-0">
      <div className="mb-6 flex justify-end print:hidden">
        <PrintButton />
      </div>

      <header className="flex justify-between gap-6">
        <div>
          <p className="text-xl font-bold">{invoice ? "FACTURE" : "BON DE PRÉPARATION"}</p>
          <p className="mt-1">N° {invoice ? `F-${o.order_number}` : o.order_number}</p>
          <p>Date : {day.format(new Date(o.created_at))}</p>
        </div>
        <div className="text-right leading-snug">
          {SELLER.map((l, i) => (
            <p key={i} className={i === 0 ? "font-semibold" : ""}>
              {l}
            </p>
          ))}
        </div>
      </header>

      <section className="mt-8 grid grid-cols-2 gap-6">
        <div>
          <p className="font-semibold uppercase">Livrer à</p>
          <p className="mt-1 leading-snug">
            {o.shipping_first_name} {o.shipping_last_name}
            {o.shipping_company && <><br />{o.shipping_company}</>}
            <br />
            {o.shipping_address_line1}
            {o.shipping_address_line2 && <><br />{o.shipping_address_line2}</>}
            <br />
            {o.shipping_postal_code} {o.shipping_city} ({o.shipping_country})
            {o.shipping_phone && <><br />{o.shipping_phone}</>}
          </p>
        </div>
        {invoice && (
          <div>
            <p className="font-semibold uppercase">Facturé à</p>
            <p className="mt-1 leading-snug">
              {o.billing_first_name} {o.billing_last_name}
              <br />
              {o.billing_address_line1}
              {o.billing_address_line2 && <><br />{o.billing_address_line2}</>}
              <br />
              {o.billing_postal_code} {o.billing_city} ({o.billing_country})
              <br />
              {o.customer_email}
            </p>
          </div>
        )}
      </section>

      <table className="mt-8 w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-black text-left">
            {!invoice && <th className="w-10 py-2">✓</th>}
            <th className="py-2">Article</th>
            <th className="py-2">Réf.</th>
            <th className="py-2 text-right">Qté</th>
            {invoice && <th className="py-2 text-right">Prix unit. TTC</th>}
            {invoice && <th className="py-2 text-right">Total TTC</th>}
          </tr>
        </thead>
        <tbody>
          {o.order_items.map((it, i) => (
            <tr key={i} className="border-b border-zinc-300">
              {!invoice && <td className="py-3"><span className="inline-block h-4 w-4 border border-black" /></td>}
              <td className="py-3">{it.product_name}</td>
              <td className="py-3">{it.product_sku}</td>
              <td className={`py-3 text-right ${invoice ? "" : "text-lg font-bold"}`}>{it.quantity}</td>
              {invoice && <td className="py-3 text-right">{formatPrice(it.unit_price_cents)}</td>}
              {invoice && <td className="py-3 text-right">{formatPrice(it.total_cents)}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      {invoice ? (
        <div className="ml-auto mt-6 w-64 space-y-1">
          <p className="flex justify-between"><span>Sous-total</span><span>{formatPrice(o.subtotal_cents)}</span></p>
          <p className="flex justify-between"><span>Livraison</span><span>{o.shipping_cents ? formatPrice(o.shipping_cents) : "Offerte"}</span></p>
          <p className="flex justify-between"><span>Total HT</span><span>{formatPrice(ht)}</span></p>
          <p className="flex justify-between"><span>TVA</span><span>{formatPrice(o.tax_cents)}</span></p>
          <p className="flex justify-between border-t-2 border-black pt-1 text-base font-bold"><span>Total TTC</span><span>{formatPrice(o.total_cents)}</span></p>
          <p className="pt-2 text-xs">
            {o.payment_status === "refunded" ? "Commande remboursée." : o.payment_status === "paid" ? "Payée en ligne." : "En attente de paiement."}
          </p>
        </div>
      ) : (
        o.customer_notes && (
          <p className="mt-6 border border-black p-3"><strong>Note du client :</strong> {o.customer_notes}</p>
        )
      )}
    </div>
  );
}
