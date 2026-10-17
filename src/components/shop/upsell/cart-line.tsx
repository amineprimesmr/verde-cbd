"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cart-store";
import { formatPrice, cn } from "@/lib/utils";
import {
  getLineCompareCents,
  getLinePriceCents,
  MAX_QUANTITY_PER_LINE,
} from "@/lib/pricing";
import { QuantityStepper } from "./quantity-stepper";

function subtitle(product: Product) {
  if (product.weight_grams) return `${product.weight_grams}g`;
  return product.short_description.split(",")[0]?.trim() ?? "";
}

interface CartLineProps {
  product: Product;
  quantity: number;
  highlight?: boolean;
  onNavigate?: () => void;
  size?: "sm" | "lg";
}

/** Ligne de panier partagée entre le drawer et la page panier. */
export function CartLine({ product, quantity, highlight, onNavigate, size = "sm" }: CartLineProps) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const lineTotal = getLinePriceCents(product, quantity);
  const lineCompare = getLineCompareCents(product, quantity);
  const packSaving = product.price_cents * quantity - lineTotal;
  const img = size === "lg" ? "h-28 w-28" : "h-[84px] w-[84px]";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{
        opacity: 1,
        y: 0,
        backgroundColor: highlight ? ["#e9fbe4", "#ffffff"] : "#ffffff",
      }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], backgroundColor: { duration: 1.6 } }}
      className="flex gap-3 rounded-xl border border-border p-3"
    >
      <Link
        href={`/produit/${product.slug}`}
        onClick={onNavigate}
        className={cn("relative shrink-0 overflow-hidden rounded-lg bg-cream", img)}
      >
        <Image src={product.image_url} alt={product.name} fill sizes="112px" className="object-contain p-1.5" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/produit/${product.slug}`}
              onClick={onNavigate}
              className="text-[15px] font-bold leading-snug text-foreground hover:underline"
            >
              {product.name}
            </Link>
            <p className="mt-0.5 text-[13px] text-foreground/55">{subtitle(product)}</p>
          </div>
          <button
            type="button"
            onClick={() => removeItem(product.id)}
            className="shrink-0 rounded-full p-1 text-foreground/35 transition-colors hover:bg-black/5 hover:text-foreground"
            aria-label={`Supprimer ${product.name}`}
          >
            <Trash2 className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        {packSaving > 0 && (
          <p className="mt-1 text-[11px] font-semibold text-accent">
            Prix pack appliqué : −{formatPrice(packSaving)}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between pt-3">
          <QuantityStepper
            quantity={quantity}
            max={Math.min(product.stock, MAX_QUANTITY_PER_LINE)}
            onChange={(q) => updateQuantity(product.id, q)}
            size="sm"
          />
          <div className="text-right leading-tight">
            <motion.span
              key={lineTotal}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              className="block text-[15px] font-bold text-primary"
            >
              {formatPrice(lineTotal)}
            </motion.span>
            {lineCompare > lineTotal && (
              <span className="text-[12px] text-foreground/35 line-through">
                {formatPrice(lineCompare)}
              </span>
            )}
          </div>
        </div>
        {quantity >= product.stock && product.stock > 0 && (
          <p className="mt-1.5 text-[11px] text-foreground/50">Stock maximum atteint</p>
        )}
      </div>
    </motion.div>
  );
}
