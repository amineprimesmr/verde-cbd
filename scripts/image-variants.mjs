/**
 * Génère des variantes WebP des images de public/images dans public/_img/<largeur>/…
 * L'optimisation d'images Vercel n'est pas disponible sur ce plan (402) :
 * src/lib/image-loader.ts sert ces fichiers à next/image selon la taille affichée.
 * Lancé avant `next dev` et `next build` ; les fichiers déjà à jour sont ignorés.
 */
import { readdir, stat, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// À garder identique à WIDTHS dans src/lib/image-loader.ts.
const WIDTHS = [256, 640, 1080, 1920];
const ROOT = path.resolve("public");
const SRC = path.join(ROOT, "images");
const OUT = path.join(ROOT, "_img");
const EXT = /\.(jpe?g|png|webp)$/i;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    // La bannière d'accueil a ses propres fichiers WebP (balise <picture>).
    if (entry.isDirectory()) {
      if (full !== path.join(SRC, "hero")) yield* walk(full);
    }
    else if (EXT.test(entry.name)) yield full;
  }
}

async function isFresh(target, sourceMtime) {
  try {
    return (await stat(target)).mtimeMs >= sourceMtime;
  } catch {
    return false;
  }
}

let written = 0;
let files = 0;
const jobs = [];
for await (const file of walk(SRC)) {
  files++;
  const rel = path.relative(ROOT, file).replace(EXT, ".webp");
  const { mtimeMs } = await stat(file);
  for (const width of WIDTHS) {
    const target = path.join(OUT, String(width), rel);
    jobs.push(async () => {
      if (await isFresh(target, mtimeMs)) return;
      await mkdir(path.dirname(target), { recursive: true });
      await sharp(file)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 88, effort: 5, smartSubsample: true })
        .toFile(target);
      written++;
    });
  }
}

const CONCURRENCY = 4;
let next = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (next < jobs.length) await jobs[next++]();
  })
);
console.log(`image-variants : ${files} images, ${written} variantes WebP écrites`);
