# Daivelle — The Everyday Edit

Brand website for **Daivelle**, live at **https://daivelle.com**.

An informational, enquiry-led fashion site: visitors browse kurta sets, sarees, dresses and essentials, then enquire or order personally on WhatsApp / Instagram. There is no cart or online checkout.

## How it works

A zero-dependency static build (Node ≥ 20) pre-renders every page:

```
src/
  data/catalog.mjs      ← products, collections, categories, FAQs, contact details (edit this)
  assets/css/styles.css ← design system (inlined into every page at build time)
  assets/js/site.js     ← small progressive-enhancement script (menu, filters, gallery, forms)
  assets/img/           ← generated AVIF + WebP images (from /images via `npm run images`)
  assets/fonts/         ← self-hosted Cormorant Garamond + Jost (variable, latin)
images/                 ← original photography and logo (source of truth)
build.mjs               ← generates dist/
scripts/                ← optimize-images, verify, local preview server
deploy/                 ← nginx config + server notes
```

```bash
npm run build      # build dist/
npm run dev        # build + preview at http://localhost:8080 (clean URLs like production)
npm run images     # regenerate responsive images after changing /images (macOS: needs cwebp + avifenc)
node scripts/verify.mjs   # link / SEO / structured-data checks (also runs in CI)
```

## Editing products

Open `src/data/catalog.mjs` and copy a product entry. Key fields:

- `price` — a number in INR shows the price on the site **and** in Google Product results. `null` shows "Price on request".
- `stock` — `in`, `low` or `out`.
- `images` — names from `src/assets/img/manifest.json`. To add photos, place originals in `images/products/`, add them to `scripts/optimize-images.mjs`, then run `npm run images`.
- `representative: true` — marks styling-reference photography that is not Daivelle's own shoot. Replace these with your own photos and remove the flag.

Each product automatically gets its own page (`/products/<id>`), structured data, sitemap entry and WhatsApp enquiry link.

## SEO & performance

- Pre-rendered HTML with unique titles, descriptions, canonical URLs, Open Graph/Twitter cards and `en-IN` hreflang on every page.
- JSON-LD: Organization, WebSite (+ site search), FAQPage, CollectionPage/ItemList, Product, BreadcrumbList.
- Landing pages per category (`/shop/dresses`, `/shop/sarees`, …) and collection (`/collections/new-arrivals`, …).
- `sitemap.xml` with image entries, `robots.txt`, web manifest, favicons.
- Inlined CSS, one deferred 11 KB script, self-hosted preloaded fonts with metric-matched fallbacks (no layout shift), AVIF/WebP responsive images with explicit dimensions, LCP image preloaded with `fetchpriority="high"`, pre-compressed `.gz` assets, year-long immutable caching for versioned assets.

After launch: add the site to **Google Search Console** and submit `https://daivelle.com/sitemap.xml`; link the website from the Instagram bio and Google Business Profile.

## Deployment

Every push to `main` runs **.github/workflows/deploy.yml**: build → verify → rsync `dist/` to `/home/projects/daivelle` on the Lectus server → smoke-test the live URLs.

Required repository secrets: `DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_KNOWN_HOSTS`. See `deploy/README.md` for the server setup.
