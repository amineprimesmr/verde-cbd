"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cart-store";
import { formatPrice, cn } from "@/lib/utils";
import { pickOrderBump } from "./recommendations";

/** Case « Ajouter X pour Y € » affichée au checkout. */
export function OrderBump({ catalog, className }: { catalog: Product[]; className?: string }) {
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const [bumpId, setBumpId] = useState<string | null>(null);

  const bump = useMemo(() => {
    if (bumpId) return catalog.find((p) => p.id === bumpId) ?? null;
    return pickOrderBump(
      catalog,
      items.map((i) => i.product.id)
    );
  }, [catalog, items, bumpId]);

  if (!bump) return null;
  const checked = items.some((i) => i.product.id === bump.id);

  function toggle() {
    if (!bump) return;
    if (checked) {
      removeItem(bump.id);
    } else {
      setBumpId(bump.id);
      addItem(bump, 1, { open: false });
    }
  }

  return (
    <motion.label
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-[10px] border-2 border-dashed p-3.5 transition-colors",
        checked ? "border-primary bg-accent-soft" : "border-primary bg-accent-soft hover:bg-cream",
        className
      )}
    >
      <input type="checkbox" checked={checked} onChange={toggle} className="sr-only" />
      <span
        aria-hidden
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors",
          checked ? "border-primary bg-primary-light text-primary-foreground" : "border-foreground/40 bg-card"
        )}
      >
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-card">
        <Image src={bump.image_url} alt="" fill sizes="48px" className="object-contain p-1" />
      </div>
      <span className="min-w-0 flex-1 text-[13px] leading-snug text-foreground">
        <span className="font-bold">
          {checked ? "Ajouté : " : "Oui, ajouter "}
          {bump.name}
        </span>{" "}
        pour <span className="font-bold">{formatPrice(bump.price_cents)}</span>
        <span className="block text-[12px] text-foreground/55">
          {bump.short_description}
        </span>
      </span>
    </motion.label>
  );
}
