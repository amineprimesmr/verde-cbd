import type { Metadata } from "next";
import { AuthTrustHeader } from "@/components/auth/auth-trust-header";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Connexion", robots: NOINDEX };

/**
 * Le lien de l'e-mail mène ici, pas directement à la validation : les antivirus
 * des messageries ouvrent les liens et consommeraient ce jeton à usage unique.
 * La connexion n'a lieu qu'au clic sur le bouton.
 */
export default async function ConfirmerPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; redirect?: string }>;
}) {
  const { token_hash = "", type = "magiclink", redirect = "/compte" } = await searchParams;

  return (
    <div className="mx-auto min-h-screen max-w-[520px] bg-white px-5 pb-12 pt-8">
      <AuthTrustHeader />
      <div className="mt-10">
        <h1 className="text-[28px] font-semibold tracking-tight text-black">Connexion</h1>
        <p className="mt-2 text-[15px] text-[#666]">Cliquez pour ouvrir votre session Impact Flower.</p>
        <form action="/api/auth/confirmer" method="post" className="mt-6">
          <input type="hidden" name="token_hash" value={token_hash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="redirect" value={redirect} />
          <button
            type="submit"
            className="flex h-[54px] w-full items-center justify-center rounded-xl bg-black text-[15px] font-bold text-white"
          >
            Me connecter
          </button>
        </form>
      </div>
    </div>
  );
}
