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

interface CompleteYourOrderProps {
  catalog: Product[];
  limit?: number;
  layout?: "scroll" | "grid";
  title?: string;
  onNavigate?: () => void;
  className?: string;
}

/** « Complétez votre commande » — produits complémentaires en 1 clic. */
export function CompleteYourOrder({
  catalog,
  limit = 4,
  layout = "scroll",
  title = "Complétez votre commande",
  onNavigate,
  className,
}: CompleteYourOrderProps) {
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const suggestions = useMemo(
    () =>
      pickComplementaryProducts(catalog, {
        excludeIds: items.map((i) => i.product.id),
        contextCategories: items.map((i) => i.product.category),
        limit,
      }),
    [catalog, items, limit]
  );

  if (suggestions.length === 0) return null;

  function handleAdd(product: Product) {
    addItem(product, 1, { open: true });
    setJustAdded(product.id);
    window.setTimeout(() => setJustAdded(null), 1400);
  }

  return (
    <section className={className} aria-label={title}>
      <h3 className="text-[13px] font-bold uppercase tracking-[0.1em] text-foreground">
        {title}
      </h3>
      <div
        className={cn(
          "mt-3",
          layout === "scroll"
            ? "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none]"
            : "grid gap-3 sm:grid-cols-2"
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {suggestions.map((product) => {
            const added = justAdded === product.id;
            return (
              <motion.div
                key={product.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  "flex items-center gap-3 rounded-xl border border-border bg-card p-2.5",
                  layout === "scroll" && "w-[260px] shrink-0 snap-start"
                )}
              >
                <Link
                  href={`/produit/${product.slug}`}
                  onClick={onNavigate}
                  className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-cream"
                >
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    sizes="56px"
                    className="object-contain p-1"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/produit/${product.slug}`}
                    onClick={onNavigate}
                    className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground hover:underline"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-0.5 text-[13px] text-foreground/60">
                    {formatPrice(product.price_cents)}
                    {product.compare_at_price_cents &&
                      product.compare_at_price_cents > product.price_cents && (
                        <span className="ml-1.5 text-[12px] text-foreground/35 line-through">
                          {formatPrice(product.compare_at_price_cents)}
                        </span>
                      )}
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleAdd(product)}
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors",
                    added ? "bg-primary-light text-primary-foreground" : "bg-primary text-primary-foreground hover:bg-primary-light"
                  )}
                  aria-label={`Ajouter ${product.name} au panier`}
                >
                  {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </motion.button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
