"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { cn, formatPrice } from "@/lib/utils";
import type { Product } from "@/types";
import { CATEGORY_LABELS } from "@/types";

/** Nom de famille d'un produit au poids : « Caviar Haze · 10 g » → « Caviar Haze ». */
export function familyName(product: Product): string {
  return product.name.replace(/\s·\s[\d,.]+\s?g$/, "");
}

/** Clé de regroupement des formats d'un même produit (slug sans « -10g »). */
export function familyKey(product: Product): string {
  return product.slug.replace(/-\d+g$/, "");
}

interface ShopFamilyCardProps {
  variants: Product[];
  priority?: boolean;
  sizes?: string;
}

/** Carte boutique : choix du grammage directement sur la carte, ajout en un clic. */
export function ShopFamilyCard({
  variants,
  priority = false,
  sizes = "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw",
}: ShopFamilyCardProps) {
  const sorted = [...variants].sort((a, b) => (a.weight_grams ?? 0) - (b.weight_grams ?? 0));
  const [selectedId, setSelectedId] = useState(sorted[0].id);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);

  const selected = sorted.find((v) => v.id === selectedId) ?? sorted[0];
  const base = sorted[0];
  const outOfStock = selected.stock <= 0;
  const href = `/produit/${selected.slug}`;
  const weighted = sorted.length > 1 || !!base.weight_grams;
  const chips = base.tags.filter((t) =>
    ["indoor", "boostee", "premium", "best-seller", "high-vibes", "high-mode", "no-limit", "pre-roll"].includes(t)
  );

  function handleAdd() {
    if (outOfStock) return;
    addItem(selected);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-white">
        <Image
          src={base.images[0] ?? base.image_url}
          alt={familyName(base)}
          fill
          preload={priority}
          sizes={sizes}
          className="object-cover transition-transform duration-700 hover:scale-[1.03]"
        />
        {base.cbd_percent > 0 && (
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-sm">
            CBD {base.cbd_percent} %
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            {CATEGORY_LABELS[base.category]}
          </p>
          <h3 className="mt-1 font-display text-[15px] leading-tight text-foreground sm:text-lg">
            <Link href={href}>{familyName(base)}</Link>
          </h3>
          {chips.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {chips.map((c) => (
                <span key={c} className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-primary">
                  {c.replace("-", " ")}
                </span>
              ))}
            </div>
          )}
        </div>

        {weighted && sorted.length > 1 && (
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Grammage">
            {sorted.map((v) => {
              const active = v.id === selected.id;
              const perGram = v.weight_grams ? Math.round(v.price_cents / v.weight_grams) : null;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedId(v.id)}
                  disabled={v.stock <= 0}
                  className={cn(
                    "rounded-xl border px-1 py-1.5 text-center transition-colors disabled:opacity-40",
                    active ? "border-primary bg-accent-soft" : "border-border hover:border-foreground/40"
                  )}
                >
                  <span className={cn("block text-sm font-bold", active ? "text-primary" : "text-foreground")}>
                    {v.weight_grams} g
                  </span>
                  {perGram && (
                    <span className="block text-[10px] tabular-nums text-muted-foreground">
                      {formatPrice(perGram)}/g
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleAdd}
          disabled={outOfStock}
          className={cn(
            "mt-auto flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            added ? "bg-primary text-primary-foreground" : "bg-primary text-primary-foreground hover:bg-primary-light"
          )}
        >
          {added ? (
            <>
              <Check className="h-4 w-4" aria-hidden /> Ajouté
            </>
          ) : outOfStock ? (
            "Épuisé"
          ) : (
            <>Ajouter · {formatPrice(selected.price_cents)}</>
          )}
        </button>
      </div>
    </article>
  );
}
