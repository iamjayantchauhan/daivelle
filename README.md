# Daivelle — The Everyday Edit

Brand website for **Daivelle**, live at **https://daivelle.com**.

A simple, informational lookbook: Home, Collection, About and Contact pages plus a page per piece. Visitors enquire on WhatsApp or Instagram. There is no cart, checkout, filtering or size/colour selection.

## How it works

A zero-dependency static build (Node ≥ 20) pre-renders every page:

```
src/
  data/catalog.mjs      ← products, categories, FAQs, contact details (edit this)
  assets/css/styles.css ← design system (inlined into every page at build time)
  assets/js/site.js     ← small progressive-enhancement script (menu, reveals, gallery, contact form)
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
npm run images -- <name>  # only the named image(s), leaving the rest untouched
node scripts/verify.mjs   # link / SEO / structured-data checks (also runs in CI)
```

## Editing products

Open `src/data/catalog.mjs` and copy a product entry. Key fields:

- `price` — optional. A number in INR shows the price on the site **and** in Google Product results; `null` shows no price.
- `colors`, `sizes`, `fabric`, `care`, `details` — shown as plain information on the piece's page.
- `collections` — internal tags used only to pick "You may also love" suggestions.
- `images` — names from `src/assets/img/manifest.json`. To add photos, place originals in `images/products/`, add them to `scripts/optimize-images.mjs`, then run `npm run images`.
- `arrival`: optional `{ portrait, detail, note }`. Features the piece in the **New Arrivals** section at the top of the home page (the two newest by `added` are shown). `portrait` is a text-free 3:4 photo, `detail` a square fabric close-up.
- `representative: true` — marks styling-reference photography that is not Daivelle's own shoot. Replace these with your own photos and remove the flag.

Each product automatically gets its own page (`/products/<id>`), structured data, sitemap entry and WhatsApp enquiry link.

## SEO & performance

- Pre-rendered HTML with unique titles, descriptions, canonical URLs, Open Graph/Twitter cards and `en-IN` hreflang on every page.
- JSON-LD: Organization, WebSite, FAQPage, CollectionPage/ItemList, Product, BreadcrumbList.
- Retired URLs (`/collections/*`, `/shop/<category>`) 301-redirect to `/shop` (nginx).
- `sitemap.xml` with image entries, `robots.txt`, web manifest, favicons.
- Inlined CSS, one deferred 11 KB script, self-hosted preloaded fonts with metric-matched fallbacks (no layout shift), AVIF/WebP responsive images with explicit dimensions, LCP image preloaded with `fetchpriority="high"`, pre-compressed `.gz` assets, year-long immutable caching for versioned assets.

After launch: add the site to **Google Search Console** and submit `https://daivelle.com/sitemap.xml`; link the website from the Instagram bio and Google Business Profile.

## Deployment

Every push to `main` runs **.github/workflows/deploy.yml**: build → verify → rsync `dist/` to `/home/projects/daivelle` on the Lectus server → smoke-test the live URLs.

Required repository secrets: `DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_KNOWN_HOSTS`. See `deploy/README.md` for the server setup.
