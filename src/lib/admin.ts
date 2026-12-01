import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Renvoie le client Supabase d'un administrateur connecté, sinon redirige. */
export async function requireAdmin(redirectTo = "/admin") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(redirectTo.startsWith("/admin") ? "/connexion/admin" : `/connexion?redirect=${encodeURIComponent(redirectTo)}`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") redirect("/");

  return { supabase, user };
}

/** Lien de suivi Colissimo pour un numéro de colis. */
export function colissimoTrackingUrl(trackingNumber: string) {
  return `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(trackingNumber.trim())}`;
}
