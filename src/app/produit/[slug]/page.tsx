import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/lib/data/products";
import { STATIC_PRODUCTS } from "@/lib/data/catalog";
import { getProductFaqs } from "@/lib/data/product-page-content";
import { ProductDetail } from "@/components/shop/product-detail";
import { JsonLd } from "@/components/seo/json-ld";
import {
  CATEGORY_SEO_LABELS,
  breadcrumbJsonLd,
  canonicalVariant,
  categoryHref,
  faqJsonLd,
  familyVariants,
  formatEuros,
  pageMetadata,
  pricePerGramCents,
  productFamilyName,
  productJsonLd,
  productPath,
  productTypeLabel,
} from "@/lib/seo";
import type { Product } from "@/types";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Pas de loading.tsx sur cette route : la page n'est pas streamée avant
 * notFound(), donc un slug inconnu renvoie un vrai 404 (et non un 200 noindex).
 */

/** Toutes les fiches du catalogue sont prégénérées au build (mêmes slugs en base). */
export function generateStaticParams() {
  return STATIC_PRODUCTS.filter((p) => p.is_active).map((p) => ({ slug: p.slug }));
}

/** Même filtre que product-detail.tsx (HEALTH_CLAIM), élargi aux questions médicales. */
const NOT_IN_STRUCTURED_DATA =
  /relax|stress|anxi|sommeil|dorm|douleur|apais|études|étude|scientifique|santé|médic|indésirable|contre-indication|enceinte/i;

async function loadFamily(product: Product) {
  const catalog = await getProducts();
  return familyVariants(product, catalog);
}

/** « Fleur CBD » → « fleur CBD » (le sigle garde ses majuscules). */
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** « Pre-roll Jack Herer » → « Jack Herer » quand le type le dit déjà. */
function bareName(product: Product): string {
  return productFamilyName(product.name).replace(/^(Pre-roll|Résine)\s+/i, "");
}

function describe(product: Product, variants: Product[]): string {
  const name = productFamilyName(product.name);
  const type = productTypeLabel(product);
  const rawProfile = product.short_description.replace(/\s·\s[\d,.]+\s?g$/, "");
  const profile = /pre-roll|résine/i.test(rawProfile) ? "" : ` Profil : ${rawProfile.toLowerCase()}.`;
  const weights = variants.map((v) => v.weight_grams).filter((w): w is number => !!w);
  const perGram = variants.map(pricePerGramCents).filter((c): c is number => c !== null);
  const isCbd = product.tags.some((t) => ["fleur", "resine", "pre-roll"].includes(t));

  const parts = [
    isCbd
      ? `${name}, ${lowerFirst(type)}${product.cbd_percent > 0 ? ` à ${product.cbd_percent} % de CBD` : ""}, THC ≤ 0,3 %.${profile}`
      : `${name} : ${rawProfile.toLowerCase()}.`,
    weights.length > 1
      ? `De ${weights[0]} à ${weights[weights.length - 1]} g, dès ${formatEuros(Math.min(...perGram))}/g.`
      : `${formatEuros(product.price_cents)}.`,
    "Expédition le jour même, livraison offerte dès 70 €.",
  ];
  return parts.join(" ");
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produit introuvable", robots: { index: false, follow: true } };

  const variants = await loadFamily(product);
  const lead = canonicalVariant(variants);
  const name = productFamilyName(product.name);
  const type = productTypeLabel(product);
  const weights = variants.map((v) => v.weight_grams).filter((w): w is number => !!w);
  const isLead = lead.id === product.id;

  // La fiche canonique porte le nom de la famille ; les autres formats y renvoient.
  const label = type === "CBD" || type === "Accessoire" ? name : `${type} ${bareName(product)}`;
  const title =
    weights.length > 1
      ? isLead
        ? `${label} : sachets de ${weights[0]} à ${weights[weights.length - 1]} g`
        : `${label} ${product.weight_grams} g`
      : label;

  return pageMetadata({
    title,
    description: describe(product, variants),
    path: productPath(lead),
    image: lead.images[0] ?? lead.image_url,
    imageAlt: `${name} — ${type}`,
  });
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const allProducts = await getProducts({ category: product.category });
  const familyAll = await loadFamily(product);
  // Les autres formats du même produit sont dans le sélecteur, pas dans les suggestions.
  const familyIds = new Set(familyAll.map((v) => v.id));
  const relatedProducts = allProducts
    .filter((p) => !familyIds.has(p.id))
    .slice(0, 4);
  // Sélecteur de format pour toute famille au poids (fleurs, résines, gammes).
  const variants = familyAll.length > 1 ? familyAll : [];
  const lead = canonicalVariant(familyAll);
  const faqs = getProductFaqs(product.category, product.tags.includes("fleur")).filter(
    (f) => !NOT_IN_STRUCTURED_DATA.test(`${f.q} ${f.a}`)
  );

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Accueil", path: "/" },
            { name: CATEGORY_SEO_LABELS[product.category], path: categoryHref(product.category) },
            { name: productFamilyName(lead.name), path: productPath(lead) },
          ]),
          productJsonLd(product, familyAll),
          ...(faqs.length > 0 ? [faqJsonLd(faqs)] : []),
        ]}
      />
      <ProductDetail key={product.id} product={product} relatedProducts={relatedProducts} variants={variants} />
    </>
  );
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
