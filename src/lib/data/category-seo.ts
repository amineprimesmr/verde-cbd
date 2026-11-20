/**
 * Contenu éditorial des pages catégories (SEO).
 * Règle : aucune allégation santé (cf. HEALTH_CLAIM dans product-detail.tsx),
 * aucun conseil de combustion. « {prixMin} » est remplacé par le plus bas prix
 * au gramme de la catégorie, « {prixMax} » par le plus élevé, calculés depuis le catalogue.
 */
import type { ProductCategory } from "@/types";

export interface CategorySeoContent {
  category: ProductCategory;
  path: string;
  /** Balise <title>, sans le suffixe « | Impact Flower ». */
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  image: string;
  imageAlt: string;
  sections: { title: string; paragraphs: string[] }[];
  faqs: { q: string; a: string }[];
}

export const CATEGORY_SEO: CategorySeoContent[] = [
  {
    category: "fleurs",
    path: "/fleurs-cbd",
    metaTitle: "Fleurs CBD : Amnesia, White Widow, Strawberry dès {prixMin}/g",
    metaDescription:
      "Fleurs CBD en ligne : Amnesia Haze, White Widow, Strawberry, Lemon Skunk… De 1 à 10 g dès {prixMin}/g, THC ≤ 0,3 %, expédition le jour même.",
    h1: "Fleurs CBD",
    intro:
      "Amnesia Haze, White Widow, Strawberry, Lemon Skunk, Charlotte's Angels ou Super Skunk boostée : nos fleurs de CBD de 1 à 10 g, dès {prixMin}/g, THC ≤ 0,3 %.",
    image: "/images/categories/fleurs.jpg",
    imageAlt: "Fleurs de CBD Impact Flower",
    sections: [
      {
        title: "Acheter des fleurs CBD en ligne",
        paragraphs: [
          "Chaque fleur de CBD de notre boutique est choisie pour son profil aromatique, sa présentation et la régularité de ses lots. Vous trouverez des variétés classiques comme la White Widow, au caractère terreux et boisé, des profils Haze frais et citronnés comme l'Amnesia Haze, et des fleurs gourmandes comme la Strawberry aux notes de fruits rouges.",
          "Nos références indoor hydro (Amnesia Haze, Charlotte's Angels) sont cultivées en intérieur, sans terre, avec un apport contrôlé en nutriments. Les fleurs boostées (Super Skunk, Super Lemon) sont cultivées sous serre puis enrichies d'extraits naturels de plantes, d'où un taux de CBD plus élevé, jusqu'à 23 %.",
        ],
      },
      {
        title: "Des fleurs CBD pas cher : le prix au gramme baisse avec le format",
        paragraphs: [
          "Toutes nos fleurs existent en sachets de 1, 3, 5 et 10 g. Le format 1 g permet de découvrir une variété ; le format 10 g fait baisser le prix au gramme jusqu'à {prixMin}. Comparez toutes nos références sur la page CBD pas cher, classées par prix au gramme.",
        ],
      },
      {
        title: "Livraison rapide et colis discret",
        paragraphs: [
          "Toute commande payée avant 14 h (jours ouvrés) part le jour même en Colissimo, avec suivi. Comptez 48 à 72 h en France métropolitaine : 4,90 €, offerte dès 70 € d'achat. Nous livrons aussi la Belgique et la Suisse, toujours dans un emballage neutre.",
        ],
      },
      {
        title: "Des fleurs de CBD légales en France",
        paragraphs: [
          "Nos fleurs contiennent un taux de THC total inférieur ou égal à 0,3 %, conformément à la réglementation française. Le CBD n'est pas un stupéfiant et nos produits ne sont pas des médicaments. Ils sont réservés aux personnes majeures.",
        ],
      },
    ],
    faqs: [
      {
        q: "Quelle fleur CBD choisir pour commencer ?",
        a: "La White Widow et l'Amnesia Haze Indoor Hydro sont deux valeurs sûres : profils aromatiques connus, disponibles dès 1 g pour découvrir la variété avant de passer à un format plus grand.",
      },
      {
        q: "Quelle est la différence entre une fleur CBD indoor et une fleur boostée ?",
        a: "Une fleur indoor hydro est cultivée en intérieur, sans terre. Une fleur boostée est cultivée sous serre puis enrichie d'extraits naturels de plantes et de pollen, ce qui augmente son taux de CBD (22 à 23 % sur nos références).",
      },
      {
        q: "Combien coûte une fleur CBD au gramme ?",
        a: "Le prix dépend de la variété et du format : de {prixMin}/g en sachet de 10 g à {prixMax}/g pour nos fleurs premium en sachet de 1 g.",
      },
      {
        q: "Les fleurs CBD sont-elles légales en France ?",
        a: "Oui, dès lors que leur taux de THC total est inférieur ou égal à 0,3 %. Toutes nos fleurs respectent ce seuil et sont réservées aux personnes majeures.",
      },
    ],
  },
  {
    category: "resines",
    path: "/resine-cbd",
    metaTitle: "Résine CBD : Libanais, Marocaine, Moonrock dès {prixMin}/g",
    metaDescription:
      "Résines CBD en ligne : Libanais rouge, Marocaine Ounas Edin, Moonrock Green, gammes High Vibes et High Mode. De 1 à 10 g dès {prixMin}/g, THC ≤ 0,3 %, colis discret.",
    h1: "Résines CBD",
    intro:
      "Libanais rouge, Marocaine Ounas Edin, Moonrock Green et résines des gammes High Vibes et High Mode : du hash CBD de 1 à 10 g, dès {prixMin}/g, THC ≤ 0,3 %.",
    image: "/images/categories/resines.jpg",
    imageAlt: "Résines de CBD Impact Flower",
    sections: [
      {
        title: "Résine CBD, hash et Moonrock",
        paragraphs: [
          "La résine de CBD, aussi appelée hash CBD, est obtenue à partir des trichomes du chanvre, puis pressée. Notre Libanais rouge est pressé à la main ; la Marocaine Ounas Edin offre un profil terreux et boisé ; les résines High Vibes et High Mode se distinguent par leur texture, mousseuse ou grasse et malléable.",
          "La Moonrock Green est une fleur de CBD française cultivée en intérieur, enrobée de wax et de pollen de CBD : son taux de CBD annoncé atteint 50 %.",
        ],
      },
      {
        title: "Comment utiliser une résine CBD",
        paragraphs: [
          "Nos résines sont destinées à l'infusion (80 °C pendant 10 minutes) ou à la vaporisation à basse température, 180 °C au plus, avec un vaporisateur adapté comme le VOVA Volks de notre rayon accessoires.",
        ],
      },
      {
        title: "Résine CBD pas cher selon le format",
        paragraphs: [
          "Les résines sont proposées en 1, 5 et 10 g (1, 3, 5 et 10 g pour les gammes High Vibes et High Mode). Plus le format est grand, plus le prix au gramme baisse : à partir de {prixMin} en 10 g.",
        ],
      },
      {
        title: "Expédition rapide en France, Belgique et Suisse",
        paragraphs: [
          "Commande payée avant 14 h (jours ouvrés) : expédition le jour même, livraison Colissimo en 48 à 72 h en France, offerte dès 70 €. Colis neutre, sans mention du contenu.",
        ],
      },
    ],
    faqs: [
      {
        q: "Comment consommer une résine CBD ?",
        a: "En infusion (80 °C, 10 minutes) ou en vaporisation à basse température, 180 °C au plus. Nos résines ne sont pas destinées à être fumées.",
      },
      {
        q: "Quelle différence entre la résine CBD et la fleur CBD ?",
        a: "La fleur est la sommité séchée de la plante. La résine est un concentré de trichomes pressé, plus dense, au goût souvent plus marqué.",
      },
      {
        q: "La résine CBD est-elle légale ?",
        a: "Oui, si son taux de THC total est inférieur ou égal à 0,3 %. Toutes nos résines respectent ce seuil et sont réservées aux personnes majeures.",
      },
    ],
  },
  {
    category: "effets-puissants",
    path: "/cbd-puissant",
    metaTitle: "CBD puissant : High Vibes, High Mode, No Limit, Caviar Haze",
    metaDescription:
      "Fleurs, résines et pre-rolls des gammes High Vibes, High Mode et No Limit, Caviar Haze premium. Profils aromatiques intenses, THC ≤ 0,3 %, de 1 à 10 g dès {prixMin}/g.",
    h1: "CBD puissant",
    intro:
      "Gammes High Vibes, High Mode et No Limit, Caviar Haze premium et pre-rolls : nos références les plus intenses en arômes, de 1 à 10 g, THC ≤ 0,3 %.",
    image: "/images/categories/effets-puissants.jpg",
    imageAlt: "Fleurs et résines CBD des gammes High Vibes, High Mode et No Limit",
    sections: [
      {
        title: "Trois gammes aux profils marqués",
        paragraphs: [
          "High Vibes réunit une fleur Lemon zestée et deux résines, AYA et Marocain. High Mode décline des classiques comme l'Amnesia, la Critical et la Skittles, ainsi que la résine Bubble Alien. No Limit mise sur des profils gourmands : Bubble et Cookie.",
          "La Caviar Haze, notre best-seller, est cultivée en hydroponie et sélectionnée pour la présentation et la finition de ses fleurs. Les pre-rolls Jack Herer et Skittles sont prêts à l'emploi, conditionnés en tube.",
        ],
      },
      {
        title: "Formats et prix",
        paragraphs: [
          "Chaque référence existe en 1, 3, 5 et 10 g, à partir de {prixMin} le gramme en sachet de 10 g. Le format 1 g permet de comparer plusieurs gammes avant de choisir.",
        ],
      },
      {
        title: "Conformité",
        paragraphs: [
          "Toutes ces références contiennent un taux de THC total inférieur ou égal à 0,3 %. Elles sont réservées aux personnes majeures et ne sont pas des médicaments.",
        ],
      },
    ],
    faqs: [
      {
        q: "Que signifie « CBD puissant » chez Impact Flower ?",
        a: "C'est notre sélection de références aux profils aromatiques les plus intenses : gammes High Vibes, High Mode et No Limit, Caviar Haze et pre-rolls. Toutes respectent le seuil légal de 0,3 % de THC total.",
      },
      {
        q: "Ces produits sont-ils légaux ?",
        a: "Oui. Leur taux de THC total est inférieur ou égal à 0,3 %, conformément à la réglementation française. Ils sont réservés aux personnes majeures.",
      },
    ],
  },
  {
    category: "accessoires",
    path: "/accessoires-cbd",
    metaTitle: "Accessoires CBD : grinder, feuilles, filtres, vaporisateur",
    metaDescription:
      "Grinder, feuilles slim, filtres charbon actif, vaporisateur herbes sèches VOVA Volks et mélange sans tabac Mijane : les accessoires pour vos fleurs et résines CBD.",
    h1: "Accessoires CBD",
    intro:
      "Grinder, feuilles slim, filtres charbon actif, vaporisateur herbes sèches et mélange à rouler sans tabac : tout l'équipement pour vos fleurs et résines CBD.",
    image: "/images/categories/accessoires.jpg",
    imageAlt: "Accessoires CBD : grinder, feuilles et filtres",
    sections: [
      {
        title: "L'essentiel pour préparer vos fleurs CBD",
        paragraphs: [
          "Le grinder Champs High broie les fleurs de façon homogène. Les feuilles slim existent seules ou avec carton, et les filtres charbon actif sont vendus par boîte de 50 avec embout rigide.",
        ],
      },
      {
        title: "Vaporisateur et alternatives sans tabac",
        paragraphs: [
          "Le vaporisateur VOVA Volks chauffe les herbes sèches à 190 ou 220 °C, sans combustion. L'Envoûtante de Mijane est un mélange de plantes à rouler, sans tabac ni nicotine.",
        ],
      },
    ],
    faqs: [
      {
        q: "Les accessoires comptent-ils pour la livraison offerte ?",
        a: "Oui. La livraison Colissimo est offerte dès 70 € d'achat en France métropolitaine, accessoires compris.",
      },
    ],
  },
];

export function getCategorySeo(category: ProductCategory): CategorySeoContent | undefined {
  return CATEGORY_SEO.find((c) => c.category === category);
}
