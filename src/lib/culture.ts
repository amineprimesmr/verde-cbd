import type { Product } from "@/types";

/**
 * Mode de culture des fleurs, repris des fiches du fournisseur (Le Chanvrier Français).
 * Le tag « indoor » désigne nos fleurs indoor hydroponiques.
 */
export const CULTURE_LABELS: Record<string, string> = {
  indoor: "Indoor Hydro",
  glasshouse: "Glass House",
  greenhouse: "Greenhouse",
};

/** Badges affichés sur les cartes et fiches, dans cet ordre. */
const CHIP_TAGS = [
  "indoor",
  "glasshouse",
  "greenhouse",
  "boostee",
  "premium",
  "best-seller",
  "high-vibes",
  "high-mode",
  "no-limit",
  "pre-roll",
];

const CHIP_LABELS: Record<string, string> = {
  ...CULTURE_LABELS,
  boostee: "Boostée",
  "best-seller": "Best-seller",
  "high-vibes": "High Vibes",
  "high-mode": "High Mode",
  "no-limit": "No Limit",
  "pre-roll": "Pre-roll",
};

export function productChips(product: Product): { tag: string; label: string }[] {
  return CHIP_TAGS.filter((t) => product.tags.includes(t)).map((tag) => ({
    tag,
    label: CHIP_LABELS[tag] ?? tag,
  }));
}
