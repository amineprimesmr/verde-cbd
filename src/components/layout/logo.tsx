import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** "light" = logo clair sur fond sombre. "dark" = logo sombre sur fond clair. */
  variant?: "light" | "dark";
  className?: string;
  priority?: boolean;
}

export function Logo({ variant = "dark", className, priority }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn("relative block shrink-0 transition-opacity hover:opacity-80", className)}
      aria-label="Impact Flower — Accueil"
    >
      <Image src={variant === "light" ? "/brand/logo-white.png" : "/brand/logo-black.png"} alt="Impact Flower" width={642} height={277} preload={priority} className="h-9 w-auto sm:h-10" />
    </Link>
  );
}
