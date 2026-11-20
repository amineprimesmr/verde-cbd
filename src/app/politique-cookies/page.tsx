import { LegalLayout } from "@/components/layout/legal-layout";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Politique de cookies",
  description:
    "Cookies utilisés sur impactflower.fr, dont le cookie de vérification de l’âge, et comment les gérer.",
  path: "/politique-cookies",
});

export default function CookiesPage() {
  return (
    <LegalLayout title="Politique de cookies">
      <p>
        Le site Impact Flower utilise des cookies pour assurer son bon fonctionnement
        et améliorer votre expérience.
      </p>

      <h2>Cookies essentiels</h2>
      <p>
        Nécessaires au fonctionnement du site : session utilisateur, panier,
        vérification d&apos;âge (conservé 30 jours, sans votre date de naissance).
        Ces cookies ne peuvent pas être désactivés.
      </p>

      <h2>Cookies analytiques</h2>
      <p>
        Nous pouvons utiliser des cookies analytiques pour comprendre comment
        le site est utilisé. Vous pouvez les refuser via notre bandeau de
        consentement.
      </p>

      <h2>Gestion des cookies</h2>
      <p>
        Vous pouvez configurer votre navigateur pour refuser les cookies.
        Cela peut affecter certaines fonctionnalités du site (panier, compte).
      </p>
    </LegalLayout>
  );
}
