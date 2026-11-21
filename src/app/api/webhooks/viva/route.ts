import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getVivaWebhookKey } from "@/lib/viva";
import { confirmVivaPayment } from "@/lib/viva-confirm";

/** Vérification de l'URL par Viva : renvoie la clé du compte. */
export async function GET() {
  const key = await getVivaWebhookKey();
  if (!key) return NextResponse.json({ error: "Viva non configuré" }, { status: 503 });
  return NextResponse.json({ Key: key });
}

/**
 * Transaction Payment Created (1796). Le contenu n'est pas signé : la transaction
 * est relue chez Viva avant de marquer la commande payée.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    EventTypeId?: number;
    EventData?: { TransactionId?: string; OrderCode?: number | string };
  } | null;
  if (body?.EventTypeId !== 1796 || !body.EventData?.TransactionId) {
    return NextResponse.json({ received: true });
  }
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "Base indisponible" }, { status: 500 });

  const ok = await confirmVivaPayment(admin, body.EventData.TransactionId);
  // 5xx : Viva réessaie toutes les heures (24 fois) si la relecture a échoué.
  return NextResponse.json({ received: true }, { status: ok === "retry" ? 500 : 200 });
}
