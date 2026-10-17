import assert from "node:assert/strict";

const base = process.argv[2];
if (!base || !/^https:\/\//.test(base)) throw new Error("Pass a deployed HTTPS URL");
const get = (path, init) => fetch(new URL(path, base), init);
const home = await get("/");
assert.equal(home.status, 200);
const html = await home.text();
assert.ok(!html.includes("Vérification de l&#x27;âge"));
assert.ok(html.includes("Boutique de démonstration"));
const catalog = await (await get("/api/checkout/catalog")).json();
assert.equal(catalog.products.length, 44);
assert.ok(catalog.products.every((p) => !/h4cbd|puff/i.test(p.slug)));
for (const path of ["/boutique", "/panier", "/checkout", "/contact", "/faq", "/mentions-legales"]) {
  assert.equal((await get(path)).status, 200, path);
}
const product = catalog.products.find((p) => p.slug === "fleur-amnesia-haze-3g");
assert.ok(product);
assert.equal((await get(`/produit/${product.slug}`)).status, 200);
assert.equal((await get(product.image_url)).status, 200);
const missing = await get("/produit/produit-inexistant-verify");
assert.ok([200, 404].includes(missing.status)); // Next.js sends 200 for streamed notFound responses.
assert.ok((await missing.text()).includes("Erreur 404"));
const admin = await get("/admin", { redirect: "manual" });
assert.ok([302,303,307,308].includes(admin.status));
const post = (path, body) => get(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
assert.equal((await post("/api/checkout", {})).status, 503);
const contact = { email: "test@example.com", shipping_first_name: "Test", shipping_last_name: "Boutique", shipping_address_line1: "12 rue de test", shipping_city: "Paris", shipping_postal_code: "75001", shipping_phone: "0600000000", billing_same_as_shipping: true, age_confirmed: true, terms_accepted: true };
const forged = await post("/api/checkout/dev", { ...contact, items: [{ product_id: product.id, quantity: 1, line_total_cents: 1 }] });
assert.equal(forged.status, 409);
const tooMany = await post("/api/checkout/dev", { ...contact, items: [{ product_id: product.id, quantity: 15 }, { product_id: product.id, quantity: 15 }] });
assert.equal(tooMany.status, 409);
const simulation = await post("/api/checkout/dev", { ...contact, items: [{ product_id: product.id, quantity: 2, line_total_cents: Math.round(product.price_cents * 2 * .9) }] });
assert.equal(simulation.status, 200);
const order = await simulation.json();
assert.equal(order.dev, true);
assert.equal(order.order.items[0].quantity, 2);
assert.equal(order.order.total_cents, order.order.subtotal_cents + order.order.shipping_cents);
assert.ok(!order.payment_url);
console.log("Déploiement vérifié : pages, 44 références, contrôle des prix/quantités, commande simulée, protection admin et paiements réels désactivés.");
