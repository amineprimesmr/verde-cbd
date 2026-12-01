"use client";

import { useState } from "react";
import { AuthTrustHeader } from "@/components/auth/auth-trust-header";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const inputClass =
  "h-[52px] w-full rounded-[10px] border border-[#d9d9d9] bg-white px-4 text-[15px] text-black placeholder:text-[#999] focus:border-black focus:outline-none focus:ring-1 focus:ring-black/10";

/** Connexion du portail par identifiant (e-mail) et mot de passe, sans lien par e-mail. */
export function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError("La connexion n'est pas disponible pour le moment.");
      return;
    }
    setLoading(true);
    setError(null);
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (signInError) {
      setLoading(false);
      setError("Identifiant ou mot de passe incorrect.");
      return;
    }
    // Rechargement complet : le serveur relit la session dans les cookies.
    window.location.assign("/admin");
  }

  return (
    <div className="mx-auto min-h-screen max-w-[520px] bg-white px-5 pb-12 pt-8">
      <AuthTrustHeader />
      <form onSubmit={submit} className="mt-10 space-y-4">
        <h1 className="text-[28px] font-semibold tracking-tight text-black">Portail Impact Flower</h1>
        <p className="text-[15px] text-[#666]">Accès réservé à l&apos;administration de la boutique.</p>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Identifiant (adresse e-mail)"
          autoComplete="username"
          required
          className={inputClass}
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          autoComplete="current-password"
          required
          className={inputClass}
        />
        {error && <p className="rounded-[10px] bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="flex h-[54px] w-full items-center justify-center rounded-xl bg-black text-[15px] font-bold text-white disabled:opacity-50"
        >
          {loading ? "Connexion…" : "Se connecter"}
        </button>
      </form>
    </div>
  );
}
