import { CheckoutForm } from "@/components/shop/checkout-form";
import { getProducts, getShippingRates } from "@/lib/data/products";
import { COMMERCE_ENABLED } from "@/lib/commerce";
import { isDevCheckoutEnabled } from "@/lib/dev-checkout";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = { title: "Passer ma commande", robots: NOINDEX };

export default async function CheckoutPage() {
  const [shippingRates, catalog] = await Promise.all([
    getShippingRates(0),
    getProducts(),
  ]);

  return (
    <CheckoutForm
      shippingRates={shippingRates}
      catalog={catalog}
      demoMode={!COMMERCE_ENABLED && isDevCheckoutEnabled()}
      paymentsPending={!COMMERCE_ENABLED && !isDevCheckoutEnabled()}
    />
  );
}

/** Prix et stock viennent de la base en mode vente : page régénérée au plus toutes les 60 s. */
export const revalidate = 60;
