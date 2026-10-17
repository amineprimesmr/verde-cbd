// Visuels d'ambiance Impact Flower (hero, sections) : noir, halo vert, feuille au trait.
import sharp from "sharp";
const leaf = (cx, cy, s) => `<g fill="none" stroke="#7ee36b" stroke-width="${4 / s * 1.5}" transform="translate(${cx} ${cy}) scale(${s})">${[-75, -45, -20, 0, 20, 45, 75].map((a, i) => { const L = 320 - Math.abs(i - 3) * 55; return `<path transform="rotate(${a})" d="M0 0 C ${-L * 0.14} ${-L * 0.35}, ${-L * 0.12} ${-L * 0.7}, 0 ${-L} C ${L * 0.12} ${-L * 0.7}, ${L * 0.14} ${-L * 0.35}, 0 0 Z" opacity="${1 - Math.abs(i - 3) * 0.15}"/>`; }).join("")}<path d="M0 0 L0 140"/></g>`;
const scene = (w, h, cx, cy, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="g" cx="${cx / w}" cy="${cy / h}" r="0.6"><stop offset="0" stop-color="#0b8a3e" stop-opacity="0.75"/><stop offset="0.5" stop-color="#0b8a3e" stop-opacity="0.18"/><stop offset="1" stop-color="#0a0a0a" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="#0a0a0a"/><rect width="100%" height="100%" fill="url(#g)"/>${leaf(cx, cy, s)}</svg>`;
const out = [
  ["public/images/hero/hero-desktop.jpg", 2560, 1100, 1850, 700, 1.7],
  ["public/images/hero/hero-mobile.jpg", 1080, 1920, 540, 760, 1.4],
  ["public/images/lifestyle/about.jpg", 1600, 1200, 800, 760, 1.5],
  ["public/images/lifestyle/lab.jpg", 1600, 1200, 1100, 760, 1.3],
];
for (const [f, w, h, cx, cy, s] of out) await sharp(Buffer.from(scene(w, h, cx, cy, s))).jpeg({ quality: 85 }).toFile(f);
console.log("ok");
