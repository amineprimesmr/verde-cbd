// Visuels produits provisoires Impact Flower (noir / blanc / vert), en attendant les vraies photos.
import fs from "node:fs";
import sharp from "sharp";

const items = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "&#39;");

function wrap(text, max) {
  const words = text.toUpperCase().split(" ");
  const lines = [""];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if ((cur + " " + w).trim().length > max && cur) lines.push(w);
    else lines[lines.length - 1] = (cur + " " + w).trim();
  }
  return lines.slice(0, 3);
}

const leaf = `<g fill="none" stroke="#7ee36b" stroke-width="6" opacity="0.9">
  ${[-60, -30, 0, 30, 60].map((a) => `<path transform="rotate(${a} 500 560)" d="M500 560 C 470 470, 470 380, 500 300 C 530 380, 530 470, 500 560 Z"/>`).join("")}
  <path d="M500 560 L500 640"/></g>`;

for (const it of items) {
  const name = it.name.replace(/ — .*/, "");
  const range = it.name.includes(" — ") ? it.name.split(" — ")[1] : it.sub;
  const lines = wrap(name, name.length > 22 ? 14 : 12);
  const size = lines.length > 2 ? 78 : 96;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000">
  <defs><radialGradient id="g" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#0b8a3e" stop-opacity="0.55"/><stop offset="1" stop-color="#0a0a0a" stop-opacity="0"/></radialGradient></defs>
  <rect width="1000" height="1000" fill="#0a0a0a"/>
  <rect width="1000" height="1000" fill="url(#g)"/>
  <g transform="translate(0 -170) scale(1)">${leaf}</g>
  <text x="70" y="110" font-family="Helvetica Neue, Arial" font-weight="800" font-size="34" fill="#ffffff" letter-spacing="2">IMPACT<tspan fill="#7ee36b">FLOWER</tspan></text>
  <text x="930" y="110" text-anchor="end" font-family="Helvetica Neue, Arial" font-weight="600" font-size="28" fill="#7ee36b" letter-spacing="4">${esc(it.kind.toUpperCase())}</text>
  ${lines.map((l, i) => `<text x="70" y="${640 + i * (size + 6)}" font-family="Helvetica Neue, Arial" font-weight="900" font-size="${size}" fill="#ffffff" letter-spacing="-2">${esc(l)}</text>`).join("")}
  ${range ? `<rect x="70" y="${640 + lines.length * (size + 6) - 30}" rx="28" width="${Math.max(220, range.length * 21 + 60)}" height="56" fill="#7ee36b"/><text x="100" y="${640 + lines.length * (size + 6) + 8}" font-family="Helvetica Neue, Arial" font-weight="800" font-size="30" fill="#0a0a0a">${esc(range.toUpperCase())}</text>` : ""}
  <rect x="70" y="930" width="860" height="3" fill="#ffffff" opacity="0.15"/>
</svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 86 }).toFile(`public/images/products/if-${it.file}.jpg`);
}
// Visuel de catégorie Effets puissants
console.log(items.length, "visuels générés");
