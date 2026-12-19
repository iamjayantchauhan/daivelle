#!/usr/bin/env node
/**
 * DAIVELLE static site build: zero dependencies (Node ≥ 20).
 *   node build.mjs            → writes ./dist
 *
 * A simple, informational lookbook: every page is fully pre-rendered HTML
 * (best for SEO), with inlined CSS, self-hosted fonts, responsive AVIF/WebP
 * images, one small deferred script, and pre-compressed .gz files.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync, constants as zc } from 'node:zlib';
import { SITE, CATEGORIES, PRODUCTS, FAQS } from './src/data/catalog.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'dist');
const IMG = JSON.parse(readFileSync(join(SRC, 'assets/img/manifest.json'), 'utf8'));
const TODAY = new Date().toISOString().slice(0, 10);
const YEAR = 2026;

/* ---------------------------------------------------------------- helpers */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const abs = (p) => SITE.url + p;
const wa = (text) => `https://wa.me/${SITE.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
const productUrl = (p) => `/products/${p.id}`;
const enquiry = (p) => `Hello Daivelle! I’m interested in the ${p.name}. Could you share more details?\n${abs(productUrl(p))}`;
const metaDesc = (t) => (t.length <= 158 ? t : t.slice(0, 155).replace(/\s\S*$/, '') + '…');

function writeOut(rel, content) {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const minifyCss = (css) => css
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{}:;,>])\s*/g, '$1')
  .replace(/;}/g, '}')
  .replace(/\s*!important/g, '!important')
  .trim();

const minifyJs = (js) => js
  .replace(/^\s*\/\*[\s\S]*?\*\/\s*$/gm, '')
  .replace(/^\s*\/\/.*$/gm, '')
  .replace(/\n\s+/g, '\n')
  .replace(/\n{2,}/g, '\n')
  .trim();

const minifyHtml = (html) => html
  .replace(/<!--(?!\s*\[)[\s\S]*?-->/g, '')
  .replace(/\n\s+/g, '\n')
  .replace(/>\s+</g, (m) => (m.includes('\n') ? '>\n<' : m))
  .trim();

/* ---------------------------------------------------------------- icons */
const I = {
  menu: '<path d="M3 7h18M3 12h18M3 17h12"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2.3-2.3l.8-1-1-2L9 9.5Z"/>',
  phone: '<path d="M5 4h3l1.5 4-2 1.5a11 11 0 0 0 7 7l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  leaf: '<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15Zm0 0 7-7"/>',
  sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>'
};
const icon = (n, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[n]}</svg>`;

/* ---------------------------------------------------------------- images */
// Content hash per image → long-lived immutable caching with safe updates.
const VER = {};
// Bump ASSET_SALT to force every image URL to change (e.g. after fixing server headers).
const ASSET_SALT = '2';
const v = (file) => (VER[file] ??= createHash('sha256').update(ASSET_SALT).update(readFileSync(join(SRC, 'assets/img', file))).digest('hex').slice(0, 8));
const imgUrl = (file) => `/assets/img/${file}?v=${v(file)}`;
function srcset(name, fmt) {
  const m = IMG[name]; if (!m) throw new Error('Unknown image: ' + name);
  return m.widths.map((w) => `${imgUrl(`${name}-${w}.${fmt}`)} ${w}w`).join(', ');
}
function fallback(name, max = 800) {
  const m = IMG[name]; const w = m.widths.filter((x) => x <= max).pop() || m.widths[0];
  return imgUrl(`${name}-${w}.webp`);
}
function largest(name) { const m = IMG[name]; return imgUrl(`${name}-${m.widths[m.widths.length - 1]}.webp`); }
/** Responsive <picture>: AVIF → WebP, intrinsic size to prevent layout shift. */
function pic(name, { alt = '', sizes = '100vw', cls = '', eager = false, priority = false, style = '', attrs = '' } = {}) {
  const m = IMG[name]; const h = Math.round((m.h / m.w) * 1000);
  return `<picture><source type="image/avif" srcset="${srcset(name, 'avif')}" sizes="${sizes}"><img${cls ? ` class="${cls}"` : ''} src="${fallback(name)}" srcset="${srcset(name, 'webp')}" sizes="${sizes}" width="1000" height="${h}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy" '}decoding="${priority ? 'sync' : 'async'}"${priority ? ' fetchpriority="high"' : ''}${style ? ` style="${style}"` : ''}${attrs ? ' ' + attrs : ''}></picture>`;
}

/* ---------------------------------------------------------------- assets */
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(SRC, 'assets/img'), join(OUT, 'assets/img'), { recursive: true, filter: (f) => !f.endsWith('manifest.json') });
cpSync(join(SRC, 'assets/fonts'), join(OUT, 'assets/fonts'), { recursive: true });
cpSync(join(SRC, 'assets/icons/favicon.ico'), join(OUT, 'favicon.ico'));
for (const f of readdirSync(join(SRC, 'assets/icons'))) if (f.endsWith('.png')) cpSync(join(SRC, 'assets/icons', f), join(OUT, 'assets/icons', f));
cpSync(join(SRC, 'assets/og-image.jpg'), join(OUT, 'assets/og-image.jpg'));

const CSS = minifyCss(readFileSync(join(SRC, 'assets/css/styles.css'), 'utf8'));
const JS = minifyJs(readFileSync(join(SRC, 'assets/js/site.js'), 'utf8'));
const jsHash = createHash('sha256').update(JS).digest('hex').slice(0, 10);
const JS_PATH = `/assets/js/site.${jsHash}.js`;
writeOut(JS_PATH.slice(1), JS);

/* ---------------------------------------------------------------- structured data */
const ORG_ID = SITE.url + '/#organization';
const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE.name,
  alternateName: `${SITE.name} · ${SITE.tagline}`,
  slogan: SITE.tagline,
  url: SITE.url + '/',
  logo: { '@type': 'ImageObject', url: abs('/assets/icons/icon-512.png'), width: 512, height: 512 },
  image: abs('/assets/og-image.jpg'),
  description: SITE.description,
  email: SITE.email,
  telephone: SITE.phone,
  sameAs: [SITE.instagram],
  areaServed: { '@type': 'Country', name: 'India' },
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer service', telephone: SITE.phone, email: SITE.email, areaServed: 'IN', availableLanguage: ['English', 'Hindi'] }]
};
const website = { '@type': 'WebSite', '@id': SITE.url + '/#website', url: SITE.url + '/', name: SITE.name, alternateName: 'Daivelle The Everyday Edit', inLanguage: 'en-IN', publisher: { '@id': ORG_ID } };
const breadcrumbs = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) }))
});
const itemList = (list) => ({
  '@type': 'ItemList', numberOfItems: list.length,
  itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(productUrl(p)), name: p.name }))
});
function productLd(p) {
  const ld = {
    '@type': 'Product', '@id': abs(productUrl(p)) + '#product', name: p.name, url: abs(productUrl(p)), sku: p.id,
    description: p.description, image: p.images.map((n) => abs(largest(n))),
    brand: { '@type': 'Brand', name: SITE.name }, category: `Apparel & Accessories > Clothing > ${CATEGORIES[p.category].title}`,
    color: p.colors.map((c) => c.name).join(', '), material: p.fabric, audience: { '@type': 'PeopleAudience', suggestedGender: 'female' },
    size: p.sizes.join(', ')
  };
  if (p.price) {
    ld.offers = {
      '@type': 'Offer', url: abs(productUrl(p)), priceCurrency: 'INR', price: p.price, itemCondition: 'https://schema.org/NewCondition',
      availability: p.stock === 'out' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', seller: { '@id': ORG_ID }
    };
  }
  return ld;
}

/* ---------------------------------------------------------------- layout */
const NAV = [
  { label: 'Home', href: '/', key: 'home' },
  { label: 'Collection', href: '/shop', key: 'shop' },
  { label: 'About Us', href: '/about', key: 'about' },
  { label: 'Contact', href: '/contact', key: 'contact' }
];

function header(active) {
  return `
<a class="skip-link" href="#main">Skip to content</a>
<div class="announce"><p class="announce__item"><a href="${wa('Hello Daivelle!')}" target="_blank" rel="noopener">${esc(SITE.announcement)}</a></p></div>
<header class="header">
  <div class="container header__bar">
    <div class="header__left">
      <button class="icon-btn header__menu-btn" type="button" aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false" data-open-menu>${icon('menu')}</button>
    </div>
    <a class="logo" href="/" aria-label="Daivelle, The Everyday Edit, home">
      <img class="logo__mark" src="${imgUrl('daivelle-monogram.webp')}" alt="" width="30" height="23">
      <span class="logo__word">DAIVELLE</span>
      <span class="logo__tag">The Everyday Edit</span>
    </a>
    <div class="header__right">
      <a class="icon-btn" href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Daivelle on Instagram">${icon('instagram')}</a>
      <a class="header-cta" href="${wa('Hello Daivelle! I’d like to know more about your pieces.')}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire</a>
    </div>
  </div>
  <nav class="nav" aria-label="Primary">
    <ul class="nav__list">
      ${NAV.map((n) => `<li class="nav__item"><a class="nav__link" href="${n.href}"${active === n.key ? ' aria-current="page"' : ''}><span>${n.label}</span></a></li>`).join('')}
    </ul>
  </nav>
</header>
<div class="drawer-overlay" data-close-drawers></div>
<nav class="mobile-menu" id="mobile-menu" aria-label="Mobile" aria-hidden="true">
  <div class="mobile-menu__head">
    <a class="logo" href="/"><span class="logo__word" style="font-size:1.3rem">DAIVELLE</span></a>
    <button class="icon-btn" type="button" aria-label="Close menu" data-close-drawers>${icon('close')}</button>
  </div>
  <ul class="mobile-menu__list">
    ${NAV.map((n) => `<li><a class="mobile-menu__link" href="${n.href}"${active === n.key ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('')}
  </ul>
  <div class="mobile-menu__foot">
    <a href="${wa('Hello Daivelle!')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp us</a>
    <a href="tel:${SITE.phoneHref}">${icon('phone')} ${SITE.phone}</a>
    <a href="${SITE.instagram}" target="_blank" rel="noopener">${icon('instagram')} ${SITE.instagramHandle}</a>
  </div>
</nav>`;
}

const footer = () => `
<footer class="footer footer--simple">
  <div class="container">
    <a class="logo" href="/"><span class="logo__word">DAIVELLE</span><span class="logo__tag">The Everyday Edit</span></a>
    <nav class="footer__links" aria-label="Footer">
      ${NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join('')}
    </nav>
    <div class="footer__social">
      <a href="${wa('Hello Daivelle!')}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('whatsapp')}</a>
      <a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram')}</a>
      <a href="tel:${SITE.phoneHref}" aria-label="Call ${SITE.phone}">${icon('phone')}</a>
      <a href="mailto:${SITE.email}" aria-label="Email ${SITE.email}">${icon('mail')}</a>
    </div>
    <p class="footer__copy">© ${YEAR} Daivelle. All Rights Reserved. · <a href="/policies">Policies</a></p>
  </div>
</footer>
<a class="wa-float" href="${wa('Hello Daivelle! I have a question.')}" target="_blank" rel="noopener" aria-label="Chat with Daivelle on WhatsApp">${icon('whatsapp')}</a>`;

function layout({ path, title, description, active = '', body, ld = [], ogImage = '/assets/og-image.jpg', ogType = 'website', preload = '', noindex = false }) {
  const canonical = abs(path);
  const graph = ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : '';
  return minifyHtml(`<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="en-IN" href="${canonical}">
<link rel="alternate" hreflang="x-default" href="${canonical}">
<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
<meta name="theme-color" content="#F8F5F0">
<meta name="format-detection" content="telephone=no">
<meta name="author" content="Daivelle">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Daivelle">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${abs(ogImage)}">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${abs(ogImage)}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/icon-32.png">
<link rel="apple-touch-icon" href="/assets/icons/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/cormorant-garamond-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost-latin.woff2" as="font" type="font/woff2" crossorigin>
${preload}
<script>document.documentElement.classList.add('js')</script>
<style>${CSS}</style>
${graph}
</head>
<body>
${header(active)}
<main id="main">
${body}
</main>
${footer()}
<script src="${JS_PATH}" defer></script>
</body>
</html>`);
}

/* ---------------------------------------------------------------- components */
const CARD_SIZES = '(min-width: 1200px) 23vw, (min-width: 768px) 31vw, 48vw';

/** Lookbook card: image + name only. The whole card links to the piece's page. */
function card(p, i = 0, headingLevel = 3, eagerCount = 0) {
  const eager = i < eagerCount;
  const h = `h${headingLevel}`;
  const alt = p.images[1] ? pic(p.images[1], { sizes: CARD_SIZES, cls: 'card__img card__img--alt', alt: '' }) : '';
  return `
<article class="card${eager ? '' : ' reveal'}" style="--i:${i % 4}">
  <a class="card__link" href="${productUrl(p)}">
    <div class="card__media">
      ${pic(p.images[0], { sizes: CARD_SIZES, cls: 'card__img card__img--main', eager, priority: eager && i < 2, alt: `${p.name}, ${CATEGORIES[p.category].title.toLowerCase()} by Daivelle` })}${alt}
      ${p.badge ? `<span class="card__badge">${esc(p.badge)}</span>` : ''}
    </div>
    <div class="card__body">
      <span class="card__cat">${esc(CATEGORIES[p.category].title)}</span>
      <${h} class="card__title">${esc(p.name)}</${h}>
      ${p.price ? `<span class="price">${inr(p.price)}</span>` : ''}
    </div>
  </a>
</article>`;
}

const crumbsHTML = (items, left = false) => `<ol class="crumbs${left ? ' crumbs--left' : ''}" aria-label="Breadcrumb">${items.map(([n, href], i) => i === items.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${href}">${esc(n)}</a></li>`).join('')}</ol>`;
const faqHTML = (items) => `<div class="faq">${items.map(([q, a]) => `<details class="reveal"><summary>${esc(q)}${icon('plus')}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const faqLd = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const byNewest = (a, b) => b.added.localeCompare(a.added);
const byPop = (a, b) => b.popularity - a.popularity;
const pages = []; // [path, lastmod, images[]]

/* ================================================================ HOME */
{
  const arrivals = [...PRODUCTS].filter((p) => p.arrival && p.stock !== 'out').sort(byNewest).slice(0, 2);
  const arrivalSizes = '(min-width: 1200px) 370px, (min-width: 960px) 30vw, 46vw';
  const featured = [...PRODUCTS].filter((p) => p.stock !== 'out' && !arrivals.includes(p)).sort(byPop).slice(0, 8);
  const spot = PRODUCTS.find((p) => p.id === 'navy-printed-kurta-set-mustard-dupatta');
  const heroSizes = '(min-width: 960px) 52vw, 100vw';
  const insta = ['lilac-floral-kurta-set', 'ivory-chikankari-anarkali-set', 'rose-pink-brocade-suit', 'sage-floral-anarkali-kurta-set-garden', 'marigold-lehenga-dupatta', 'blush-pink-embroidered-suit'];

  const marquee = `
<div class="marquee" aria-hidden="true"><div class="marquee__track">
  ${[0, 1].map(() => '<div class="marquee__group"><span>Everyday, Elevated</span><i></i><span>Thoughtfully Curated</span><i></i><span>Grace in Every Detail</span><i></i><span>Dress Beautifully, Live Confidently</span><i></i></div>').join('')}
</div></div>`;

  const body = `
<section class="arrivals" id="new-arrivals" aria-labelledby="arrivals-title">
  <div class="container arrivals__grid">
    <div class="arrivals__intro">
      <span class="eyebrow">Just In</span>
      <h2 class="display arrivals__title" id="arrivals-title">New <em>Arrivals</em></h2>
      <p class="arrivals__text">Two new three-piece sets in the richest greens of the season. Light to wear, lovely to look at.</p>
    </div>
    <div class="arrivals__looks">
      ${arrivals.map((p) => `<a class="look" href="${productUrl(p)}">
        <div class="look__frame">
          <div class="look__arch">${pic(p.arrival.portrait, { sizes: arrivalSizes, cls: 'look__img', alt: `${p.name} by Daivelle`, eager: true, priority: true })}</div>
          <div class="look__detail">${pic(p.arrival.detail, { sizes: '(min-width: 960px) 128px, 72px', alt: '', eager: true })}</div>
        </div>
        <h3 class="look__name">${esc(p.name)}</h3>
        <p class="look__note">${esc(p.arrival.note)}</p>
        <span class="look__cta">View the Set ${icon('arrow')}</span>
      </a>`).join('')}
    </div>
    <div class="arrivals__ctas">
      <a class="btn btn--wa" href="${wa('Hello Daivelle! I’d like to know more about your new arrivals.')}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire on WhatsApp</a>
      <a class="btn btn--ghost" href="/shop">View the Collection</a>
    </div>
  </div>
</section>
${marquee}
<section class="hero" aria-labelledby="hero-title">
  <div class="hero__grid">
    <div class="hero__content">
      <span class="eyebrow">Indian Ethnic Wear for Women</span>
      <h1 class="display" id="hero-title" style="margin-top:1.5rem"><span class="reveal-line"><span>Style That</span></span><span class="reveal-line"><span>Feels Like <em>You.</em></span></span></h1>
      <p class="hero__text">Discover thoughtfully curated styles designed to make every day effortlessly beautiful.</p>
      <div class="hero__ctas">
        <a class="btn btn--primary-hero btn--wa" href="${wa('Hello Daivelle! I’d like to know more about your pieces.')}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire on WhatsApp</a>
        <a class="btn btn--secondary-hero" href="/about">Our Story</a>
      </div>
      <div class="hero__index">
        <div><b>Kurta Sets</b>Everyday ease</div><div><b>Anarkalis</b>Graceful flare</div><div><b>Lehengas</b>Celebration ready</div>
      </div>
    </div>
    <div class="hero__media">
      ${pic('daivelle-hero-ivory-anarkali', { sizes: heroSizes, cls: 'hero__img', alt: 'Woman in a flowing ivory chikankari anarkali with a sheer gold-edged dupatta by Daivelle, The Everyday Edit' })}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="story-title">
  <div class="container">
    <div class="story">
      <div class="story__media">
        ${pic('blush-pink-embroidered-suit', { sizes: '(min-width: 960px) 45vw, 100vw', cls: 'story__img-main reveal-img', alt: 'Woman in a blush pink embroidered suit with dupatta in a heritage haveli', style: 'object-position:center 30%' })}
        ${pic('sage-floral-anarkali-kurta-set-garden', { sizes: '(min-width: 960px) 20vw, 1px', cls: 'story__img-inset reveal-img', alt: 'Sage floral anarkali kurta set with white pants' })}
      </div>
      <div class="story__body">
        <img class="story__mono reveal" src="${imgUrl('daivelle-monogram.webp')}" alt="" width="64" height="49" loading="lazy">
        <span class="eyebrow reveal">Our Story</span>
        <h2 class="h2 reveal" id="story-title">The Art of <em>Everyday</em> Dressing.</h2>
        <p class="reveal">At Daivelle, we believe style should feel effortless. Our collections are thoughtfully curated for women who appreciate simplicity, confidence, and timeless elegance. From everyday essentials to statement pieces, discover fashion that fits beautifully into your everyday life.</p>
        <p class="story__sign reveal">Dress beautifully, live confidently.</p>
        <a class="btn reveal" href="/about">Discover Our Story</a>
      </div>
    </div>
  </div>
</section>

<section class="section section--sand" aria-labelledby="featured-title" style="padding-top:clamp(3.5rem,7vw,6rem)">
  <div class="container">
    <div class="section-head section-head--center">
      <span class="eyebrow eyebrow--plain reveal">The Edit</span>
      <h2 class="h2 reveal" id="featured-title">Pieces we <em>love</em></h2>
    </div>
    <div class="grid grid--4 stagger">${featured.map((p, j) => card(p, j)).join('')}</div>
    <div class="center mt-3"><a class="btn btn--ghost" href="/shop">View All Pieces</a></div>
  </div>
</section>

<section class="section section--beige" aria-labelledby="spot-title">
  <div class="container">
    <div class="spotlight">
      <div class="spotlight__gallery spotlight__gallery--duo">
        ${pic(spot.images[1], { sizes: '(min-width: 960px) 26vw, 50vw', cls: 'reveal-img', alt: 'Navy printed kurta set with lace yoke and mustard printed dupatta by Daivelle' })}
        ${pic(spot.images[0], { sizes: '(min-width: 960px) 26vw, 50vw', cls: 'reveal-img img--contain', alt: 'Navy printed kurta set with mustard dupatta: neck, dupatta and print details' })}
      </div>
      <div>
        <span class="eyebrow reveal">In the Details</span>
        <h2 class="h2 reveal" id="spot-title" style="margin:1rem 0 1.25rem">Grace in <em>every detail.</em></h2>
        <p class="lede reveal">The ${esc(spot.name)}: a navy kurta with a fine all-over print and an ivory lace V-yoke, paired with matching pants and a bright mustard dupatta. Easy, polished, made for every day.</p>
        <ul class="spotlight__features">
          <li class="reveal"><span class="num">i.</span><div><b>Lace V-Yoke</b><span>Ivory lace frames the neckline beautifully.</span></div></li>
          <li class="reveal"><span class="num">ii.</span><div><b>Mustard Printed Dupatta</b><span>A bright contrast to the deep navy print.</span></div></li>
          <li class="reveal"><span class="num">iii.</span><div><b>Three-Piece Set</b><span>Kurta, pants and dupatta · Sizes M to XXL.</span></div></li>
        </ul>
        <div class="spotlight__ctas reveal">
          <a class="btn btn--wa" href="${wa(enquiry(spot))}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire on WhatsApp</a>
          <a class="btn btn--ghost" href="${productUrl(spot)}">View the Set</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section" aria-label="Editorial">
  <div class="container">
    <div class="editorial">
      <div class="editorial__panel">
        ${pic('rose-pink-brocade-suit', { sizes: '(min-width: 900px) 56vw, 100vw', alt: 'Woman in a rose pink brocade suit with gold-bordered dupatta', style: 'object-position:center 30%', attrs: 'data-parallax' })}
        <div class="editorial__text reveal"><span class="eyebrow eyebrow--plain" style="color:var(--beige)">Chapter One</span><h2 style="margin-top:.75rem">Everyday, <em>Elevated.</em></h2><p>Heirloom textures, worn with a modern ease.</p></div>
      </div>
      <div class="editorial__panel">
        ${pic('marigold-lehenga-dupatta', { sizes: '(min-width: 900px) 40vw, 100vw', alt: 'Woman in a marigold lehenga with peach dupatta before a palace', style: 'object-position:center 25%', attrs: 'data-parallax' })}
        <div class="editorial__text reveal"><span class="eyebrow eyebrow--plain" style="color:var(--beige)">Chapter Two</span><h2 style="margin-top:.75rem">Effortless Looks. <em>Endless Possibilities.</em></h2></div>
      </div>
      <div class="editorial__panel editorial__panel--text">
        <div class="editorial__text reveal"><span class="eyebrow">Chapter Three</span><h2 style="margin-top:1rem">Your Style. <em>Your Story.</em></h2><p>Pair a kurta with your favourite jhumkas, drape a dupatta your way, or dress a lehenga up or down. Daivelle is made to be made yours.</p></div>
      </div>
    </div>
  </div>
</section>

<section class="section section--sand" aria-label="Why Daivelle" style="padding:clamp(3rem,6vw,5rem) 0">
  <div class="container">
    <div class="values stagger">
      <div class="value reveal" style="--i:0">${icon('sparkle')}<h3>Thoughtfully Curated</h3><p>Every piece chosen for how it looks, feels and lives with you.</p></div>
      <div class="value reveal" style="--i:1">${icon('leaf')}<h3>All-Day Comfort</h3><p>Lightweight, breathable fabrics for real, everyday life.</p></div>
      <div class="value reveal" style="--i:2">${icon('chat')}<h3>Personal Styling</h3><p>Questions about fit or fabric? Talk to us on WhatsApp.</p></div>
      <div class="value reveal" style="--i:3">${icon('shield')}<h3>Confirmed Personally</h3><p>Every order is confirmed with you before you pay.</p></div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="faq-title">
  <div class="container">
    <div class="section-head section-head--center"><span class="eyebrow eyebrow--plain reveal">Good to Know</span><h2 class="h2 reveal" id="faq-title">Questions, <em>answered.</em></h2></div>
    ${faqHTML(FAQS)}
  </div>
</section>

<section class="section section--sand" aria-labelledby="insta-title">
  <div class="container">
    <div class="insta-head">
      <span class="eyebrow eyebrow--plain reveal">On Instagram</span>
      <h2 class="h2 reveal" id="insta-title">Follow Our <em>Everyday Edit</em></h2>
      <a class="handle reveal" href="${SITE.instagram}" target="_blank" rel="noopener">${SITE.instagramHandle}</a>
    </div>
    <div class="insta stagger">
      ${insta.map((n, i) => `<a class="insta__item reveal" style="--i:${i}" href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="See this look on Daivelle’s Instagram">${pic(n, { sizes: '(min-width: 900px) 16vw, 33vw', alt: '' })}${icon('instagram')}</a>`).join('')}
    </div>
    <div class="center mt-3"><a class="btn btn--ghost" href="${SITE.instagram}" target="_blank" rel="noopener">Follow ${SITE.instagramHandle}</a></div>
  </div>
</section>`;

  writeOut('index.html', layout({
    path: '/', active: 'home',
    title: 'Daivelle · The Everyday Edit | Kurta Sets, Suits & Anarkalis',
    description: 'Daivelle, The Everyday Edit: thoughtfully curated Indian ethnic wear for women. Kurta sets, suits, anarkalis and lehengas. Enquire on WhatsApp.',
    preload: arrivals.map((p) => `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(p.arrival.portrait, 'avif')}" imagesizes="${arrivalSizes}" fetchpriority="high">`).join('\n'),
    ld: [organization, website, faqLd(FAQS), itemList([...arrivals, ...featured])],
    body
  }));
  pages.push(['/', TODAY, [...arrivals.flatMap((p) => p.images), 'daivelle-hero-ivory-anarkali', ...spot.images]]);
}

/* ================================================================ COLLECTION (single lookbook page) */
{
  const list = [...PRODUCTS].sort(byNewest);
  const crumbs = [['Home', '/'], ['Collection', '/shop']];
  const description = 'The Daivelle collection of Indian ethnic wear: kurta sets, suits with dupatta, anarkalis and lehengas for women. Enquire on WhatsApp for any piece.';
  writeOut('shop.html', layout({
    path: '/shop', active: 'shop',
    title: 'The Collection: Kurta Sets, Suits & Lehengas | Daivelle',
    description,
    ld: [breadcrumbs(crumbs), { '@type': 'CollectionPage', name: 'The Daivelle Collection', url: abs('/shop'), description, isPartOf: { '@id': SITE.url + '/#website' }, mainEntity: itemList(list) }],
    body: `
<header class="page-hero container">
  ${crumbsHTML(crumbs)}
  <h1 class="h1">The <em>Collection</em></h1>
  <p class="lede">Thoughtfully curated pieces for every day, from easy essentials to quiet statements. Love something? Message us on WhatsApp.</p>
</header>
<div class="container" style="padding-bottom:var(--section)">
  <div class="grid grid--4">${list.map((p, i) => card(p, i, 2, 2)).join('')}</div>
</div>
<section class="section section--sand" aria-label="About the collection">
  <div class="container seo-copy">
    <span class="eyebrow eyebrow--plain">Daivelle · The Everyday Edit</span>
    <h2 class="h3" style="margin:1rem 0">Indian ethnic wear for women, thoughtfully curated</h2>
    <p>Daivelle brings together printed and embroidered kurta sets, elegant suits with dupattas, flowing anarkalis and celebration-ready lehengas. Every piece is chosen for comfort, quality fabric and the small details that make getting dressed a pleasure.</p>
    <a class="btn btn--wa mt-2" href="${wa('Hello Daivelle! I’d like to know more about your collection.')}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire on WhatsApp</a>
  </div>
</section>`
  }));
  pages.push(['/shop', TODAY, list.slice(0, 6).map((p) => p.images[0])]);
}

/* ================================================================ PRODUCTS */
for (const p of PRODUCTS) {
  const cat = CATEGORIES[p.category];
  const related = PRODUCTS.filter((x) => x.id !== p.id)
    .map((x) => ({ x, s: (x.category === p.category ? 3 : 0) + x.collections.filter((c) => p.collections.includes(c)).length }))
    .sort((a, b) => b.s - a.s || b.x.popularity - a.x.popularity).slice(0, 4).map((r) => r.x);
  const main = p.images[0];
  const gallerySizes = '(min-width: 960px) 48vw, 100vw';
  const crumbs = [['Home', '/'], ['Collection', '/shop'], [p.name, productUrl(p)]];
  const facts = [
    ['Colour', p.colors.map((c) => c.name).join(', ')],
    ['Sizes', p.sizes.join(', ')],
    ['Fabric', p.fabric],
    ['Care', p.care]
  ].filter(([, v]) => v);
  const body = `
<div class="container">
  <section class="pdp" data-pdp aria-label="Product details">
    <div class="gallery">
      ${p.images.length > 1 ? `<div class="gallery__thumbs" aria-label="Product images">${p.images.map((n, i) => `<button class="gallery__thumb" type="button" aria-current="${i === 0}" aria-label="Show image ${i + 1} of ${p.images.length}" data-thumb data-avif="${srcset(n, 'avif')}" data-webp="${srcset(n, 'webp')}" data-src="${fallback(n)}" data-alt="${esc(p.name)}, view ${i + 1}">${pic(n, { sizes: '88px', alt: '' })}</button>`).join('')}</div>` : ''}
      <div class="gallery__main" data-zoom>
        ${pic(main, { sizes: gallerySizes, alt: `${p.name} by Daivelle`, eager: true, priority: true, attrs: 'data-main-img' })}
        ${p.images.length > 1 ? `<button class="gallery__nav gallery__nav--prev" type="button" aria-label="Previous image" data-gal-step="-1">${icon('arrow')}</button><button class="gallery__nav gallery__nav--next" type="button" aria-label="Next image" data-gal-step="1">${icon('arrow')}</button>` : ''}
      </div>
    </div>
    <div class="pdp__info">
      ${crumbsHTML(crumbs.slice(0, 2), true)}
      ${p.badge ? `<span class="pdp__badge">${esc(p.badge)}</span>` : ''}
      <span class="card__cat">${esc(cat.title)}</span>
      <h1 class="pdp__title">${esc(p.name)}</h1>
      ${p.price ? `<p class="pdp__price"><span class="price">${inr(p.price)}</span></p>` : ''}
      <p class="pdp__desc">${esc(p.description)}</p>
      <dl class="facts">${facts.map(([k, val]) => `<div><dt>${k}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>
      <h2 class="facts__title">Details</h2>
      <ul class="detail-list">${p.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      <div class="pdp__enquire">
        <a class="btn btn--block btn--wa" href="${wa(enquiry(p))}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire on WhatsApp</a>
        <a class="btn btn--ghost btn--block" href="${SITE.instagram}" target="_blank" rel="noopener">${icon('instagram')} Message on Instagram</a>
      </div>
    </div>
  </section>
</div>
<section class="section section--sand" aria-labelledby="related-title">
  <div class="container">
    <div class="section-head section-head--center"><span class="eyebrow eyebrow--plain">Complete the Look</span><h2 class="h2" id="related-title">You may <em>also love</em></h2></div>
    <div class="grid grid--4 stagger">${related.map((x, i) => card(x, i)).join('')}</div>
  </div>
</section>`;
  const title = `${p.name}, ${p.colors[0].name} ${cat.title.replace(/s$/, '')} | Daivelle`;
  writeOut(`products/${p.id}.html`, layout({
    path: productUrl(p), active: 'shop', ogType: 'product', ogImage: largest(main),
    title: title.length > 68 ? `${p.name} | Daivelle` : title,
    description: metaDesc(`${p.description} ${p.colors[0].name} ${cat.title.toLowerCase()} by Daivelle, sizes ${p.sizes.join(', ')}. Enquire on WhatsApp.`),
    preload: `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(main, 'avif')}" imagesizes="${gallerySizes}" fetchpriority="high">`,
    ld: [productLd(p), breadcrumbs(crumbs)], body
  }));
  pages.push([productUrl(p), p.added > TODAY ? TODAY : p.added, p.images]);
}

/* ================================================================ ABOUT */
writeOut('about.html', layout({
  path: '/about', active: 'about',
  title: 'About Daivelle · The Everyday Edit | Our Story & Philosophy',
  description: 'Discover Daivelle’s story: thoughtfully curated Indian ethnic wear for women who value simplicity, comfort, confidence and timeless elegance.',
  preload: `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset('daivelle-hero-ivory-anarkali', 'avif')}" imagesizes="100vw" fetchpriority="high">`,
  ld: [{ '@type': 'AboutPage', name: 'About Daivelle', url: abs('/about'), about: { '@id': ORG_ID } }, breadcrumbs([['Home', '/'], ['About Us', '/about']]), organization],
  body: `
<section class="about-hero" aria-labelledby="about-title">
  ${pic('daivelle-hero-ivory-anarkali', { sizes: '100vw', alt: 'Woman in an ivory anarkali with a flowing dupatta', eager: true, priority: true })}
  <div class="container">
    <span class="eyebrow">About Daivelle</span>
    <h1 class="display" id="about-title" style="margin-top:1.25rem">Made for <em>every day.</em></h1>
  </div>
</section>
<section class="section manifesto" aria-label="Our philosophy">
  <div class="container">
    <img src="${imgUrl('daivelle-monogram.webp')}" alt="" width="70" height="54" style="margin:0 auto 1rem;mix-blend-mode:multiply" class="reveal" loading="lazy">
    <span class="eyebrow eyebrow--plain reveal">Our Philosophy</span>
    <p class="big reveal">We believe the most beautiful wardrobe is the one you <em>actually live in</em>: pieces that feel effortless on a Tuesday morning and just as right at a Saturday celebration.</p>
  </div>
</section>
<section class="section section--sand" aria-labelledby="story-h">
  <div class="container"><div class="split">
    <div class="split__media">${pic('wine-brocade-kurta-set', { sizes: '(min-width: 900px) 45vw, 100vw', cls: 'reveal-img', alt: 'Woman in a wine brocade kurta set in a heritage haveli', style: 'object-position:center 30%' })}</div>
    <div class="split__body">
      <span class="eyebrow reveal">Our Story</span>
      <h2 class="h2 reveal" id="story-h" style="margin:1rem 0 1.5rem">The Art of <em>Everyday</em> Dressing.</h2>
      <p class="reveal">At Daivelle, we believe style should feel effortless. Our collections are thoughtfully curated for women who appreciate simplicity, confidence, and timeless elegance.</p>
      <p class="reveal">Daivelle, The Everyday Edit, began with a simple question: why should feeling beautiful be saved for special occasions? We set out to curate pieces that bring a little grace to ordinary days: a printed kurta set for the office, a graceful anarkali for a family lunch, a festive suit for the weekend.</p>
      <p class="reveal">From everyday essentials to statement pieces, discover fashion that fits beautifully into your everyday life.</p>
    </div>
  </div></div>
</section>
<section class="section" aria-labelledby="pillars-h">
  <div class="container">
    <div class="section-head section-head--center"><span class="eyebrow eyebrow--plain reveal">Our Approach</span><h2 class="h2 reveal" id="pillars-h">Three things we <em>never</em> compromise on.</h2></div>
    <div class="pillars stagger">
      <div class="pillar reveal" style="--i:0"><span class="pillar__num">01</span><h3>Thoughtful Curation</h3><p>We edit, so you don’t have to. Every piece is chosen for its fabric, its fit and how easily it becomes part of your life.</p></div>
      <div class="pillar reveal" style="--i:1"><span class="pillar__num">02</span><h3>Comfort, Always</h3><p>Lightweight, breathable fabrics and easy silhouettes, because true elegance begins with feeling at ease.</p></div>
      <div class="pillar reveal" style="--i:2"><span class="pillar__num">03</span><h3>Grace in Detail</h3><p>A considered neckline, a hand-finished border, a bloom of embroidery. Small details that make a piece feel special.</p></div>
    </div>
  </div>
</section>
<section class="section section--beige" aria-labelledby="vision-h">
  <div class="container"><div class="split split--rev">
    <div class="split__media">${pic('lilac-floral-kurta-set', { sizes: '(min-width: 900px) 45vw, 100vw', cls: 'reveal-img', alt: 'Lilac floral kurta set with dupatta' })}</div>
    <div class="split__body">
      <span class="eyebrow reveal">Our Vision</span>
      <h2 class="h2 reveal" id="vision-h" style="margin:1rem 0 1.5rem">Timeless, <em>wearable,</em> yours.</h2>
      <p class="reveal">We imagine a wardrobe built slowly and lovingly: fewer, better pieces that blend Indian craft with contemporary ease, and that you return to season after season.</p>
      <p class="reveal">As Daivelle grows, our promise stays the same: thoughtful design, honest service, and clothes that make you feel like the best version of yourself, every single day.</p>
      <a class="btn reveal mt-2" href="/shop">View the Collection</a>
    </div>
  </div></div>
</section>
<section class="section quote" aria-label="Brand promise">
  <div class="container">
    <blockquote class="reveal">“Dress beautifully. Live confidently. Let every day be part of your story.”</blockquote>
    <p class="reveal" style="margin-top:1.5rem;font-size:.68rem;letter-spacing:.28em;text-transform:uppercase;color:var(--muted)">Daivelle · The Everyday Edit</p>
    <div class="mt-3 reveal"><a class="btn btn--ghost" href="/contact">Get in Touch</a></div>
  </div>
</section>`
}));
pages.push(['/about', TODAY, ['wine-brocade-kurta-set']]);

/* ================================================================ CONTACT */
const contactCard = (href, ic, label, value, ext) => `<a class="contact-card reveal" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="contact-card__icon">${icon(ic)}</span><span><small>${label}</small><strong>${value}</strong></span>${icon('arrow', 'icon--arrow')}</a>`;
writeOut('contact.html', layout({
  path: '/contact', active: 'contact',
  title: 'Contact Daivelle | WhatsApp, Phone, Email & Instagram',
  description: 'Contact Daivelle on WhatsApp or call +91 78744 64819, email us or message us on Instagram for sizing, styling and orders.',
  ld: [{ '@type': 'ContactPage', name: 'Contact Daivelle', url: abs('/contact'), about: { '@id': ORG_ID } }, breadcrumbs([['Home', '/'], ['Contact', '/contact']]), organization],
  body: `
<header class="page-hero container">
  ${crumbsHTML([['Home', '/'], ['Contact', '/contact']])}
  <h1 class="h1">Let’s <em>talk.</em></h1>
  <p class="lede">Questions about a piece, sizing or styling? We’d love to hear from you. The quickest way to reach us is WhatsApp.</p>
</header>
<div class="container contact">
  <div>
    <div class="contact-cards">
      ${contactCard(wa('Hello Daivelle!'), 'whatsapp', 'WhatsApp', 'Chat with us', true)}
      ${contactCard(`tel:${SITE.phoneHref}`, 'phone', 'Phone', SITE.phone)}
      ${contactCard(`mailto:${SITE.email}`, 'mail', 'Email', SITE.email)}
      ${contactCard(SITE.instagram, 'instagram', 'Instagram', SITE.instagramHandle, true)}
    </div>
  </div>
  <form class="form reveal" id="contact-form" data-email="${SITE.email}" novalidate>
    <h2>Send a <em style="color:var(--cocoa)">message</em></h2>
    <p>Fill in the form and send it by email or WhatsApp, whichever you prefer.</p>
    <div class="field-row">
      <div class="field"><label for="name">Name</label><input id="name" name="name" type="text" autocomplete="name" required><p class="error" aria-live="polite"></p></div>
      <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required><p class="error" aria-live="polite"></p></div>
    </div>
    <div class="field"><label for="phone">Phone (optional)</label><input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel"><p class="error" aria-live="polite"></p></div>
    <div class="field"><label for="message">Message</label><textarea id="message" name="message" rows="5" required></textarea><p class="error" aria-live="polite"></p></div>
    <div class="form__actions"><button class="btn" type="submit">Send by Email</button><button class="btn btn--ghost" type="button" data-wa-send>Send on WhatsApp</button></div>
    <p class="form__status" role="status"></p>
    <p class="form__fine">Your message opens in your own email or WhatsApp app, ready to send. This website does not store form details.</p>
  </form>
</div>`
}));
pages.push(['/contact', TODAY, []]);

/* ================================================================ POLICIES */
writeOut('policies.html', layout({
  path: '/policies',
  title: 'Shipping, Returns, Privacy & Terms | Daivelle',
  description: 'Daivelle customer care: shipping policy, return and refund policy, privacy policy and terms and conditions.',
  ld: [breadcrumbs([['Home', '/'], ['Policies', '/policies']])],
  body: `
<header class="page-hero container">
  ${crumbsHTML([['Home', '/'], ['Policies', '/policies']])}
  <h1 class="h1">Customer <em>Care</em></h1>
  <p class="lede">How we deliver, exchange, and look after your information.</p>
</header>
<div class="container section" style="padding-top:2rem">
  <article class="prose">
    <h2 id="shipping">Shipping Policy</h2>
    <p>Orders are placed and confirmed personally over WhatsApp, phone, email or Instagram. When you enquire, we confirm availability, the final price, delivery charges and an estimated delivery date for your pin code <strong>before</strong> you make any payment.</p>
    <ul><li>Delivery timelines depend on your location and are shared at confirmation.</li><li>Once dispatched, we share tracking details where available.</li><li>Please make sure your address and phone number are complete and correct.</li></ul>
    <h2 id="returns">Return &amp; Refund Policy</h2>
    <p>We want you to love what you wear. If something isn’t right, message us within the window shared at order confirmation and we’ll help with an exchange or return.</p>
    <ul><li>Items should be unused, unwashed and returned with original tags and packaging.</li><li>Some items may not be eligible for return; these are indicated at confirmation.</li><li>Approved refunds are made to the original payment method; timelines are shared when the return is approved.</li></ul>
    <h2 id="privacy">Privacy Policy</h2>
    <p>This website does not use cookies or tracking, and does not collect or store personal information. When you contact us by email, WhatsApp or Instagram, we use the details you share only to respond and to fulfil your order.</p>
    <ul><li>We never sell your personal information.</li><li>You can ask us to delete your contact details at any time.</li><li>Services you choose to use (WhatsApp, email, Instagram) are governed by their own privacy policies.</li></ul>
    <h2 id="terms">Terms &amp; Conditions</h2>
    <p>By using this website you agree to these terms. Product images are representative; colours may vary slightly due to lighting and screen settings. Prices and availability are confirmed at the time of order. An order is accepted only once we confirm it with you and payment is received.</p>
    <p>All content on this website, including the Daivelle name and logo, belongs to Daivelle and may not be reused without permission.</p>
    <p>Questions? Write to <a href="mailto:${SITE.email}">${SITE.email}</a> or call <a href="tel:${SITE.phoneHref}">${SITE.phone}</a>.</p>
  </article>
</div>`
}));
pages.push(['/policies', TODAY, []]);

/* ================================================================ 404 */
writeOut('404.html', layout({
  path: '/404', noindex: true, title: 'Page Not Found | Daivelle', description: 'This page could not be found. Explore the Daivelle collection.',
  body: `<section class="page-hero container" style="padding-bottom:var(--section)"><span class="eyebrow eyebrow--plain">Error 404</span><h1 class="h1">This page has <em>stepped out.</em></h1><p class="lede">The page you’re looking for doesn’t exist or has moved.</p><div class="hero__ctas" style="justify-content:center;margin-top:2rem"><a class="btn" href="/shop">View the Collection</a><a class="btn btn--ghost" href="/">Back to Home</a></div></section>`
}));

/* ================================================================ SEO files */
writeOut('robots.txt', `User-agent: *\nAllow: /\nDisallow: /404\n\nSitemap: ${abs('/sitemap.xml')}\n`);
writeOut('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(([path, lastmod, imgs]) => `  <url>
    <loc>${abs(path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${path === '/' || path === '/shop' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${path === '/' ? '1.0' : path === '/shop' ? '0.9' : path.startsWith('/products') ? '0.8' : '0.6'}</priority>
${[...new Set(imgs)].map((n) => `    <image:image><image:loc>${abs(largest(n))}</image:loc></image:image>`).join('\n')}
  </url>`).join('\n')}
</urlset>
`);
writeOut('site.webmanifest', JSON.stringify({
  name: 'Daivelle · The Everyday Edit', short_name: 'Daivelle', start_url: '/', display: 'standalone',
  background_color: '#F8F5F0', theme_color: '#F8F5F0', lang: 'en-IN',
  icons: [{ src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }]
}, null, 2));

/* ================================================================ precompress */
function walk(dir) { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); }
let files = 0;
for (const f of walk(OUT)) {
  if (!['.html', '.js', '.css', '.xml', '.txt', '.webmanifest', '.svg', '.json'].includes(extname(f))) continue;
  const buf = readFileSync(f);
  if (buf.length < 512) continue;
  writeFileSync(f + '.gz', gzipSync(buf, { level: zc.Z_BEST_COMPRESSION }));
  files++;
}
const home = readFileSync(join(OUT, 'index.html'));
console.log(`Built ${pages.length} pages → dist/ (${files} text files precompressed). Home: ${(home.length / 1024).toFixed(1)} KB, ${(gzipSync(home).length / 1024).toFixed(1)} KB gzip. JS: ${(JS.length / 1024).toFixed(1)} KB.`);
