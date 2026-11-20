import { LegalLayout } from "@/components/layout/legal-layout";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Conditions générales de vente",
  description:
    "Conditions générales de vente de la boutique CBD Impact Flower : commande, prix, paiement, livraison, droit de rétractation et responsabilité.",
  path: "/cgv",
});

export default function CGVPage() {
  return (
    <LegalLayout title="Conditions Générales de Vente">
      <p>Dernière mise à jour : octobre 2026</p>

      <h2>Article 1 — Objet</h2>
      <p>
        Les présentes Conditions Générales de Vente (CGV) régissent les relations
        contractuelles entre PIGEON &amp; CO (SAS au capital de 1 000 €, RCS Rennes 914 262 126, 7 rue Lucie Aubrac, 35150 Corps-Nuds), exploitant la marque Impact Flower, et tout client souhaitant acheter des
        produits CBD via le site impactflower.fr.
      </p>

      <h2>Article 2 — Produits</h2>
      <p>
        Les produits proposés sont des produits à base de chanvre (CBD) conformes
        à la réglementation française. Le taux de THC de chaque produit est
        inférieur ou égal à 0,3%. Les caractéristiques de chaque produit sont
        disponibles sur demande ou téléchargeables depuis les fiches produits.
      </p>

      <h2>Article 3 — Commande et paiement</h2>
      <p>
        Toute commande implique l&apos;acceptation des présentes CGV et la
        confirmation d&apos;être majeur (18 ans minimum). Le paiement peut s&apos;effectuer
        par virement bancaire ou carte bancaire. La commande n&apos;est validée qu&apos;après
        confirmation du paiement.
      </p>

      <h2>Article 4 — Livraison</h2>
      <p>
        Les commandes sont expédiées sous 24 à 48h ouvrées après confirmation du
        paiement. Les colis sont expédiés en Colissimo (4,90 € TTC).
        La livraison est gratuite à partir de 70 € d&apos;achat.
        Impact Flower livre en France métropolitaine, en Belgique et en Suisse. Pour la Suisse, les éventuels droits et taxes d&apos;importation sont à la charge du destinataire.
      </p>

      <h2>Article 5 — Droit de rétractation</h2>
      <p>
        Conformément à l&apos;article L221-28 du Code de la consommation, le droit
        de rétractation ne s&apos;applique pas aux produits descellés après livraison
        et ne pouvant être renvoyés pour des raisons d&apos;hygiène ou de protection
        de la santé. Pour les produits non descellés, vous disposez de 14 jours
        pour exercer votre droit de rétractation.
      </p>

      <h2>Article 6 — Responsabilité</h2>
      <p>
        CBD s&apos;engage à fournir des produits conformes à leur description.
        Le client est seul responsable de l&apos;usage qu&apos;il fait des produits
        achetés. Les produits CBD ne sont pas des médicaments.
      </p>

      <h2>Article 7 — Données personnelles</h2>
      <p>
        Les données collectées sont traitées conformément à notre{" "}
        <a href="/politique-confidentialite" className="text-emerald-700 underline">
          politique de confidentialité
        </a>
        .
      </p>

      <h2>Article 8 — Litiges</h2>
      <p>
        En cas de litige, une solution amiable sera recherchée. À défaut, les
        tribunaux de Rennes seront compétents. Le client peut recourir à un
        médiateur de la consommation.
      </p>
    </LegalLayout>
  );
}
