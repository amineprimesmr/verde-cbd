/**
 * Notifie Bing (et les autres moteurs IndexNow) des pages du sitemap.
 * À lancer après une mise en production : `npm run indexnow`.
 * La clé est publiée dans public/befdba173edcfd8b8857af0256314f98.txt (preuve de propriété du domaine).
 */
const SITE = "https://impactflower.fr";
const KEY = "befdba173edcfd8b8857af0256314f98";

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1])
  .filter((u) => u.startsWith(SITE) && !/\.(jpe?g|png|webp)$/i.test(u));

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList,
  }),
});
console.log(`IndexNow : ${urlList.length} URL envoyées, réponse ${res.status}`);
if (!res.ok && res.status !== 202) process.exit(1);
