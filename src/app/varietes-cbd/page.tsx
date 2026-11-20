import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { JsonLd } from "@/components/seo/json-ld";
import { getProducts } from "@/lib/data/products";
import {
  breadcrumbJsonLd,
  canonicalVariant,
  categoryHref,
  formatEuros,
  groupFamilies,
  itemListJsonLd,
  pageMetadata,
  pricePerGramCents,
  productFamilyName,
  productPath,
  productTypeLabel,
} from "@/lib/seo";
import type { Product } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "Variétés CBD : le guide (Amnesia, White Widow, Strawberry…)",
  description:
    "Guide des variétés de fleurs CBD et de résines CBD : profil aromatique, mode de culture, taux de CBD et prix au gramme de chaque référence Impact Flower.",
  path: "/varietes-cbd",
});

/** Mêmes mots exclus que HEALTH_CLAIM (product-detail.tsx). */
const HEALTH_CLAIM = /relax|stress|anxi|sommeil|dorm|douleur|apais|études|étude|scientifique/i;

const GROUPS: { title: string; id: string; match: (p: Product) => boolean }[] = [
  { id: "fleurs", title: "Variétés de fleurs CBD", match: (p) => p.category === "fleurs" },
  { id: "resines", title: "Résines CBD", match: (p) => p.category === "resines" },
  {
    id: "puissant",
    title: "Gammes High Vibes, High Mode et No Limit",
    match: (p) => p.category === "effets-puissants",
  },
];

/** Première ou deux premières phrases de la description, sans allégation. */
function summary(product: Product): string {
  const sentences = product.description.split(/(?<=\.)\s+/).filter((s) => !HEALTH_CLAIM.test(s));
  return sentences.slice(0, 2).join(" ");
}

export default async function VarietesPage() {
  const products = await getProducts();
  const groups = GROUPS.map((g) => ({ ...g, families: groupFamilies(products.filter(g.match)) }));

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Accueil", path: "/" },
            { name: "Variétés CBD", path: "/varietes-cbd" },
          ]),
          itemListJsonLd(groups.flatMap((g) => g.families), "Variétés CBD Impact Flower"),
        ]}
      />
      <PageIntro eyebrow="Guide" title="Les variétés CBD">
        Amnesia Haze, White Widow, Strawberry, Lemon Skunk, Charlotte&apos;s Angels, Libanais rouge,
        Moonrock… Profil aromatique, culture et prix au gramme de chaque référence.
      </PageIntro>

      <nav aria-label="Rubriques" className="container-x pb-10">
        <ul className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <li key={g.id}>
              <a
                href={`#${g.id}`}
                className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] text-foreground/80 hover:border-foreground/40"
              >
                {g.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container-x space-y-20 pb-24 lg:pb-32">
        {groups.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-28">
            <div className="flex items-end justify-between gap-4">
              <h2 id={`${g.id}-title`} className="font-display text-2xl text-foreground sm:text-4xl">
                {g.title}
              </h2>
              <Link
                href={categoryHref(g.families[0]?.[0].category ?? "fleurs")}
                className="shrink-0 text-sm text-foreground/60 underline underline-offset-2 hover:text-foreground"
              >
                Tout voir
              </Link>
            </div>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {g.families.map((variants) => {
                const lead = canonicalVariant(variants);
                const name = productFamilyName(lead.name);
                const perGram = variants
                  .map(pricePerGramCents)
                  .filter((c): c is number => c !== null);
                const weights = variants.map((v) => v.weight_grams).filter(Boolean);
                return (
                  <li key={lead.id}>
                    <article className="flex gap-4">
                      <Link href={productPath(lead)} className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-[4px] bg-white">
                        <Image
                          src={lead.images[0] ?? lead.image_url}
                          alt={`${name} — ${productTypeLabel(lead)}`}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </Link>
                      <div>
                        <h3 className="font-display text-lg leading-tight text-foreground">
                          <Link href={productPath(lead)} className="hover:text-primary">{name}</Link>
                        </h3>
                        <p className="mt-1 text-[12px] uppercase tracking-wide text-muted-foreground">
                          {lead.short_description.replace(/\s·\s[\d,.]+\s?g$/, "")}
                          {lead.cbd_percent > 0 && ` · CBD ${lead.cbd_percent} %`}
                        </p>
                        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{summary(lead)}</p>
                        {perGram.length > 0 && (
                          <p className="mt-2 text-[13px] text-foreground">
                            {weights.length > 1 ? `De ${weights[0]} à ${weights[weights.length - 1]} g, dès` : "Dès"}{" "}
                            {formatEuros(Math.min(...perGram))}/g
                          </p>
                        )}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
