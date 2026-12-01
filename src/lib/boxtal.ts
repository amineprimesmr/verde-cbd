/**
 * Boxtal API v3 — serveur uniquement. Doc : developer.boxtal.com/fr/fr/apiv3
 *
 * Variables : BOXTAL_ACCESS_KEY et BOXTAL_SECRET_KEY (application « API v3 » de la
 * developer app Boxtal), BOXTAL_ENV (test | production), BOXTAL_WEBHOOK_SECRET
 * (secret choisi par nous, signe les webhooks), BOXTAL_CONTENT_ID (catégorie de
 * contenu, défaut « Plantes, fleurs, semences »), BOXTAL_SENDER_PHONE et, si l'adresse
 * d'expédition n'est pas le siège, BOXTAL_SENDER_STREET / _POSTAL_CODE / _CITY.
 */
import { createHmac, timingSafeEqual } from "crypto";

const BASE =
  process.env.BOXTAL_ENV === "production" ? "https://api.boxtal.com" : "https://api.boxtal.build";

export function isBoxtalConfigured() {
  return Boolean(process.env.BOXTAL_ACCESS_KEY && process.env.BOXTAL_SECRET_KEY);
}

export function isBoxtalTestMode() {
  return process.env.BOXTAL_ENV !== "production";
}

/** Offres proposées dans le portail (domicile uniquement : le point relais demande un choix au checkout). */
export const SHIPPING_OFFERS = [
  { code: "POFR-ColissimoAccess", label: "Colissimo domicile, sans signature", countries: ["FR"] },
  { code: "POFR-ColissimoExpert", label: "Colissimo domicile, avec signature", countries: ["FR"] },
  { code: "MONR-DomicileFrance", label: "Mondial Relay domicile", countries: ["FR"] },
  { code: "CHRP-Chrono18", label: "Chronopost 18 h (express)", countries: ["FR"] },
  { code: "POFR-ColissimoExpertInternational", label: "Colissimo international, avec signature", countries: ["BE"] },
  { code: "MONR-DomicileEurope", label: "Mondial Relay domicile Europe", countries: ["BE"] },
] as const;

export function offersFor(country: string) {
  return SHIPPING_OFFERS.filter((o) => (o.countries as readonly string[]).includes(country));
}

export function offerLabel(code: string | null | undefined) {
  return SHIPPING_OFFERS.find((o) => o.code === code)?.label ?? code ?? "";
}

export const TRACKING_STATUS_LABELS: Record<string, string> = {
  ANNOUNCED: "Étiquette créée, colis pas encore déposé",
  SHIPPED: "Pris en charge par le transporteur",
  IN_TRANSIT: "En cours d'acheminement",
  OUT_FOR_DELIVERY: "En cours de livraison",
  FAILED_ATTEMPT: "Tentative de livraison échouée",
  REACHED_DELIVERY_PICKUP_POINT: "Disponible en point de retrait",
  DELIVERED: "Livré",
  RETURNED: "Retourné à l'expéditeur",
  EXCEPTION: "Incident de livraison",
};

class BoxtalError extends Error {}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${process.env.BOXTAL_ACCESS_KEY}:${process.env.BOXTAL_SECRET_KEY}`).toString("base64");
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Boxtal ${method} ${path} ${res.status}: ${text.slice(0, 500)}`);
    let detail = "";
    try {
      const err = JSON.parse(text) as { message?: string; errors?: { message?: string }[] };
      detail = err.errors?.map((e) => e.message).filter(Boolean).join(" ; ") || err.message || "";
    } catch {}
    throw new BoxtalError(detail || `Boxtal a répondu ${res.status}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export interface BoxtalShipmentInput {
  orderNumber: string;
  offerCode: string;
  weightKg: number;
  valueEuros: number;
  recipient: {
    firstName: string;
    lastName: string;
    company?: string | null;
    email: string;
    phone: string;
    line1: string;
    line2?: string | null;
    postalCode: string;
    city: string;
    country: string;
  };
}

/** Téléphone au format attendu (chiffres avec indicatif, sans +). */
export function normalizePhone(phone: string, country: string) {
  const digits = phone.replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^00/, "");
  const prefix = { FR: "33", BE: "32", CH: "41" }[country] ?? "33";
  return digits.startsWith("0") ? prefix + digits.slice(1) : digits;
}

function senderAddress() {
  return {
    type: "BUSINESS",
    contact: {
      firstName: process.env.BOXTAL_SENDER_FIRST_NAME || "Sylvain",
      lastName: process.env.BOXTAL_SENDER_LAST_NAME || "Pigeon",
      company: "Impact Flower",
      email: process.env.BOXTAL_SENDER_EMAIL || "contact@impactflower.fr",
      phone: normalizePhone(process.env.BOXTAL_SENDER_PHONE || "", "FR"),
    },
    location: {
      street: process.env.BOXTAL_SENDER_STREET || "7 rue Lucie Aubrac",
      postalCode: process.env.BOXTAL_SENDER_POSTAL_CODE || "35150",
      city: process.env.BOXTAL_SENDER_CITY || "Corps-Nuds",
      countryIsoCode: "FR",
    },
  };
}

/** Commande l'envoi chez Boxtal. Le bordereau et le suivi arrivent ensuite (webhook ou actualisation). */
export async function createBoxtalShipment(input: BoxtalShipmentInput): Promise<{ id: string; priceExclTax?: number }> {
  if (!process.env.BOXTAL_SENDER_PHONE) throw new BoxtalError("BOXTAL_SENDER_PHONE manquant (téléphone de l'expéditeur).");
  const r = input.recipient;
  const res = await call<{ content?: { id?: string; deliveryPriceExclTax?: { value?: number } } }>(
    "POST",
    "/shipping/v3.1/shipping-order",
    {
      shippingOfferCode: input.offerCode,
      labelType: "PDF_A4",
      shipment: {
        externalId: input.orderNumber,
        fromAddress: senderAddress(),
        toAddress: {
          type: r.company ? "BUSINESS" : "RESIDENTIAL",
          contact: {
            firstName: r.firstName,
            lastName: r.lastName,
            ...(r.company ? { company: r.company } : {}),
            email: r.email,
            phone: normalizePhone(r.phone, r.country),
          },
          location: { street: r.line1, postalCode: r.postalCode, city: r.city, countryIsoCode: r.country },
          ...(r.line2 ? { additionalInformation: r.line2 } : {}),
        },
        packages: [
          {
            type: "PARCEL",
            externalId: input.orderNumber,
            weight: input.weightKg,
            length: 22,
            width: 16,
            height: 8,
            value: { value: Math.round(input.valueEuros * 100) / 100, currency: "EUR" },
            content: { id: process.env.BOXTAL_CONTENT_ID || "content:v1:20130", description: `Commande ${input.orderNumber}` },
          },
        ],
      },
    }
  );
  const id = res.content?.id;
  if (!id) throw new BoxtalError("Boxtal n'a pas renvoyé de référence d'envoi.");
  return { id, priceExclTax: res.content?.deliveryPriceExclTax?.value };
}

export interface BoxtalDocument {
  url: string;
  type: string;
}

export interface BoxtalTracking {
  status?: string;
  trackingNumber?: string;
  packageTrackingUrl?: string;
  trackingDateTime?: string;
  isFinal?: boolean;
}

export async function getBoxtalDocuments(id: string): Promise<BoxtalDocument[]> {
  const res = await call<{ content?: BoxtalDocument[] }>(
    "GET",
    `/shipping/v3.1/shipping-order/${encodeURIComponent(id)}/shipping-document`
  ).catch(() => ({ content: [] }));
  return res.content ?? [];
}

export async function getBoxtalTracking(id: string): Promise<BoxtalTracking[]> {
  const res = await call<{ content?: BoxtalTracking[] }>(
    "GET",
    `/shipping/v3.1/shipping-order/${encodeURIComponent(id)}/tracking`
  ).catch(() => ({ content: [] }));
  return res.content ?? [];
}

export async function cancelBoxtalShipment(id: string) {
  await call("DELETE", `/shipping/v3.1/shipping-order/${encodeURIComponent(id)}`);
}

/** Abonne le site aux bordereaux et au suivi (idempotent : ne recrée pas un abonnement existant). */
export async function subscribeBoxtalWebhooks(callbackUrl: string) {
  const secret = process.env.BOXTAL_WEBHOOK_SECRET;
  if (!secret) throw new BoxtalError("BOXTAL_WEBHOOK_SECRET manquant.");
  const list = await call<{ content?: { eventType?: string; callbackUrl?: string }[] }>("GET", "/shipping/v3.1/subscription");
  const existing = new Set(
    (list.content ?? []).filter((s) => s.callbackUrl === callbackUrl).map((s) => s.eventType)
  );
  for (const eventType of ["DOCUMENT_CREATED", "TRACKING_CHANGED"]) {
    if (!existing.has(eventType)) {
      await call("POST", "/shipping/v3.1/subscription", { eventType, callbackUrl, webhookSecret: secret });
    }
  }
}

/** Vérifie l'en-tête x-bxt-signature (HMAC SHA256 du corps brut, en hexadécimal ou base64). */
export function verifyBoxtalSignature(rawBody: string, signature: string | null) {
  const secret = process.env.BOXTAL_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const mac = createHmac("sha256", secret).update(rawBody).digest();
  const sig = signature.trim();
  for (const expected of [mac.toString("hex"), mac.toString("base64")]) {
    const a = Buffer.from(expected);
    const b = Buffer.from(sig.length === expected.length && /^[0-9A-F]+$/.test(sig) ? sig.toLowerCase() : sig);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}
