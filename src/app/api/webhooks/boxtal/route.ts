import { NextResponse } from "next/server";
import { verifyBoxtalSignature, type BoxtalDocument, type BoxtalTracking } from "@/lib/boxtal";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { applyBoxtalDocuments, applyBoxtalTracking } from "@/lib/shipping-sync";

/** Bordereaux (DOCUMENT_CREATED) et suivi (TRACKING_CHANGED) envoyés par Boxtal. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyBoxtalSignature(raw, request.headers.get("x-bxt-signature"))) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  const event = JSON.parse(raw) as {
    type?: string;
    shippingOrderId?: string;
    payload?: { documents?: BoxtalDocument[]; trackings?: BoxtalTracking[] };
  };
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Base indisponible" }, { status: 500 });
  if (!event.shippingOrderId) return NextResponse.json({ received: true });

  if (event.type === "DOCUMENT_CREATED") {
    await applyBoxtalDocuments(admin, event.shippingOrderId, event.payload?.documents ?? []);
  } else if (event.type === "TRACKING_CHANGED") {
    await applyBoxtalTracking(admin, event.shippingOrderId, event.payload?.trackings ?? []);
  }
  return NextResponse.json({ received: true });
}
