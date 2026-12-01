/**
 * SEO : URL canonique du site, métadonnées partagées, familles de produits
 * (variantes 1 g / 3 g / 5 g / 10 g) et données structurées JSON-LD.
 * Module sans "use client" : utilisable côté serveur comme côté client.
 */
import type { Metadata } from "next";
import type { Product, ProductCategory } from "@/types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://impactflower.fr").replace(/\/$/, "");
export const SITE_NAME = "Impact Flower";
// Image du best-seller (White Widow) : c'est elle que Google et les réseaux affichent.
export const DEFAULT_OG_IMAGE = "/images/products/if-fleur-white-widow.jpg";

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path === "/" ? "" : path}`;
}

/* -------------------------------------------------------------------------- */
/* Pages catégories                                                            */
/* -------------------------------------------------------------------------- */

/** URL de la page catégorie dédiée (remplace /boutique?category=…). */
export const CATEGORY_PATHS: Partial<Record<ProductCategory, string>> = {
  fleurs: "/fleurs-cbd",
  resines: "/resine-cbd",
  "effets-puissants": "/cbd-puissant",
  accessoires: "/accessoires-cbd",
};

export function categoryHref(category: ProductCategory): string {
  return CATEGORY_PATHS[category] ?? `/boutique?category=${category}`;
}

/** Libellé de catégorie pour les fils d'Ariane et les titres. */
export const CATEGORY_SEO_LABELS: Record<ProductCategory, string> = {
  fleurs: "Fleurs CBD",
  resines: "Résines CBD",
  vapes: "Vapes CBD",
  "effets-puissants": "CBD puissant",
  accessoires: "Accessoires CBD",
};

/* -------------------------------------------------------------------------- */
/* Métadonnées                                                                 */
/* -------------------------------------------------------------------------- */

interface PageMetadataInput {
  title: string;
  description: string;
  /** Chemin canonique, ex. « /fleurs-cbd ». */
  path: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
  /** Titre complet sans le suffixe « | Impact Flower ». */
  absoluteTitle?: boolean;
}

/**
 * Métadonnées complètes d'une page publique : canonical, hreflang fr,
 * Open Graph et Twitter. Next fusionne openGraph de façon superficielle :
 * chaque page doit donc renvoyer l'objet entier.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  imageAlt,
  noindex,
  absoluteTitle,
}: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: { "fr-FR": url, "x-default": url },
    },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: SITE_NAME,
      url,
      title: socialTitle,
      description,
      images: [{ url: image, alt: imageAlt ?? socialTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [image],
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Pages privées ou transactionnelles : jamais dans l'index. */
export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

/* -------------------------------------------------------------------------- */
/* Familles de produits (variantes de poids)                                   */
/* -------------------------------------------------------------------------- */

/** « fleur-white-widow-10g » → « fleur-white-widow ». */
export function productFamilyKey(slug: string): string {
  return slug.replace(/-\d+g$/, "");
}

/** « White Widow · 10 g » → « White Widow ». */
export function productFamilyName(name: string): string {
  return name.replace(/\s·\s[\d,.]+\s?g$/, "");
}

export function groupFamilies(products: Product[]): Product[][] {
  const map = new Map<string, Product[]>();
  for (const p of products) {
    const key = productFamilyKey(p.slug);
    map.set(key, [...(map.get(key) ?? []), p]);
  }
  return [...map.values()].map((v) =>
    [...v].sort((a, b) => (a.weight_grams ?? 0) - (b.weight_grams ?? 0))
  );
}

/** Variantes d'un produit, triées par poids croissant (lui compris). */
export function familyVariants(product: Product, catalog: Product[]): Product[] {
  const key = productFamilyKey(product.slug);
  const variants = catalog.filter((p) => productFamilyKey(p.slug) === key);
  if (!variants.some((v) => v.id === product.id)) variants.push(product);
  return variants.sort((a, b) => (a.weight_grams ?? 0) - (b.weight_grams ?? 0));
}

/**
 * Variante canonique d'une famille : le plus petit format, celui que les
 * cartes boutique ouvrent par défaut. Les autres formats y renvoient
 * (rel=canonical) pour éviter le contenu dupliqué.
 */
export function canonicalVariant(variants: Product[]): Product {
  return variants[0];
}

export function productPath(product: Product): string {
  return `/produit/${product.slug}`;
}

/** Type de produit lisible, pour les titres : « Fleur CBD », « Résine CBD »… */
export function productTypeLabel(product: Product): string {
  if (product.tags.includes("pre-roll")) return "Pre-roll CBD";
  if (product.tags.includes("fleur")) return "Fleur CBD";
  if (product.tags.includes("resine")) return "Résine CBD";
  if (product.category === "accessoires") return "Accessoire";
  return "CBD";
}

/** Prix au gramme en centimes (formats au poids uniquement). */
export function pricePerGramCents(product: Product): number | null {
  return product.weight_grams ? Math.round(product.price_cents / product.weight_grams) : null;
}

export function formatEuros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

/* -------------------------------------------------------------------------- */
/* JSON-LD                                                                     */
/* -------------------------------------------------------------------------- */

type Json = Record<string, unknown>;

/** Sérialisation sûre dans une balise <script> (cf. guide Next JSON-LD). */
export function serializeJsonLd(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export function organizationJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": ORG_ID,
    name: SITE_NAME,
    legalName: "PIGEON & CO",
    url: SITE_URL,
    logo: absoluteUrl("/brand/logo-impact-flower.png"),
    image: absoluteUrl(DEFAULT_OG_IMAGE),
    description:
      "Boutique CBD en ligne : fleurs CBD, résines CBD et accessoires, THC ≤ 0,3 %, livrés en France, Belgique et Suisse.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "7 rue Lucie Aubrac",
      postalCode: "35150",
      addressLocality: "Corps-Nuds",
      addressCountry: "FR",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      url: absoluteUrl("/contact"),
      availableLanguage: ["French"],
    },
    areaServed: ["FR", "BE", "CH"],
    hasMerchantReturnPolicy: merchantReturnPolicy(),
  };
}

export function websiteJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "fr-FR",
    publisher: { "@id": ORG_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/boutique?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}

/** Liste de produits d'une page catégorie (une entrée par famille). */
export function itemListJsonLd(families: Product[][], name: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: families.length,
    itemListElement: families.map((variants, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(productPath(canonicalVariant(variants))),
      name: productFamilyName(variants[0].name),
    })),
  };
}

function merchantReturnPolicy(): Json {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: ["FR", "BE", "CH"],
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 14,
    returnMethod: "https://schema.org/ReturnByMail",
    // Les produits descellés ne sont pas repris (art. L221-28 du Code de la consommation).
    returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  };
}

const SHIPPING = [
  { country: "FR", cents: 490, transit: [2, 3] },
  { country: "BE", cents: 990, transit: [3, 5] },
  { country: "CH", cents: 1490, transit: [4, 7] },
] as const;

function shippingDetails(): Json[] {
  return SHIPPING.map(({ country, cents, transit }) => ({
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: cents / 100, currency: "EUR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: country },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      // Commande payée avant 14 h (jours ouvrés) : expédiée le jour même.
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: transit[0], maxValue: transit[1], unitCode: "DAY" },
    },
  }));
}

function offerJsonLd(product: Product): Json {
  return {
    "@type": "Offer",
    url: absoluteUrl(productPath(product)),
    price: (product.price_cents / 100).toFixed(2),
    priceCurrency: "EUR",
    availability:
      product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": ORG_ID },
    shippingDetails: shippingDetails(),
    hasMerchantReturnPolicy: merchantReturnPolicy(),
  };
}

function productProperties(product: Product): Json[] {
  const props: Json[] = [];
  if (product.cbd_percent > 0) {
    props.push({ "@type": "PropertyValue", name: "Taux de CBD", value: `${product.cbd_percent} %` });
  }
  if (product.thc_percent > 0 || product.tags.some((t) => ["fleur", "resine", "pre-roll"].includes(t))) {
    props.push({ "@type": "PropertyValue", name: "THC total", value: `≤ ${String(product.thc_percent || 0.3).replace(".", ",")} %` });
  }
  return props;
}

function productImages(product: Product): string[] {
  const list = product.images.length > 0 ? product.images : [product.image_url];
  return list.filter(Boolean).slice(0, 4).map(absoluteUrl);
}

function variantJsonLd(product: Product, groupId?: string): Json {
  const props = productProperties(product);
  return {
    "@type": "Product",
    "@id": `${absoluteUrl(productPath(product))}#product`,
    name: product.name,
    sku: product.sku || product.id,
    url: absoluteUrl(productPath(product)),
    image: productImages(product),
    description: product.description,
    category: CATEGORY_SEO_LABELS[product.category],
    ...(groupId ? { inProductGroupWithID: groupId } : {}),
    ...(product.weight_grams
      ? {
          size: `${product.weight_grams} g`,
          weight: { "@type": "QuantitativeValue", value: product.weight_grams, unitCode: "GRM" },
        }
      : {}),
    ...(props.length > 0 ? { additionalProperty: props } : {}),
    offers: offerJsonLd(product),
  };
}

/**
 * Fiche produit : un Product simple, ou un ProductGroup quand le produit
 * existe en plusieurs formats (variantes de poids, exprimées en « size »).
 */
export function productJsonLd(product: Product, variants: Product[]): Json {
  if (variants.length <= 1) {
    return { "@context": "https://schema.org", ...variantJsonLd(product) };
  }
  const lead = canonicalVariant(variants);
  const groupId = productFamilyKey(lead.slug);
  return {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    "@id": `${absoluteUrl(productPath(lead))}#group`,
    name: productFamilyName(lead.name),
    description: lead.description,
    url: absoluteUrl(productPath(lead)),
    image: productImages(lead),
    category: CATEGORY_SEO_LABELS[lead.category],
    productGroupID: groupId,
    variesBy: ["https://schema.org/size"],
    hasVariant: variants.map((v) => variantJsonLd(v, groupId)),
  };
}
