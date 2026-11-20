import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Contact : une question sur nos produits CBD ?",
  description:
    "Une question sur une fleur CBD, une résine ou votre commande ? Écrivez à l'équipe Impact Flower, réponse rapide par e-mail.",
  path: "/contact",
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
