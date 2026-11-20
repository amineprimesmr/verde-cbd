# Audit SEO — Impact Flower (impactflower.fr)

Audit du 20 novembre 2026, branche `claude/seo-complet-d9538c`. Rien n'est déployé : les corrections ci-dessous sont dans le code et vérifiées en local (`next build` + `next start`, port 3006).

Objectif : la première page Google sur les requêtes CBD francophones (fleurs CBD, résine CBD, CBD pas cher, livraison rapide, variétés).

---

## 1. Constat en production (avant corrections)

| Problème | Gravité | Détail |
|---|---|---|
| Faux 404 (« soft 404 ») | Haute | `/produit/inexistant` répondait **200** (le `loading.tsx` de la fiche produit lançait le streaming avant `notFound()`). |
| Doublon www | Haute | `www.impactflower.fr` servait le site en 200, sans redirection : deux hôtes indexables. |
| Aucun canonical | Haute | Ni sur les pages, ni entre les variantes 1 g / 3 g / 5 g / 10 g : 87 fiches produit pour 30 produits réels, au contenu identique. |
| Sitemap faux | Haute | 4 URL `/boutique?categorie=…` alors que le paramètre lu est `category` : 4 copies de `/boutique`. Les 87 variantes y figuraient toutes. `lastmod` = date de la requête. |
| Pas de pages catégories | Haute | Les catégories étaient des filtres `?category=` avec le titre « Boutique » : aucune page ne pouvait se positionner sur « fleurs CBD » ou « résine CBD ». |
| Aucune donnée structurée produit | Haute | Pas de Product/Offer, pas de fil d'Ariane, pas d'Organization ni de WebSite. Seule la FAQ avait un FAQPage. |
| Titres et descriptions pauvres | Moyenne | Fiche produit : `White Widow · 3 g`, description `Végétal, terreux, boisé · 3 g`. Mêmes métadonnées Open Graph sur tout le site. |
| H1 sans mot-clé | Moyenne | Accueil : « Des fleurs qui ont de l'impact. » |
| Pages privées indexables | Basse | Panier, connexion, checkout sans `noindex`. |
| Recherche interne indexable | Basse | `/boutique?q=…` sans `noindex` ni canonical. |
| Textes alternatifs | Basse | Photo principale des cartes produit en `alt=""`. |

### Vérification d'âge (exigence Mollie) — conforme pour Google

- Le contenu complet de chaque page est dans le HTML rendu côté serveur : la modale (`age-gate.tsx`) s'ajoute par-dessus et rend le reste `inert` seulement côté navigateur. Vérifié : description produit, H1 et JSON-LD présents dans la réponse HTTP brute.
- Google classe les interstitiels imposés par la loi (vérification d'âge, cookies) parmi ceux qui ne sont pas pénalisés. Il n'y a ni redirection ni cloaking (même HTML pour les robots et les humains).
- Ajouté : `data-nosnippet` sur la modale, pour que « Vérification de votre âge… » n'apparaisse jamais dans les extraits Google.
- Pour un humain sans cookie `impact_age_ok`, la modale bloque toujours l'accès (vérifié dans le navigateur).

---

## 2. Ce qui a été corrigé dans le code

### Technique
- **Vrais 404** : suppression de `src/app/produit/[slug]/loading.tsx` ; `/produit/inexistant` et `/nimporte-quoi` renvoient **404**.
- **Fiches produit prégénérées** au build (`generateStaticParams` sur le catalogue statique) : HTML servi depuis le CDN, TTFB minimal. Si `NEXT_PUBLIC_COMMERCE_ENABLED=true` (catalogue Supabase), les fiches restent rendues à la demande.
- **Redirections 308** (`next.config.ts`) : `www.impactflower.fr/*` → `impactflower.fr/*` ; `/boutique?category=fleurs` et `?categorie=fleurs` (anciennes URL du sitemap) → `/fleurs-cbd`, idem pour chaque catégorie.
- **Canonical + hreflang `fr-FR` / `x-default` + Open Graph + Twitter complets** sur chaque page publique, via `pageMetadata()` dans `src/lib/seo.ts`. `metadataBase` se rabat sur `https://impactflower.fr` (et non plus `localhost:3000`) si la variable manque.
- **`noindex`** : panier, connexion, checkout, compte, commande, administration, recherche interne (`?q=`). Le tri (`?sort=`) garde le canonical de la page.
- **robots.txt** : bloque `/admin`, `/compte`, `/api/`, `/auth/`, `/checkout`, `/commande/`. Le panier et la recherche ne sont volontairement pas bloqués, pour que Google lise leur `noindex`.
- **sitemap.xml** : 46 URL canoniques seulement (pages, 4 catégories, 2 pages guides, 30 fiches), avec les images produit (sitemap image). Plus de `lastmod` fictif.

### Canonicals entre variantes de poids
Les formats 1 / 3 / 5 / 10 g d'un même produit ont le même texte et la même photo. Chaque variante pointe (`rel=canonical`) vers **le plus petit format**, celui que les cartes boutique ouvrent par défaut : les liens internes et le canonical concordent. Le sitemap ne liste que ces 30 fiches. Les 57 autres URL restent accessibles et achetables.

Sur la fiche canonique, le JSON-LD `ProductGroup` décrit tous les formats (`hasVariant`, `variesBy: size`), chacun avec son prix et son URL : Google connaît donc toute la gamme de prix.

> Si un jour chaque format a son propre contenu (photo du sachet, texte), on pourra passer chaque variante en auto-canonique : Google accepte les deux schémas pour les variantes sur pages séparées.

### Données structurées (JSON-LD, rendues côté serveur)
| Page | Types |
|---|---|
| Toutes | `OnlineStore` (Organization : raison sociale, adresse du siège, politique de retour), `WebSite` + `SearchAction` vers `/boutique?q=` |
| Accueil | `FAQPage` |
| Boutique | `BreadcrumbList` |
| Catégories, CBD pas cher | `BreadcrumbList`, `ItemList`, `FAQPage` |
| Guide des variétés | `BreadcrumbList`, `ItemList` |
| Fiche produit | `BreadcrumbList`, `ProductGroup` (ou `Product` pour un article unique) avec `Offer` (prix, `EUR`, disponibilité, livraison FR/BE/CH avec délais, retour sous 14 jours), `FAQPage` |
| FAQ | `FAQPage` (existait déjà) |

Validation locale : 103 URL testées (46 du sitemap + toutes les variantes), 487 blocs JSON-LD, **0 erreur** (JSON valide, champs requis présents, prix au format `14.70`, aucun mot de la regex `HEALTH_CLAIM`). Les questions de FAQ produit touchant à la santé (effets indésirables, contre-indications) restent affichées sur la fiche mais sont exclues du JSON-LD.

Pas d'`aggregateRating` : il n'y a pas encore d'avis réels, et inventer des notes est interdit par Google.

Note : Google n'affiche plus le champ de recherche de sitelinks depuis fin 2024 ; le balisage `SearchAction` reste valide et inoffensif.

### Contenu et maillage
- **4 pages catégories** avec H1, chapô, catalogue filtré, guide d'achat (H2/H3), FAQ, liste de toutes les références avec prix au gramme, liens vers les autres catégories :
  - `/fleurs-cbd` — « Fleurs CBD : Amnesia, White Widow, Strawberry dès 2,90 €/g »
  - `/resine-cbd` — « Résine CBD : Libanais, Marocaine, Moonrock dès 4,00 €/g »
  - `/cbd-puissant` — gammes High Vibes, High Mode, No Limit, Caviar Haze
  - `/accessoires-cbd`
- **`/cbd-pas-cher`** : classement de toutes les fleurs et résines par prix au gramme (tableau), FAQ.
- **`/varietes-cbd`** : guide des variétés (profil, culture, taux de CBD, prix au gramme), lien vers chaque fiche.
- Les prix cités dans les titres et textes sont **calculés depuis le catalogue** : ils suivent les changements de prix.
- **Accueil** : H1 « Des fleurs CBD qui ont de l'impact. », sous-titre avec « fleurs et résines CBD », bloc de texte final « Votre boutique CBD en ligne » avec liens vers chaque catégorie, CBD pas cher, guide, livraison.
- **Fiches produit** : titre « Fleur CBD White Widow : sachets de 1 à 10 g », description avec taux de CBD, THC ≤ 0,3 %, profil, prix au gramme et livraison.
- **Livraison** : H1 « Livraison rapide et discrète », titre « Livraison CBD rapide : expédition le jour même ».
- **Liens internes** : en-tête, pied de page, cartes catégories de l'accueil, fil d'Ariane et « Tout voir » des fiches, pastilles de filtre → pages catégories directement (plus de saut par redirection). Pied de page : liens « CBD pas cher » et « Guide des variétés ».
- **Alt** : photo principale des cartes produit = nom du produit ; images du guide = « Nom — Fleur CBD ».
- Aucun texte ajouté ne contient de mot de la regex `HEALTH_CLAIM` (vérifié), ni de conseil de combustion pour les résines (infusion ou vaporisation, comme sur les fiches).

---

## 3. Corrections complémentaires (faites le 20 nov. 2026, après fusion)

1. **H1 des fiches produit** : le nom de la variété (« White Widow »), sans le format, avec le type en surtitre (« Fleur CBD »). Le format reste visible dans le sélecteur. Fil d'Ariane aligné.
2. **Sélecteur de format pour toutes les familles au poids** : résines et gammes ont maintenant leurs boutons 1 / 3 / 5 / 10 g comme les fleurs ; les autres formats du même produit ne sont plus proposés en « produits similaires ».
3. **Bannière (LCP)** : versions WebP qualité 88 de 208 Ko (ordinateur, 1920 px) et 260 Ko (mobile), au lieu de 424 Ko et 339 Ko en JPEG, sans perte visible à 100 % (gardé en secours dans `<picture>`).
4. **Texte de la bannière** : animations framer-motion remplacées par des animations CSS (`hero-fade-up`, `hero-zoom-out` dans `globals.css`). Le H1 s'affiche sans attendre le JavaScript.
5. **Photos produit** : l'optimisation d'images Vercel renvoie 402 sur ce plan. `scripts/image-variants.mjs` (lancé avant `dev` et `build`) génère des WebP de 256, 640, 1080 et 1920 px dans `public/_img/` (ignoré par git), et `src/lib/image-loader.ts` les sert à `next/image` selon la taille affichée. Qualité 88 (aucune différence visible à 100 % avec l'original) : une vignette passe de 140 Ko à 10 Ko (256 px) ou 53 Ko (640 px). Toute nouvelle image dans `public/images/` est prise en charge automatiquement au build.

---

## 4. Hors code — à faire par Amine ou Sylvain

### Google Search Console — fait le 20 nov. 2026
- Propriété **Domaine** `sc-domain:impactflower.fr` créée sur le compte Google d'Amine, validée par un enregistrement TXT `google-site-verification=…` ajouté au DNS Vercel (ne pas le supprimer, sinon la propriété perd sa validation).
- Sitemap `https://impactflower.fr/sitemap.xml` soumis : « Opération effectuée », 47 pages découvertes.
- Avant ces démarches, **aucune page n'était connue de Google**, pas même l'accueil.
- Indexation prioritaire demandée pour `/`, `/fleurs-cbd`, `/resine-cbd`, `/cbd-pas-cher`, `/cbd-puissant`, `/varietes-cbd` et `/produit/fleur-amnesia-haze-indoor-1g`. La demande suivante a d'abord été refusée (limite quotidienne de Google), puis White Widow, Caviar Haze, Strawberry et Moonrock ont été demandées le même jour en fin d'après-midi. Les autres pages viendront par le sitemap.
- À suivre dans 1 à 2 semaines : rapports « Pages » (les variantes doivent apparaître en « Autre page avec balise canonique correcte »), « Fiches produit » et « Extraits de produits ».

### Bing Webmaster Tools — fait le 20 nov. 2026
- Compte créé avec le compte Google d'Amine, site `https://impactflower.fr/` importé depuis Search Console (vérifié par l'import, accès Search Console en lecture seule). Les 4 autres sites de la Search Console n'ont pas été importés.
- Sitemap `https://impactflower.fr/sitemap.xml` soumis à la main (l'import ne l'avait pas repris) : statut « Processing » le 20 nov. Revenir sous quelques jours vérifier « Success » et le nombre d'URL découvertes.
- Les 47 URL du sitemap ont aussi été soumises directement (outil « URL Submission », quota 100 par jour) le 20 nov.
- Cookies facultatifs de Bing refusés. Bing alimente aussi plusieurs moteurs de réponses IA ; IndexNow est en place : clé publiée dans `public/befdba173edcfd8b8857af0256314f98.txt`, et `npm run indexnow` envoie toutes les URL du sitemap après chaque mise en production.

### Vercel
- La redirection `www` → domaine nu (308) est en place dans le code et vérifiée en production ; une redirection au niveau du domaine Vercel serait redondante.

### Google Business Profile
- Une boutique **uniquement en ligne n'est pas éligible** selon les règles de Google (il faut accueillir des clients ou se déplacer chez eux). Ne pas créer de fiche avec l'adresse du siège : risque de suspension. À reconsidérer seulement en cas de point de retrait ou de boutique physique.

### Google Merchant Center / Google Ads
- Le CBD fait partie des catégories restreintes chez Google. Vérifier la politique Shopping en vigueur (fusionnée en septembre 2026) avant de soumettre un flux produit ; ne pas lancer de campagne sans validation.

### Avis clients
- Mettre en place un service d'avis vérifiés (Avis Vérifiés, Trustpilot, Judge.me…) avec envoi automatique après livraison.
- Une fois des avis réels affichés sur les fiches, ajouter `aggregateRating` et `review` au JSON-LD produit (`variantJsonLd` dans `src/lib/seo.ts`).

### Netlinking (liens entrants)
- Annuaires et comparateurs CBD français sérieux, listes de boutiques CBD.
- Partenariats avec des blogs ou médias chanvre / CBD (tests produits, interviews de Sylvain sur la sélection des variétés).
- Presse locale (Rennes, Ille-et-Vilaine) : une entreprise bretonne qui se lance.
- Profils de marque : pas encore de compte Instagram ; le lien générique du pied de page a été retiré le 20 nov. À la création des comptes (Instagram, TikTok, Pinterest), ajouter le lien dans le pied de page et `sameAs` dans `organizationJsonLd`.
- Éviter les achats de liens en masse et les réseaux de blogs (PBN) : pénalité possible.

### Contenu éditorial (blog ou guides), sans allégation santé
- « Le CBD est-il légal en France ? » (réglementation, seuil de 0,3 % de THC).
- « Fleur CBD indoor, greenhouse, outdoor : quelles différences ? »
- « Résine ou fleur CBD : comment choisir ? »
- « Comment conserver ses fleurs CBD ? »
- Une page par grande variété (Amnesia, White Widow…) si le volume de recherche le justifie.

---

## 5. Mots-clés prioritaires et page cible

Volumes de recherche à confirmer dans Search Console (requêtes réelles) ou Google Keyword Planner. Priorité : A = cœur de cible, B = longue traîne à forte intention d'achat, C = soutien.

| # | Mot-clé | Page cible | Priorité |
|---|---|---|---|
| 1 | fleur cbd / fleurs cbd | `/fleurs-cbd` | A |
| 2 | acheter fleur cbd | `/fleurs-cbd` | A |
| 3 | résine cbd | `/resine-cbd` | A |
| 4 | boutique cbd en ligne | `/` | A |
| 5 | cbd pas cher | `/cbd-pas-cher` | A |
| 6 | fleur cbd pas cher | `/cbd-pas-cher` | A |
| 7 | résine cbd pas cher | `/cbd-pas-cher` | B |
| 8 | hash cbd | `/resine-cbd` | B |
| 9 | cbd livraison rapide | `/livraison` | B |
| 10 | livraison cbd discrète | `/livraison` | B |
| 11 | amnesia cbd | `/produit/fleur-amnesia-haze-indoor-1g` | A |
| 12 | amnesia haze cbd | `/produit/fleur-amnesia-haze-indoor-1g` | B |
| 13 | white widow cbd | `/produit/fleur-white-widow-1g` | A |
| 14 | strawberry cbd | `/produit/fleur-strawberry-1g` | B |
| 15 | lemon skunk cbd | `/produit/fleur-lemon-skunk-1g` | B |
| 16 | charlotte's angel cbd | `/produit/fleur-charlottes-angels-1g` | B |
| 17 | super skunk cbd | `/produit/fleur-super-skunk-boostee-1g` | B |
| 18 | fleur cbd boostée | `/fleurs-cbd` | B |
| 19 | caviar haze cbd | `/produit/fleur-caviar-haze-1g` | B |
| 20 | moonrock cbd | `/produit/resine-moonrock-green-1g` | B |
| 21 | libanais cbd | `/produit/resine-libanais-rouge-1g` | B |
| 22 | résine marocaine cbd | `/produit/resine-marocaine-ounas-edin-1g` | B |
| 23 | cbd puissant / fleur cbd puissante | `/cbd-puissant` | A |
| 24 | pre roll cbd | `/cbd-puissant` | C |
| 25 | variétés cbd | `/varietes-cbd` | C |
| 26 | fleur cbd indoor | `/fleurs-cbd` | C |
| 27 | accessoires cbd / grinder cbd | `/accessoires-cbd` | C |
| 28 | vaporisateur herbes sèches | `/produit/vaporisateur-vova-volks` | C |
| 29 | cbd légal france | `/faq` | C |

---

## 6. Fichiers modifiés

- Nouveaux : `src/lib/seo.ts` (URL du site, métadonnées, familles de variantes, JSON-LD), `src/components/seo/json-ld.tsx`, `src/components/shop/category-landing.tsx`, `src/lib/data/category-seo.ts` (textes des catégories), `src/lib/data/home-faq.ts`, pages `fleurs-cbd`, `resine-cbd`, `cbd-puissant`, `accessoires-cbd`, `cbd-pas-cher`, `varietes-cbd`, `contact/layout.tsx`.
- Modifiés : `layout.tsx`, `page.tsx` (accueil), `boutique/page.tsx`, `produit/[slug]/page.tsx`, `sitemap.ts`, `robots.ts`, `next.config.ts`, pages info et légales (métadonnées), pages privées (`noindex`), `shop-query.ts` (liens vers les pages catégories, tri partagé), `shop-catalog.tsx` (H1 et chapô personnalisables), `header.tsx`, `footer.tsx`, `home-content.tsx`, `hero-banner.tsx` (H1), `product-detail.tsx` (2 liens), `product-card.tsx` (alt), `age-gate.tsx` (`data-nosnippet`), `livraison/page.tsx` (H1).
- Supprimé : `src/app/produit/[slug]/loading.tsx`.
