/**
 * Tarification centralisée — partagée client / serveur.
 *
 * Les fonctions pures (calcul de ligne, totaux, livraison) sont importables
 * côté client pour l'affichage. `priceCartOnServer` recalcule tout à partir
 * du catalogue serveur : c'est la seule source de vérité pour /api/checkout.
 */
import type { Product, ShippingRate } from "@/types";
import { getPackOptions } from "@/lib/data/product-page-content";
import {
  FREE_SHIPPING_THRESHOLD,
  getBestShippingRate,
} from "@/lib/data/catalog";

export { FREE_SHIPPING_THRESHOLD };

/** TVA française incluse dans les prix affichés (prix TTC). */
export const VAT_RATE = 0.2;
export const MAX_QUANTITY_PER_LINE = 20;

type PriceableProduct = Pick<Product, "price_cents" | "compare_at_price_cents"> &
  Partial<Pick<Product, "weight_grams">>;

/**
 * Prix d'une ligne selon les paliers de pack (1 / 2 / 3 unités) définis dans
 * getPackOptions. La quantité est décomposée en packs, du plus grand au plus
 * petit : 5 unités = 1 pack de 3 + 1 pack de 2.
 */
export function getLinePriceCents(product: PriceableProduct, quantity: number): number {
  if (quantity <= 0) return 0;
  const packs = [...getPackOptions(product.price_cents, product.compare_at_price_cents, !!product.weight_grams)]
    .filter((p) => p.quantity > 0)
    .sort((a, b) => b.quantity - a.quantity);
  let remaining = quantity;
  let total = 0;
  for (const pack of packs) {
    const n = Math.floor(remaining / pack.quantity);
    total += n * pack.priceCents;
    remaining -= n * pack.quantity;
  }
  // Sécurité si aucun pack unitaire n'existait.
  total += remaining * product.price_cents;
  return total;
}

/** Prix barré de référence d'une ligne (sans remise). */
export function getLineCompareCents(product: PriceableProduct, quantity: number): number {
  return Math.max(
    (product.compare_at_price_cents ?? product.price_cents) * quantity,
    product.price_cents * quantity
  );
}

export function getCartSubtotalCents(
  items: { product: PriceableProduct; quantity: number }[]
): number {
  return items.reduce((s, i) => s + getLinePriceCents(i.product, i.quantity), 0);
}

/** Frais de port : offerts pour tout mode au-delà du seuil. */
export function getShippingCents(rate: ShippingRate | undefined, subtotalCents: number): number {
  if (subtotalCents >= FREE_SHIPPING_THRESHOLD) return 0;
  return rate?.price_cents ?? 0;
}

/** Totaux d'une commande — prix TTC, la TVA est incluse (pas ajoutée). */
export function getOrderTotals(subtotalCents: number, shippingCents: number) {
  const total = subtotalCents + shippingCents;
  const tax = Math.round(total - total / (1 + VAT_RATE));
  return { subtotal: subtotalCents, shipping: shippingCents, tax, total };
}

/* -------------------------------------------------------------------------- */
/*                               Côté serveur                                  */
/* -------------------------------------------------------------------------- */

export interface ClientCartLine {
  product_id: string;
  quantity: number;
  /** Montant de ligne attendu par le client (optionnel, vérifié). */
  line_total_cents?: number;
  /** Ancien format : prix unitaire attendu par le client (optionnel, vérifié). */
  unit_price_cents?: number;
}

export interface PricedLine {
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price_cents: number;
  total_cents: number;
}

export type PricingIssue =
  | { code: "INVALID_ITEM"; product_id?: string; message: string }
  | { code: "PRODUCT_UNAVAILABLE"; product_id: string; message: string }
  | { code: "OUT_OF_STOCK"; product_id: string; available: number; message: string }
  | { code: "PRICE_MISMATCH"; product_id: string; expected_cents: number; message: string };

export type ServerPricingResult =
  | {
      ok: true;
      lines: PricedLine[];
      shippingRate: ShippingRate;
      totals: ReturnType<typeof getOrderTotals>;
    }
  | {
      ok: false;
      status: 400 | 409;
      error: string;
      issues: PricingIssue[];
      /** Produits à jour, pour resynchroniser le panier client. */
      products: Product[];
    };

