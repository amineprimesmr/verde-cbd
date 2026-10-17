import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** "light" = logo clair sur fond sombre. "dark" = logo sombre sur fond clair. */
  variant?: "light" | "dark";
  className?: string;
  priority?: boolean;
}

export function Logo({ variant = "dark", className }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn("relative block shrink-0 transition-opacity hover:opacity-80", className)}
      aria-label="Impact Flower — Accueil"
    >
      <span className={cn("font-display text-2xl font-black uppercase tracking-tight", variant === "light" ? "text-white" : "text-foreground")}>Impact<span className="text-primary">Flower</span></span>
    </Link>
  );
}
