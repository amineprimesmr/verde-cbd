import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { cleanQuery, sortProducts } from "@/components/shop/shop-query";
import { JsonLd } from "@/components/seo/json-ld";
import { CATEGORIES, VAPE_SUBCATEGORIES, getProducts } from "@/lib/data/products";
import { CATEGORY_SEO, type CategorySeoContent } from "@/lib/data/category-seo";
import {
  CATEGORY_PATHS,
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

export interface CategorySearchParams {
  q?: string;
  search?: string;
  sort?: string;
}

/** Remplace {prixMin} / {prixMax} par les prix au gramme réels du catalogue. */
function fillPrices(text: string, products: Product[]): string {
  const perGram = products
    .map(pricePerGramCents)
    .filter((c): c is number => c !== null);
  const min = perGram.length ? formatEuros(Math.min(...perGram)) : "";
  const max = perGram.length ? formatEuros(Math.max(...perGram)) : "";
  return text.replaceAll("{prixMin}", min).replaceAll("{prixMax}", max);
}

function resolveContent(content: CategorySeoContent, products: Product[]) {
  const fill = (t: string) => fillPrices(t, products);
  return {
    ...content,
    metaTitle: fill(content.metaTitle),
    metaDescription: fill(content.metaDescription),
    intro: fill(content.intro),
    sections: content.sections.map((s) => ({ ...s, paragraphs: s.paragraphs.map(fill) })),
    faqs: content.faqs.map((f) => ({ q: f.q, a: fill(f.a) })),
  };
}

export async function categoryMetadata(
  content: CategorySeoContent,
  searchParams: Promise<CategorySearchParams>
): Promise<Metadata> {
  const [products, params] = await Promise.all([
    getProducts({ category: content.category }),
    searchParams,
  ]);
  const resolved = resolveContent(content, products);
  // Une recherche interne n'a pas vocation à être indexée ; le tri garde le canonical.
  const hasSearch = !!cleanQuery(params.q ?? params.search);
  return pageMetadata({
    title: resolved.metaTitle,
    description: resolved.metaDescription,
    path: content.path,
    image: content.image,
    imageAlt: content.imageAlt,
    noindex: hasSearch,
  });
}

export async function CategoryLanding({
  content,
  searchParams,
}: {
  content: CategorySeoContent;
  searchParams: Promise<CategorySearchParams>;
}) {
  const params = await searchParams;
  const q = cleanQuery(params.q ?? params.search);
  const allProducts = await getProducts({ category: content.category });
  const products = sortProducts(
    q ? await getProducts({ category: content.category, search: q }) : allProducts,
    params.sort
  );
  const resolved = resolveContent(content, allProducts);
  const families = groupFamilies(allProducts);
  const otherCategories = CATEGORY_SEO.filter((c) => c.category !== content.category);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Accueil", path: "/" },
            { name: "Boutique", path: "/boutique" },
            { name: resolved.h1, path: content.path },
          ]),
          itemListJsonLd(families, resolved.h1),
          faqJsonLd(resolved.faqs),
        ]}
      />

      <ShopCatalog
        products={products}
        categories={CATEGORIES}
        vapeSubcategories={VAPE_SUBCATEGORIES}
        activeCategory={content.category}
        query={q}
        sort={params.sort}
        heading={resolved.h1}
        intro={resolved.intro}
      />

      <section
        aria-labelledby="category-guide-title"
        className="border-t border-border bg-cream"
      >
        <div className="container-x grid gap-12 py-16 lg:grid-cols-12 lg:gap-16 lg:py-24">
          <div className="space-y-10 lg:col-span-7">
            <h2 id="category-guide-title" className="font-display text-[1.75rem] leading-[1.1] text-foreground sm:text-4xl">
              Guide d&apos;achat : {resolved.h1}
            </h2>
            {resolved.sections.map((section) => (
              <div key={section.title}>
                <h3 className="font-display text-xl leading-tight text-foreground sm:text-2xl">{section.title}</h3>
                {section.paragraphs.map((p) => (
                  <p key={p.slice(0, 40)} className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                    {p}
                  </p>
                ))}
              </div>
            ))}

            <div>
              <h2 className="font-display text-xl leading-tight text-foreground sm:text-2xl">Questions fréquentes</h2>
              <div className="mt-4 divide-y divide-border border-y border-border">
                {resolved.faqs.map(({ q: question, a }) => (
                  <details key={question} className="group">
                    <summary className="flex cursor-pointer items-center justify-between gap-6 py-4 text-left text-[15px] font-medium text-foreground">
                      {question}
                      <Plus className="details-icon h-4 w-4 shrink-0 text-foreground/60" aria-hidden />
                    </summary>
                    <p className="-mt-1 pb-5 pr-10 text-[14px] leading-relaxed text-muted-foreground">{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>

          <aside className="space-y-10 lg:col-span-5">
            <nav aria-labelledby="category-products-title">
              <h2 id="category-products-title" className="font-display text-xl leading-tight text-foreground sm:text-2xl">
                Toutes nos références
              </h2>
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {families.map((variants) => {
                  const lead = canonicalVariant(variants);
                  const perGram = variants
                    .map(pricePerGramCents)
                    .filter((c): c is number => c !== null);
                  return (
                    <li key={lead.id}>
                      <Link
                        href={productPath(lead)}
                        className="flex items-baseline justify-between gap-4 py-3 text-[15px] text-foreground hover:text-primary"
                      >
                        <span>{productFamilyName(lead.name)}</span>
                        <span className="shrink-0 text-[13px] text-muted-foreground">
                          {perGram.length > 0
                            ? `dès ${formatEuros(Math.min(...perGram))}/g`
                            : formatEuros(lead.price_cents)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <nav aria-labelledby="category-more-title">
              <h2 id="category-more-title" className="font-display text-xl leading-tight text-foreground sm:text-2xl">
                À voir aussi
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {otherCategories.map((c) => (
                  <li key={c.path}>
                    <Link
                      href={CATEGORY_PATHS[c.category] ?? c.path}
                      className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] text-foreground/80 hover:border-foreground/40 hover:text-foreground"
                    >
                      {c.h1}
                    </Link>
                  </li>
                ))}
                {[
                  { href: "/cbd-pas-cher", label: "CBD pas cher" },
                  { href: "/varietes-cbd", label: "Guide des variétés" },
                  { href: "/livraison", label: "Livraison rapide" },
                  { href: "/faq", label: "FAQ" },
                ].map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] text-foreground/80 hover:border-foreground/40 hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </section>
    </>
  );
}
