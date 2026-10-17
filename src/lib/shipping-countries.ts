/**
 * Pays livrés. La France utilise la grille Colissimo stockée en base
 * (4,90 €, offerte dès 70 €) ; les autres pays ont un tarif Colissimo
 * international fixe, sans livraison offerte.
 */
import type { ShippingRate } from "@/types";

export type ShippingCountry = "FR" | "BE" | "LU" | "CH";

export const SHIPPING_COUNTRIES: {
  code: ShippingCountry;
  label: string;
  postalPattern: RegExp;
  postalHint: string;
}[] = [
  { code: "FR", label: "France métropolitaine", postalPattern: /^\d{5}$/, postalHint: "5 chiffres" },
  { code: "BE", label: "Belgique", postalPattern: /^\d{4}$/, postalHint: "4 chiffres" },
  { code: "LU", label: "Luxembourg", postalPattern: /^(L-?)?\d{4}$/i, postalHint: "4 chiffres" },
  { code: "CH", label: "Suisse", postalPattern: /^\d{4}$/, postalHint: "4 chiffres" },
];

export const INTERNATIONAL_RATES: Record<Exclude<ShippingCountry, "FR">, ShippingRate> = {
  BE: { id: "intl-be", name: "Colissimo International", description: "Livraison à domicile en Belgique, 3-5 jours", price_cents: 990, min_order_cents: 0, estimated_days: "3-5 jours" },
  LU: { id: "intl-lu", name: "Colissimo International", description: "Livraison à domicile au Luxembourg, 3-5 jours", price_cents: 990, min_order_cents: 0, estimated_days: "3-5 jours" },
  CH: { id: "intl-ch", name: "Colissimo International", description: "Livraison à domicile en Suisse, 4-7 jours, droits de douane éventuels à la charge du destinataire", price_cents: 1490, min_order_cents: 0, estimated_days: "4-7 jours" },
};

export function isShippingCountry(value: unknown): value is ShippingCountry {
  return SHIPPING_COUNTRIES.some((c) => c.code === value);
}

export function getCountry(code: ShippingCountry) {
  return SHIPPING_COUNTRIES.find((c) => c.code === code) ?? SHIPPING_COUNTRIES[0];
}
