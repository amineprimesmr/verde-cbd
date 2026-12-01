import type { Metadata } from "next";
import Link from "next/link";
import { HomeContent } from "@/components/home/home-content";
import { JsonLd } from "@/components/seo/json-ld";
import { getProducts, CATEGORIES } from "@/lib/data/products";
import { HOME_FAQ } from "@/lib/data/home-faq";
import { faqJsonLd, formatEuros, pageMetadata, pricePerGramCents } from "@/lib/seo";
import type { Product } from "@/types";

const hasTag = (p: Product, tag: string) => p.tags.includes(tag);

function minPerGram(products: Product[]): string {
  const values = products.map(pricePerGramCents).filter((c): c is number => c !== null);
  return values.length ? formatEuros(Math.min(...values)) : "";
}

export async function generateMetadata(): Promise<Metadata> {
  const products = await getProducts();
  return pageMetadata({
    title: "Impact Flower — Boutique CBD en ligne : fleurs CBD & résines CBD",
    absoluteTitle: true,
    description: `Fleurs CBD (Amnesia, White Widow, Strawberry…), résines CBD et accessoires dès ${minPerGram(products)}/g. THC ≤ 0,3 %, expédition le jour même avant 14 h, livraison offerte dès 70 €.`,
    path: "/",
    imageAlt: "Fleur CBD White Widow, best-seller Impact Flower",
  });
}

const linkClass = "text-foreground underline underline-offset-2 hover:text-primary";

export default async function HomePage() {
  const products = await getProducts();
  const mainProducts = products.filter((p) => !hasTag(p, "upsell"));

  const featured = mainProducts.filter((p) => p.is_featured || hasTag(p, "best-seller"));
  const bestSellers = (
    featured.length >= 4
      ? featured
      : [...featured, ...mainProducts.filter((p) => !featured.includes(p))]
  ).slice(0, 8);

  const tagged = mainProducts.filter((p) => hasTag(p, "nouveau")).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const newArrivals = (
    tagged.length > 0
      ? tagged
      : [...mainProducts].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  ).slice(0, 4);

  const flowerMin = minPerGram(products.filter((p) => p.category === "fleurs"));
  const resinMin = minPerGram(products.filter((p) => p.category === "resines"));

  return (
    <>
      <JsonLd data={faqJsonLd(HOME_FAQ)} />
      <HomeContent
        bestSellers={bestSellers}
        newArrivals={newArrivals}
        categories={CATEGORIES}
      />

      {/* Texte de référence de la boutique : mots-clés et maillage vers les catégories. */}
      <section aria-labelledby="home-seo-title" className="border-t border-border">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-12 lg:py-24">
          <h2 id="home-seo-title" className="font-display text-[1.75rem] leading-[1.1] text-foreground sm:text-4xl lg:col-span-4">
            Votre boutique CBD en ligne
          </h2>
          <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground lg:col-span-8">
            <p>
              Impact Flower sélectionne des{" "}
              <Link href="/fleurs-cbd" className={linkClass}>fleurs CBD</Link> et des{" "}
              <Link href="/resine-cbd" className={linkClass}>résines CBD</Link> pour leur profil
              aromatique et la régularité de leurs lots : Amnesia Haze, White Widow, Strawberry,
              Lemon Skunk, Charlotte&apos;s Angels, Libanais rouge, Moonrock… Chaque référence
              existe de 1 à 10 g, et le prix au gramme baisse avec le format : dès {flowerMin} pour
              les fleurs et {resinMin} pour les résines en sachet de 10 g. Retrouvez les meilleurs
              prix sur notre page{" "}
              <Link href="/cbd-pas-cher" className={linkClass}>CBD pas cher</Link>, et toutes les
              variétés dans notre{" "}
              <Link href="/varietes-cbd" className={linkClass}>guide des variétés CBD</Link>.
            </p>
            <p>
              Pour des profils plus intenses, découvrez nos gammes{" "}
              <Link href="/cbd-puissant" className={linkClass}>CBD puissant</Link> (High Vibes,
              High Mode, No Limit, Caviar Haze), et équipez-vous avec nos{" "}
              <Link href="/accessoires-cbd" className={linkClass}>accessoires CBD</Link> : grinder,
              feuilles slim, filtres et vaporisateur.
            </p>
            <p>
              <Link href="/livraison" className={linkClass}>Livraison rapide</Link> : toute commande
              payée avant 14 h (jours ouvrés) est expédiée le jour même en Colissimo, 48 à 72 h en
              France métropolitaine, offerte dès 70 € d&apos;achat, dans un colis neutre. Tous nos
              produits contiennent un taux de THC total inférieur ou égal à 0,3 % et sont réservés
              aux personnes majeures.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
