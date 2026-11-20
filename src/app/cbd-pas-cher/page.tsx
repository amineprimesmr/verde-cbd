import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { JsonLd } from "@/components/seo/json-ld";
import { getProducts } from "@/lib/data/products";
import {
  CATEGORY_SEO_LABELS,
  breadcrumbJsonLd,
  canonicalVariant,
  faqJsonLd,
  formatEuros,
  groupFamilies,
  itemListJsonLd,
  pageMetadata,
  pricePerGramCents,
  productFamilyName,
  productPath,
} from "@/lib/seo";
import type { Product } from "@/types";

/** Familles vendues au poids, classées par meilleur prix au gramme. */
async function getRanking() {
  const products = await getProducts();
  return groupFamilies(products.filter((p) => p.weight_grams))
    .map((variants) => {
      const best = variants.reduce((a, b) =>
        (pricePerGramCents(b) ?? Infinity) < (pricePerGramCents(a) ?? Infinity) ? b : a
      );
      return { variants, best, perGram: pricePerGramCents(best) ?? 0 };
    })
    .sort((a, b) => a.perGram - b.perGram);
}

function cheapest(ranking: Awaited<ReturnType<typeof getRanking>>, category: Product["category"]) {
  return ranking.find((r) => r.best.category === category);
}

export async function generateMetadata(): Promise<Metadata> {
  const ranking = await getRanking();
  const min = ranking[0] ? formatEuros(ranking[0].perGram) : "";
  return pageMetadata({
    title: `CBD pas cher : fleurs et résines CBD dès ${min}/g`,
    description: `Les fleurs CBD et résines CBD les moins chères de la boutique, classées par prix au gramme : dès ${min}/g en sachet de 10 g. THC ≤ 0,3 %, livraison offerte dès 70 €.`,
    path: "/cbd-pas-cher",
  });
}

export default async function CbdPasCherPage() {
  const ranking = await getRanking();
  const flower = cheapest(ranking, "fleurs");
  const resin = cheapest(ranking, "resines");

  const faqs = [
    {
      q: "Où acheter du CBD pas cher ?",
      a: `Sur Impact Flower, le prix au gramme baisse avec le format : nos fleurs CBD commencent à ${flower ? formatEuros(flower.perGram) : "—"}/g et nos résines CBD à ${resin ? formatEuros(resin.perGram) : "—"}/g en sachet de 10 g.`,
    },
    {
      q: "Comment payer moins cher la livraison ?",
      a: "La livraison Colissimo est offerte en France métropolitaine dès 70 € d'achat. En dessous, elle coûte 4,90 €.",
    },
    {
      q: "Un CBD pas cher est-il de moins bonne qualité ?",
      a: "Non : le prix dépend surtout du format et du mode de culture. Toutes nos références, de la White Widow aux fleurs indoor hydro, respectent le seuil de 0,3 % de THC total.",
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Accueil", path: "/" },
            { name: "CBD pas cher", path: "/cbd-pas-cher" },
          ]),
          itemListJsonLd(ranking.map((r) => r.variants), "CBD pas cher : prix au gramme"),
          faqJsonLd(faqs),
        ]}
      />
      <PageIntro eyebrow="Petits prix" title="CBD pas cher">
        Toutes nos fleurs CBD et résines CBD classées par prix au gramme. Plus le sachet est
        grand, plus le gramme est bon marché : jusqu&apos;à{" "}
        {ranking[0] ? formatEuros(ranking[0].perGram) : ""} le gramme en 10 g.
      </PageIntro>

      <section aria-labelledby="ranking-title" className="container-x pb-16 lg:pb-24">
        <h2 id="ranking-title" className="font-display text-2xl text-foreground sm:text-3xl">
          Le classement par prix au gramme
        </h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[14px]">
            <thead className="border-b border-border text-[12px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="py-3 pr-4 font-medium">Produit</th>
                <th scope="col" className="py-3 pr-4 font-medium">Catégorie</th>
                <th scope="col" className="py-3 pr-4 font-medium">Prix au gramme</th>
                <th scope="col" className="py-3 font-medium">Sachet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ranking.map(({ variants, best, perGram }) => {
                const lead = canonicalVariant(variants);
                return (
                  <tr key={lead.id}>
                    <td className="py-3 pr-4">
                      <Link href={productPath(lead)} className="font-medium text-foreground hover:text-primary">
                        {productFamilyName(lead.name)}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{CATEGORY_SEO_LABELS[lead.category]}</td>
                    <td className="py-3 pr-4 font-medium text-foreground">{formatEuros(perGram)}/g</td>
                    <td className="py-3 text-muted-foreground">
                      {best.weight_grams} g à {formatEuros(best.price_cents)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-t border-border bg-cream">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
            <h2 className="font-display text-2xl text-foreground sm:text-3xl">Payer son CBD moins cher</h2>
            <p>
              Le format 10 g est le plus économique : le gramme y coûte jusqu&apos;à deux fois moins
              cher qu&apos;en sachet de 1 g. Commencez par 1 g pour découvrir une variété, puis
              passez au grand format. La livraison est offerte dès 70 € en France métropolitaine.
            </p>
            <p>
              Parcourez aussi nos <Link href="/fleurs-cbd" className="text-foreground underline underline-offset-2">fleurs CBD</Link>,
              nos <Link href="/resine-cbd" className="text-foreground underline underline-offset-2">résines CBD</Link> et
              le <Link href="/varietes-cbd" className="text-foreground underline underline-offset-2">guide des variétés</Link>.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl text-foreground sm:text-3xl">Questions fréquentes</h2>
            <dl className="mt-4 space-y-5">
              {faqs.map((f) => (
                <div key={f.q}>
                  <dt className="font-medium text-foreground">{f.q}</dt>
                  <dd className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
