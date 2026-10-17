import fs from "node:fs"; import sharp from "sharp";
const v = JSON.parse(fs.readFileSync("scripts/visuals.json","utf8"));
const pairs = process.argv.slice(2);
for (let i = 0; i < pairs.length; i += 2) {
  const idx = +pairs[i], url = pairs[i+1];
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  const out = idx >= 0 ? `public/images/products/if-${v[idx].file}.jpg` : pairs[i].slice(0) ;
  await sharp(buf).resize(1000, 1000, { fit: "cover" }).jpeg({ quality: 85 }).toFile(`public/images/products/if-${v[idx].file}.jpg`);
  console.log("ok", v[idx].file);
}
