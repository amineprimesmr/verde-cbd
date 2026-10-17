"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
  size?: "sm" | "md";
  className?: string;
}

export function QuantityStepper({
  quantity,
  max,
  onChange,
  size = "md",
  className,
}: QuantityStepperProps) {
  const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  return (
    <div
      className={cn(
        "inline-flex items-stretch overflow-hidden rounded-full border border-border bg-card",
        className
      )}
    >
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        className={cn(box, "flex items-center justify-center text-foreground transition-colors hover:bg-cream active:scale-90")}
        aria-label={quantity === 1 ? "Retirer l'article" : "Diminuer la quantité"}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        className="relative flex min-w-[2rem] items-center justify-center overflow-hidden text-sm font-semibold tabular-nums"
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={quantity}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {quantity}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= max}
        className={cn(box, "flex items-center justify-center text-foreground transition-colors hover:bg-cream active:scale-90 disabled:cursor-not-allowed disabled:opacity-30")}
        aria-label="Augmenter la quantité"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
