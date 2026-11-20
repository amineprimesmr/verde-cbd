"use client";

/**
 * Loader next/image : sert les variantes WebP pré-générées par
 * scripts/image-variants.mjs (public/_img/<largeur>/…), la plus petite qui
 * couvre la largeur demandée. Les images distantes passent telles quelles.
 */
const WIDTHS = [256, 640, 1080, 1920];
const LOCAL = /^\/images\/.+\.(jpe?g|png|webp)$/i;

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!LOCAL.test(src)) return src;
  const w = WIDTHS.find((candidate) => candidate >= width) ?? WIDTHS[WIDTHS.length - 1];
  return `/_img/${w}${src.replace(/\.(jpe?g|png|webp)$/i, ".webp")}`;
}
