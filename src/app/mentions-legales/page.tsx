import { LegalLayout } from "@/components/layout/legal-layout";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Mentions légales",
  description:
    "Mentions légales du site impactflower.fr, édité par PIGEON & CO : éditeur, hébergeur et conformité des produits CBD vendus.",
  path: "/mentions-legales",
});

export default function MentionsLegalesPage() {
  return (
    <LegalLayout title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>
        Le site impactflower.fr est édité par PIGEON &amp; CO, SAS à associé unique au
        capital de 1 000 €, immatriculée au RCS de Rennes sous le n° 914 262 126.<br />
        Siège social : 7 rue Lucie Aubrac, 35150 Corps-Nuds.<br />
        Directeur de la publication : Sylvain Pigeon, président.

      </p>

      <h2>Hébergement</h2>
      <p>
        Vercel Inc.<br />
        440 N Barranca Ave #4133, Covina, CA 91723, États-Unis<br />
        Site : vercel.com
      </p>

      <h2>Produits vendus</h2>
      <p>
        Impact Flower commercialise des produits à base de chanvre (CBD) conformes à la
        législation française en vigueur. Tous nos produits finis contiennent un
        taux de THC total inférieur ou égal à 0,3%. Les produits sont réservés
        aux personnes majeures (18 ans et plus).
      </p>

      <h2>Avertissement</h2>
      <p>
        Le CBD n&apos;est pas un médicament et ne peut se substituer à un traitement
        médical. En cas de doute, consultez un professionnel de santé. PIGEON &amp; CO
        décline toute responsabilité en cas d&apos;usage non conforme de ses produits.
      </p>
    </LegalLayout>
  );
}
