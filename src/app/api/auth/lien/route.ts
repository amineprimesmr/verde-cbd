import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { sendLoginLinkEmail } from "@/lib/emails";

/**
 * Envoie le lien de connexion par Resend (domaine impactflower.fr) au lieu du
 * service d'e-mail intégré de Supabase, limité à quelques envois par heure.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Garde-fous par instance : une adresse toutes les 60 s, 5 demandes par IP sur 10 min.
const lastByEmail = new Map<string, number>();
const hitsByIp = new Map<string, number[]>();

function tooMany(email: string, ip: string) {
  const now = Date.now();
  if (now - (lastByEmail.get(email) ?? 0) < 60_000) return true;
  const hits = (hitsByIp.get(ip) ?? []).filter((t) => now - t < 600_000);
  if (hits.length >= 5) return true;
  hits.push(now);
  hitsByIp.set(ip, hits);
  lastByEmail.set(email, now);
  return false;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    redirect?: unknown;
    marketing_opt_in?: unknown;
  } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  }
  const rawRedirect = typeof body?.redirect === "string" ? body.redirect : "/compte";
  const redirect = /^\/(?![/\\])/.test(rawRedirect) ? rawRedirect : "/compte";

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnue";
  if (tooMany(email, ip)) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans une minute." },
      { status: 429 }
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Connexion indisponible." }, { status: 503 });
  }

  let link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) {
    // Première connexion : on crée le compte (non confirmé), le lien le confirmera.
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: false,
      user_metadata: { marketing_opt_in: body?.marketing_opt_in === true },
    });
    if (created.error && !/already/i.test(created.error.message)) {
      console.error("Création de compte impossible:", created.error.message);
      return NextResponse.json({ error: "Impossible d'envoyer le lien." }, { status: 500 });
    }
    link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  }
  if (link.error || !link.data.properties?.hashed_token) {
    console.error("Lien de connexion impossible:", link.error?.message);
    return NextResponse.json({ error: "Impossible d'envoyer le lien." }, { status: 500 });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const params = new URLSearchParams({
    token_hash: link.data.properties.hashed_token,
    type: link.data.properties.verification_type || "magiclink",
    redirect,
  });
  const sent = await sendLoginLinkEmail({ to: email, url: `${site}/auth/confirmer?${params}` });
  if (!sent) {
    return NextResponse.json({ error: "Impossible d'envoyer le lien." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
