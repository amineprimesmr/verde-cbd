import { createClient } from "@/lib/supabase/server";

const euros = (c: number) => (c / 100).toFixed(2).replace(".", ",");
const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** Ventes au format CSV (séparateur « ; », lisible par Excel en français). */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Non connecté", { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return new Response("Accès refusé", { status: 403 });

  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  let query = supabase
    .from("orders")
    .select("order_number, created_at, payment_status, status, payment_method, customer_email, billing_first_name, billing_last_name, billing_postal_code, billing_city, billing_country, subtotal_cents, shipping_cents, tax_cents, total_cents, tracking_number")
    .in("payment_status", ["paid", "refunded"])
    .order("created_at", { ascending: true });
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) query = query.gte("created_at", from);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) query = query.lt("created_at", to);
  const { data, error } = await query;
  if (error) return new Response("Export impossible", { status: 500 });

  const header = ["Commande", "Date", "Paiement", "Statut", "Moyen", "Client", "E-mail", "Code postal", "Ville", "Pays", "Articles TTC", "Livraison TTC", "Total HT", "TVA", "Total TTC", "Suivi"];
  const rows = (data ?? []).map((o) => [
    o.order_number,
    new Date(o.created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" }),
    o.payment_status === "refunded" ? "Remboursée" : "Payée",
    o.status,
    o.payment_method === "bank_transfer" ? "Virement" : "Carte",
    `${o.billing_first_name} ${o.billing_last_name}`,
    o.customer_email,
    o.billing_postal_code,
    o.billing_city,
    o.billing_country,
    euros(o.subtotal_cents),
    euros(o.shipping_cents),
    euros(o.total_cents - o.tax_cents),
    euros(o.tax_cents),
    euros(o.total_cents),
    o.tracking_number,
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  const name = `ventes-impact-flower${from ? `-${from}` : ""}.csv`;
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
