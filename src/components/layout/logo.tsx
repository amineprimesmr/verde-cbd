import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** "light" = logo clair sur fond sombre. "dark" = logo sombre sur fond clair. */
  variant?: "light" | "dark";
  className?: string;
  priority?: boolean;
}

/** Logo 2 choisi par Sylvain : symbole fleur + « IMPACT FLOWER » espacé. */
export function LogoMark({ variant = "dark", className, priority }: LogoProps) {
  const light = variant === "light";
  return (
    <span className={cn("inline-flex h-8 items-center gap-2 sm:h-10 sm:gap-2.5", className)}>
      <Image
        src={light ? "/brand/mark-white.png" : "/brand/mark-black.png"}
        alt=""
        width={948}
        height={948}
        preload={priority}
        className="h-full w-auto shrink-0"
      />
      <span
        className={cn(
          "whitespace-nowrap text-[11px] font-medium uppercase leading-none tracking-[0.22em] sm:text-sm sm:tracking-[0.3em]",
          light ? "text-white" : "text-foreground",
        )}
      >
        Impact Flower
      </span>
    </span>
  );
}

export function Logo({ variant = "dark", className, priority }: LogoProps) {
  return (
    <Link
      href="/"
      className="relative block shrink-0 transition-opacity hover:opacity-80"
      aria-label="Impact Flower — Accueil"
    >
      <LogoMark variant={variant} className={className} priority={priority} />
    </Link>
  );
}
