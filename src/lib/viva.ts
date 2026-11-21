/**
 * Viva.com Smart Checkout — serveur uniquement.
 * Doc : developer.viva.com/smart-checkout/smart-checkout-integration
 *
 * Variables : VIVA_ENV (demo | production), VIVA_CLIENT_ID, VIVA_CLIENT_SECRET
 * (identifiants Smart Checkout), VIVA_SOURCE_CODE (code à 4 chiffres de la source
 * de paiement), VIVA_MERCHANT_ID et VIVA_API_KEY (vérification du webhook).
 */

const DEMO = process.env.VIVA_ENV !== "production";
const HOSTS = DEMO
  ? { accounts: "https://demo-accounts.vivapayments.com", api: "https://demo-api.vivapayments.com", www: "https://demo.vivapayments.com" }
  : { accounts: "https://accounts.vivapayments.com", api: "https://api.vivapayments.com", www: "https://www.vivapayments.com" };

export function isVivaConfigured() {
  return Boolean(process.env.VIVA_CLIENT_ID && process.env.VIVA_CLIENT_SECRET && process.env.VIVA_SOURCE_CODE);
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const basic = Buffer.from(`${process.env.VIVA_CLIENT_ID}:${process.env.VIVA_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${HOSTS.accounts}/connect/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Viva token ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

/** Crée la commande de paiement et renvoie son code (16 chiffres, gardé en texte). */
export async function createVivaOrder(params: {
  amountCents: number;
  orderNumber: string;
  email: string;
  fullName: string;
  phone?: string;
  countryCode: string;
}): Promise<{ orderCode: string; checkoutUrl: string }> {
  const token = await getToken();
  const res = await fetch(`${HOSTS.api}/checkout/v2/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: params.amountCents,
      customerTrns: `Commande ${params.orderNumber} — Impact Flower`,
      merchantTrns: params.orderNumber,
      sourceCode: process.env.VIVA_SOURCE_CODE,
      paymentTimeout: 1800,
      customer: {
        email: params.email,
        fullName: params.fullName,
        phone: params.phone,
        countryCode: params.countryCode,
        requestLang: "fr-FR",
      },
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Viva order ${res.status}: ${await res.text()}`);
  // Le code dépasse Number.MAX_SAFE_INTEGER : on le lit dans le texte brut.
  const raw = await res.text();
  const orderCode = raw.match(/"orderCode"\s*:\s*"?(\d+)"?/)?.[1];
  if (!orderCode) throw new Error(`Viva order: réponse inattendue ${raw.slice(0, 200)}`);
  return { orderCode, checkoutUrl: `${HOSTS.www}/web/checkout?ref=${orderCode}&color=1f4d2e` };
}

export interface VivaTransaction {
  orderCode: string;
  statusId: string;
  amountCents: number;
}

/** Relit une transaction chez Viva : seule source fiable du statut. */
export async function getVivaTransaction(transactionId: string): Promise<VivaTransaction | null> {
  if (!/^[0-9a-f-]{36}$/i.test(transactionId)) return null;
  const token = await getToken();
  const res = await fetch(`${HOSTS.api}/checkout/v2/transactions/${transactionId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Viva transaction", res.status, await res.text());
    return null;
  }
  const raw = await res.text();
  const data = JSON.parse(raw) as { statusId?: string; amount?: number };
  const orderCode = raw.match(/"orderCode"\s*:\s*"?(\d+)"?/)?.[1] ?? "";
  return { orderCode, statusId: data.statusId ?? "", amountCents: Math.round((data.amount ?? 0) * 100) };
}

/** Clé que l'URL du webhook doit renvoyer quand Viva la vérifie. */
export async function getVivaWebhookKey(): Promise<string | null> {
  const id = process.env.VIVA_MERCHANT_ID;
  const key = process.env.VIVA_API_KEY;
  if (!id || !key) return null;
  const res = await fetch(`${HOSTS.www}/api/messages/config/token`, {
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${key}`).toString("base64")}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return ((await res.json()) as { Key?: string }).Key ?? null;
}
