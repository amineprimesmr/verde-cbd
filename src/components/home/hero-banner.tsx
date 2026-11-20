import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Apparition décalée, en CSS (globals.css) : le texte ne dépend pas de l'hydratation. */
const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

const HERO_ALT =
  "Fleurs de CBD posées sur une roche face à une vallée au coucher du soleil";

/**
 * Art direction : 9:16 sur mobile, 21:9 dès la tablette paysage.
 * La bannière n'utilise pas next/image (art direction) : on référence
 * directement les fichiers, en WebP (qualité 88, ≈ 230 Ko) avec le JPEG en secours.
 */
function HeroPicture({ src, mobileSrc }: { src?: string; mobileSrc?: string }) {
  if (src) {
    return (
      <picture>
        {mobileSrc && <source media="(max-width: 767px)" srcSet={mobileSrc} />}
        {/* eslint-disable-next-line @next/next/no-img-element -- aperçu des bannières */}
        <img src={src} alt={HERO_ALT} className="absolute inset-0 h-full w-full object-cover" />
      </picture>
    );
  }
  return (
    <picture>
      <source media="(min-width: 768px)" type="image/webp" srcSet="/images/hero/hero-desktop.webp" />
      <source media="(min-width: 768px)" srcSet="/images/hero/hero-desktop.jpg" />
      <source type="image/webp" srcSet="/images/hero/hero-mobile.webp" />
      {/* eslint-disable-next-line @next/next/no-img-element -- <picture> pour l'art direction */}
      <img
        src="/images/hero/hero-mobile.jpg"
        alt={HERO_ALT}
        fetchPriority="high"
        loading="eager"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </picture>
  );
}

/** `src` remplace l'image par défaut (page d'aperçu des bannières). */
export function HeroBanner({ src, mobileSrc }: { src?: string; mobileSrc?: string } = {}) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[560px] items-end overflow-hidden bg-sand h-[calc(100svh-6rem)] lg:h-[calc(100svh-6.5rem)] lg:min-h-[640px] lg:items-center"
    >
      <div className="hero-zoom-out absolute inset-0 -z-10">
        <HeroPicture src={src} mobileSrc={mobileSrc} />
      </div>

      {/* Voile pour la lisibilité du texte */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/50 via-45% to-transparent to-75% lg:bg-gradient-to-r lg:from-black/70 lg:via-black/25 lg:to-transparent"
      />

      <div className="container-x pb-12 sm:pb-16 lg:pb-0">
        <div className="max-w-xl text-white lg:max-w-2xl">
          <p style={delay(0.1)} className="hero-fade-up text-[11px] uppercase tracking-[0.22em] text-[#8fd18a]">
            Le CBD naturellement différent
          </p>
          <h1 id="hero-title" style={delay(0.2)} className="hero-fade-up mt-4 font-display text-[2.4rem] leading-[1.05] sm:text-5xl lg:text-[4rem]">
            Des fleurs CBD qui ont
            <br />
            <span className="text-[#8fd18a]">de l&apos;impact.</span>
          </h1>
          <p style={delay(0.32)} className="hero-fade-up mt-5 max-w-md text-[15px] leading-relaxed text-white/85 sm:text-base">
            Fleurs et résines CBD de 1 à 10 g, du classique aux effets puissants. Livraison Colissimo offerte dès 70 €.
          </p>
          <div style={delay(0.44)} className="hero-fade-up mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/boutique"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-medium text-foreground hover:bg-white/90"
            >
              Découvrir la boutique
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link
              href="/a-propos"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/50 px-7 text-sm font-medium text-white hover:border-white hover:bg-white/10"
            >
              Notre démarche
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
