import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { expireStalePendingOrders } from "@/lib/order-payment";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/types";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

export default async function AdminDashboard() {
  const { supabase } = await requireAdmin();
  const service = getSupabaseAdmin();
  if (service) await expireStalePendingOrders(service).catch(() => 0);

  const now = new Date();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();

  const [paidRes, toShipRes, recentRes, lowStockRes] = await Promise.all([
    supabase.from("orders").select("total_cents, created_at").eq("payment_status", "paid"),
    supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("payment_status", "paid")
      .in("status", ["paid", "processing"]),
    supabase
      .from("orders")
      .select("id, order_number, customer_email, status, payment_status, total_cents, created_at, shipping_first_name, shipping_last_name")
      .neq("payment_status", "pending")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("products")
      .select("id, name, stock")
      .eq("is_active", true)
      .lte("stock", 5)
      .order("stock", { ascending: true })
      .limit(10),
  ]);

  const paid = paidRes.data ?? [];
  const sum = (rows: { total_cents: number }[]) => rows.reduce((s, o) => s + o.total_cents, 0);
  const month = paid.filter((o) => o.created_at >= startOfMonth);
  const today = paid.filter((o) => o.created_at >= startOfDay);
  const toShip = toShipRes.count ?? 0;

  const stats = [
    { label: "À expédier", value: String(toShip), hint: "commandes payées à envoyer", href: "/admin/commandes" },
    { label: "Aujourd'hui", value: formatPrice(sum(today)), hint: `${today.length} commande${today.length > 1 ? "s" : ""}` },
    { label: "Ce mois-ci", value: formatPrice(sum(month)), hint: `${month.length} commande${month.length > 1 ? "s" : ""}` },
    { label: "Depuis l'ouverture", value: formatPrice(sum(paid)), hint: `${paid.length} commande${paid.length > 1 ? "s" : ""} payée${paid.length > 1 ? "s" : ""}` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 sm:text-3xl">Tableau de bord</h1>
      <p className="mt-1 text-sm text-zinc-500">Montants TTC, livraison comprise, commandes payées uniquement.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <span className="text-sm text-zinc-500">{s.label}</span>
              <p className="mt-1 text-2xl font-bold text-zinc-900">{s.value}</p>
              <p className="mt-0.5 text-xs text-zinc-500">{s.hint}</p>
            </>
          );
          return s.href ? (
            <Link
              key={s.label}
              href={s.href}
              className={`rounded-xl border bg-white p-5 hover:border-emerald-600 ${toShip > 0 ? "border-emerald-600" : "border-zinc-200"}`}
            >
              {body}
            </Link>
          ) : (
            <div key={s.label} className="rounded-xl border border-zinc-200 bg-white p-5">
              {body}
            </div>
          );
        })}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-bold text-zinc-900">Dernières commandes</h2>
            <Link href="/admin/commandes?filtre=toutes" className="text-sm text-emerald-700 hover:underline">
              Tout voir
            </Link>
          </div>
          <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Commande</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentRes.data?.map((order) => (
                  <tr key={order.id} className="border-b border-zinc-100 last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/admin/commandes?filtre=toutes#${order.order_number}`} className="font-medium text-emerald-700 hover:underline">
                        {order.order_number}
                      </Link>
                      <div className="text-xs text-zinc-500">{dateFmt.format(new Date(order.created_at))}</div>
                    </td>
                    <td className="px-4 py-3">
                      {order.shipping_first_name} {order.shipping_last_name}
                      <div className="text-xs text-zinc-500">{order.customer_email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{ORDER_STATUS_LABELS[order.status as OrderStatus]}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatPrice(order.total_cents)}</td>
                  </tr>
                ))}
                {!recentRes.data?.length && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-zinc-500">
                      Aucune commande pour l&apos;instant.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-bold text-zinc-900">Stock bas</h2>
            <Link href="/admin/produits" className="text-sm text-emerald-700 hover:underline">
              Gérer
            </Link>
          </div>
          <div className="mt-3 rounded-xl border border-zinc-200 bg-white">
            {lowStockRes.data?.length ? (
              <ul className="divide-y divide-zinc-100 text-sm">
                {lowStockRes.data.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3 px-4 py-2.5">
                    <span>{p.name}</span>
                    <span className={p.stock <= 0 ? "font-semibold text-red-600" : "font-semibold text-amber-600"}>
                      {p.stock <= 0 ? "Rupture" : `${p.stock} restants`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-6 text-center text-sm text-zinc-500">Tous les produits ont plus de 5 unités.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
