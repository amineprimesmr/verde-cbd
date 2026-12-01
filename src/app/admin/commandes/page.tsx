import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/types";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commandes" };

const FILTERS = [
  { id: "a-expedier", label: "À expédier" },
  { id: "expediees", label: "Expédiées" },
  { id: "toutes", label: "Toutes les commandes payées" },
  { id: "non-abouties", label: "Paiements non aboutis" },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

interface AdminOrder {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total_cents: number;
  shipping_cents: number;
  created_at: string;
  customer_email: string;
  customer_notes: string | null;
  shipping_first_name: string;
  shipping_last_name: string;
  shipping_company: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_postal_code: string;
  shipping_city: string;
  shipping_country: string;
  shipping_phone: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  order_items: { product_name: string; product_sku: string; quantity: number; total_cents: number }[] | null;
}

const COUNTRY: Record<string, string> = { FR: "France", BE: "Belgique", CH: "Suisse" };

export default async function AdminCommandesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string }>;
}) {
  const { supabase } = await requireAdmin("/admin/commandes");
  const { filtre } = await searchParams;
  const filter: FilterId = FILTERS.some((f) => f.id === filtre) ? (filtre as FilterId) : "a-expedier";

  let query = supabase
    .from("orders")
    .select("*, order_items(product_name, product_sku, quantity, total_cents)")
    .order("created_at", { ascending: filter === "a-expedier" })
    .limit(200);
  if (filter === "a-expedier") query = query.eq("payment_status", "paid").in("status", ["paid", "processing"]);
  if (filter === "expediees") query = query.in("status", ["shipped", "delivered"]);
  if (filter === "toutes") query = query.in("payment_status", ["paid", "refunded"]);
  if (filter === "non-abouties") query = query.in("payment_status", ["pending", "failed"]);

  const { data, error } = await query;
  const orders = data as unknown as AdminOrder[] | null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 sm:text-3xl">Commandes</h1>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={`/admin/commandes?filtre=${f.id}`}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm ${
              f.id === filter
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-emerald-700"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {filter === "non-abouties" && (
        <p className="mt-4 text-sm text-zinc-500">
          Paniers où le client a ouvert le paiement sans le terminer. Rien à expédier ; le stock est remis
          automatiquement quand le paiement expire.
        </p>
      )}

      {error && <p className="mt-6 text-red-600">Impossible de charger les commandes.</p>}

      <div className="mt-6 space-y-4">
        {orders?.map((order) => {
          const status = order.status as OrderStatus;
          const paid = order.payment_status === "paid";
          return (
            <article
              key={order.id}
              id={order.order_number}
              className="scroll-mt-24 rounded-xl border border-zinc-200 bg-white p-5"
            >
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/admin/commandes/${order.id}`} className="font-semibold text-zinc-900 hover:text-emerald-700 hover:underline">
                    {order.order_number}
                  </Link>
                  <p className="text-sm text-zinc-500">{dateFmt.format(new Date(order.created_at))}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{ORDER_STATUS_LABELS[status]}</Badge>
                  {!paid && <Badge variant="secondary">Paiement {order.payment_status === "failed" ? "échoué" : "non terminé"}</Badge>}
                  <span className="text-lg font-bold">{formatPrice(order.total_cents)}</span>
                </div>
              </header>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Articles</h2>
                  <ul className="mt-2 space-y-1 text-sm">
                    {order.order_items?.map((item, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span>
                          <strong>{item.quantity} ×</strong> {item.product_name}
                          <span className="ml-1 text-xs text-zinc-400">{item.product_sku}</span>
                        </span>
                        <span className="shrink-0 text-zinc-600">{formatPrice(item.total_cents)}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 text-zinc-500">
                      <span>Livraison</span>
                      <span>{order.shipping_cents === 0 ? "Offerte" : formatPrice(order.shipping_cents)}</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Livrer à</h2>
                  <p className="mt-2 text-sm leading-relaxed">
                    <strong>
                      {order.shipping_first_name} {order.shipping_last_name}
                    </strong>
                    {order.shipping_company && <><br />{order.shipping_company}</>}
                    <br />
                    {order.shipping_address_line1}
                    {order.shipping_address_line2 && <><br />{order.shipping_address_line2}</>}
                    <br />
                    {order.shipping_postal_code} {order.shipping_city}
                    <br />
                    {COUNTRY[order.shipping_country] ?? order.shipping_country}
                  </p>
                  <p className="mt-2 text-sm text-zinc-600">
                    {order.shipping_phone && <>{order.shipping_phone} · </>}
                    <a href={`mailto:${order.customer_email}`} className="text-emerald-700 hover:underline">
                      {order.customer_email}
                    </a>
                  </p>
                  {order.customer_notes && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      Note du client : {order.customer_notes}
                    </p>
                  )}
                </div>
              </div>

              {order.tracking_number && (
                <p className="mt-4 text-sm text-zinc-600">
                  Suivi :{" "}
                  <a href={order.tracking_url ?? "#"} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
                    {order.tracking_number}
                  </a>
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4">
                <Link
                  href={`/admin/commandes/${order.id}`}
                  className="inline-flex h-10 items-center rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  {paid && (status === "paid" || status === "processing") ? "Préparer et expédier" : "Ouvrir la commande"}
                </Link>
                {(order as { label_url?: string | null }).label_url && (
                  <a href={(order as { label_url?: string | null }).label_url!} target="_blank" rel="noreferrer" className="text-sm text-emerald-700 hover:underline">
                    Imprimer l&apos;étiquette
                  </a>
                )}
              </div>
            </article>
          );
        })}

        {!error && !orders?.length && (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-12 text-center text-zinc-500">
            {filter === "a-expedier" ? "Aucune commande à expédier." : "Aucune commande ici."}
          </p>
        )}
      </div>
    </div>
  );
}
