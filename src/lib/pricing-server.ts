/** Recalcul serveur du panier — ne jamais importer côté client. */
import { INTERNATIONAL_RATES, type ShippingCountry } from "@/lib/shipping-countries";
import type { Product, ShippingRate } from "@/types";
import { getBestShippingRate } from "@/lib/data/catalog";
import { getProducts, getShippingRates } from "@/lib/data/products";

import {
  getLinePriceCents,
  getOrderTotals,
  getShippingCents,
  MAX_QUANTITY_PER_LINE,
  type ClientCartLine,
  type PricedLine,
  type PricingIssue,
  type ServerPricingResult,
} from "@/lib/pricing";

/**
 * Recalcule le panier à partir du catalogue serveur. Aucune donnée tarifaire
 * du client n'est utilisée : les montants envoyés servent uniquement à
 * détecter un écart (prix modifié, tentative de fraude) et refuser la commande.
 */
export async function priceCartOnServer(
  rawItems: unknown,
  shippingRateId: unknown,
  country: ShippingCountry = "FR"
): Promise<ServerPricingResult> {

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, status: 400, error: "Panier vide", issues: [], products: [] };
  }
  if (rawItems.length > 50) {
    return { ok: false, status: 400, error: "Panier invalide", issues: [], products: [] };
  }

  // Fusionne les doublons éventuels et valide la forme.
  const merged = new Map<string, ClientCartLine>();
  const issues: PricingIssue[] = [];
  for (const raw of rawItems as Record<string, unknown>[]) {
    const id = typeof raw?.product_id === "string" ? raw.product_id : null;
    const qty = raw?.quantity;
    if (!id || typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QUANTITY_PER_LINE) {
      issues.push({ code: "INVALID_ITEM", product_id: id ?? undefined, message: "Article ou quantité invalide." });
      continue;
    }
    const prev = merged.get(id);
    merged.set(id, {
      product_id: id,
      quantity: (prev?.quantity ?? 0) + qty,
      line_total_cents: typeof raw.line_total_cents === "number" ? raw.line_total_cents : undefined,
      unit_price_cents: typeof raw.unit_price_cents === "number" ? raw.unit_price_cents : undefined,
    });
  }
  if (issues.length) {
    return { ok: false, status: 400, error: "Panier invalide", issues, products: [] };
  }

  const catalog = await getProducts();
  // Les paniers enregistrés avant l'ouverture des ventes portent l'ancien
  // identifiant du catalogue statique, égal au slug : on accepte les deux.
  const byId = new Map(catalog.flatMap((p) => [[p.slug, p] as const, [p.id, p] as const]));
  const lines: PricedLine[] = [];
  const touched: Product[] = [];

  for (const line of merged.values()) {
    if (line.quantity > MAX_QUANTITY_PER_LINE) {
      issues.push({ code: "INVALID_ITEM", product_id: line.product_id, message: "La quantité maximale par article est dépassée." });
      continue;
    }
    const product = byId.get(line.product_id);
    if (!product || !product.is_active) {
      issues.push({
        code: "PRODUCT_UNAVAILABLE",
        product_id: line.product_id,
        message: "Un article de votre panier n'est plus disponible.",
      });
      continue;
    }
    touched.push(product);

    if (product.stock < line.quantity) {
      issues.push({
        code: "OUT_OF_STOCK",
        product_id: product.id,
        available: Math.max(0, product.stock),
        message:
          product.stock > 0
            ? `Plus que ${product.stock} « ${product.name} » en stock.`
            : `« ${product.name} » est en rupture de stock.`,
      });
      continue;
    }

    const total = getLinePriceCents(product, line.quantity);

    // Vérification de l'écart de prix déclaré par le client.
    const declared =
      line.line_total_cents ??
      (line.unit_price_cents !== undefined ? line.unit_price_cents * line.quantity : undefined);
    const mismatch =
      line.line_total_cents !== undefined
        ? line.line_total_cents !== total
        : declared !== undefined && declared < total; // ancien format : prix unitaire de base ≥ prix pack
    if (mismatch) {
      issues.push({
        code: "PRICE_MISMATCH",
        product_id: product.id,
        expected_cents: total,
        message: `Le prix de « ${product.name} » a été mis à jour.`,
      });
      continue;
    }

    lines.push({
      product_id: product.id,
      product_name: product.name,
      product_sku: product.sku,
      quantity: line.quantity,
      unit_price_cents: Math.round(total / line.quantity),
      total_cents: total,
    });
  }

  if (issues.length) {
    return {
      ok: false,
      status: 409,
      error: issues.map((i) => i.message).join(" "),
      issues,
      products: touched,
    };
  }

  const subtotal = lines.reduce((s, l) => s + l.total_cents, 0);
  if (country !== "FR") {
    const intl = INTERNATIONAL_RATES[country];
    return { ok: true, lines, shippingRate: intl, totals: getOrderTotals(subtotal, intl.price_cents) };
  }
  const rates = await getShippingRates(subtotal);
  const requested =
    typeof shippingRateId === "string" ? rates.find((r) => r.id === shippingRateId) : undefined;
  const shippingRate = requested ?? getBestShippingRate(rates, subtotal);
  const shipping = getShippingCents(shippingRate, subtotal);

  return {
    ok: true,
    lines,
    shippingRate,
    totals: getOrderTotals(subtotal, shipping),
  };
}
