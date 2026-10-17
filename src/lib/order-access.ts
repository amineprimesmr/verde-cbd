import { createHmac, timingSafeEqual } from "node:crypto";

function signingKey() {
  return process.env.ORDER_ACCESS_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
}

export function createOrderAccessToken(orderNumber: string): string {
  const key = signingKey();
  if (!key) throw new Error("Order access signing key is missing");
  const expires = String(Math.floor(Date.now() / 1000) + 30 * 86400);
  const signature = createHmac("sha256", key).update(`${orderNumber}:${expires}`).digest("hex");
  return `${expires}.${signature}`;
}

export function verifyOrderAccessToken(orderNumber: string, token?: string): boolean {
  const key = signingKey();
  if (!key || !token || !/^\d{10}\.[a-f0-9]{64}$/.test(token)) return false;
  const [expires, signature] = token.split(".");
  if (Number(expires) < Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac("sha256", key).update(`${orderNumber}:${expires}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
