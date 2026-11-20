import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["magiclink", "signup", "email", "invite"];

/** Valide le lien reçu par e-mail et ouvre la session (cookies). */
export async function POST(request: Request) {
  const form = await request.formData();
  const tokenHash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "") as EmailOtpType;
  const redirect = String(form.get("redirect") ?? "/compte");
  const origin = new URL(request.url).origin;

  if (!tokenHash || !TYPES.includes(type)) {
    return NextResponse.redirect(`${origin}/connexion?error=auth`, 303);
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) {
    return NextResponse.redirect(`${origin}/connexion?error=auth`, 303);
  }
  const safe = /^\/(?![/\\])/.test(redirect) ? redirect : "/compte";
  return NextResponse.redirect(`${origin}${safe}`, 303);
}
