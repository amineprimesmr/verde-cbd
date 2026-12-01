import Link from "next/link";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { requireAdmin } from "@/lib/admin";
import { isVivaConfigured } from "@/lib/viva";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s — Administration" },
  robots: NOINDEX,
};

const NAV = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/produits", label: "Produits et stock" },
  { href: "/admin/export", label: "Export comptable" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="border-b border-zinc-200 bg-white print:hidden">
        <nav className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-3 text-sm sm:px-6 lg:px-8">
          <span className="mr-3 shrink-0 font-semibold text-zinc-900">Portail Impact Flower</span>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={isVivaConfigured() ? "https://app.vivapayments.com" : "https://my.mollie.com/dashboard"}
            target="_blank"
            rel="noreferrer"
            className="ml-auto shrink-0 rounded-full px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            {isVivaConfigured() ? "Paiements Viva" : "Paiements Mollie"} ↗
          </a>
          <a
            href="https://shipping.boxtal.com/fr/fr/accueil"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-full px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            Boxtal ↗
          </a>
        </nav>
      </div>
      {children}
    </div>
  );
}
