import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { expireStalePendingOrders } from "@/lib/order-payment";

// Appelée chaque jour par Vercel Cron : une requête suffit pour que
// Supabase (plan gratuit) ne mette jamais le projet en pause pour inactivité.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, reason: "supabase-not-configured" });
  }

  const { error } = await admin.from("products").select("id").limit(1);
  // Filet de sécurité : libère le stock des paiements Viva abandonnés.
  await expireStalePendingOrders(admin).catch((e) => console.error("Expiration commandes :", e));
  if (error) {
    console.error("Keepalive Supabase :", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
