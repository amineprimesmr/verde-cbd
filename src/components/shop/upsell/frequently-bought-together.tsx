"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cart-store";
import { formatPrice, cn } from "@/lib/utils";
import { pickComplementaryProducts } from "./recommendations";

interface FrequentlyBoughtTogetherProps {
  product: Product;
  catalog: Product[];
}

/** Produit courant + 2 complémentaires, sélection par cases à cocher. */
export function FrequentlyBoughtTogether({ product, catalog }: FrequentlyBoughtTogetherProps) {
  const addItems = useCartStore((s) => s.addItems);
  const complements = useMemo(
    () =>
      pickComplementaryProducts(catalog, {
        excludeIds: [product.id],
        contextCategories: [product.category],
        limit: 2,
        perCategory: 1,
      }),
    [catalog, product.id, product.category]
  );
  const bundle = useMemo(() => [product, ...complements], [product, complements]);
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState(false);

  if (complements.length === 0) return null;

  const selected = bundle.filter((p) => !unchecked.has(p.id) && p.stock > 0);
  const total = selected.reduce((s, p) => s + p.price_cents, 0);
  const compare = selected.reduce(
    (s, p) => s + Math.max(p.compare_at_price_cents ?? 0, p.price_cents),
    0
  );

  function toggle(id: string) {
    setUnchecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleAdd() {
    if (selected.length === 0) return;
    addItems(selected, { open: true });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  }

  return (
    <section className="border-t border-border px-4 py-8 lg:px-0">
      <h2 className="text-lg font-bold text-foreground">Souvent achetés ensemble</h2>

      <div className="mt-5 flex items-center gap-2">
        {bundle.map((p, i) => (
          <div key={p.id} className="flex items-center gap-2">
            {i > 0 && <Plus className="h-4 w-4 shrink-0 text-foreground/30" />}
            <motion.div
              animate={{ opacity: unchecked.has(p.id) ? 0.35 : 1, scale: unchecked.has(p.id) ? 0.94 : 1 }}
              className="relative h-20 w-20 overflow-hidden rounded-xl bg-cream sm:h-24 sm:w-24"
            >
              <Image src={p.image_url} alt={p.name} fill sizes="96px" className="object-contain p-2" />
            </motion.div>
          </div>
        ))}
      </div>

      <ul className="mt-5 space-y-2.5">
        {bundle.map((p, i) => {
          const isChecked = !unchecked.has(p.id);
          return (
            <li key={p.id}>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(p.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors",
                    isChecked ? "border-foreground bg-primary text-primary-foreground" : "border-foreground/30 bg-card"
                  )}
                >
                  {isChecked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span className="flex-1 text-sm leading-snug text-foreground">
                  {i === 0 ? (
                    <span className="font-semibold">Cet article : {p.name}</span>
                  ) : (
                    <Link href={`/produit/${p.slug}`} className="hover:underline">
                      {p.name}
                    </Link>
                  )}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {formatPrice(p.price_cents)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-cream p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-foreground/70">
          Total ({selected.length} article{selected.length > 1 ? "s" : ""}) :{" "}
          <span className="text-base font-bold text-foreground">{formatPrice(total)}</span>
          {compare > total && (
            <span className="ml-2 text-sm text-foreground/35 line-through">{formatPrice(compare)}</span>
          )}
        </p>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={handleAdd}
          disabled={selected.length === 0}
          className={cn(
            "relative h-12 overflow-hidden rounded-xl px-6 text-sm font-bold text-primary-foreground transition-colors disabled:opacity-40",
            added ? "bg-primary-light" : "bg-primary hover:bg-primary-light"
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={added ? "ok" : "add"}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              className="inline-flex items-center gap-2"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" /> Ajouté au panier
                </>
              ) : selected.length === bundle.length ? (
                `Ajouter les ${selected.length} au panier`
              ) : (
                "Ajouter la sélection"
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </section>
  );
}
