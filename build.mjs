#!/usr/bin/env node
/**
 * DAIVELLE static site build — zero dependencies (Node ≥ 18).
 *   node build.mjs            → writes ./dist
 *
 * Every page is fully pre-rendered HTML (best for SEO), with critical CSS
 * inlined, self-hosted fonts, responsive AVIF/WebP images, one small deferred
 * script, and pre-compressed .gz files for nginx gzip_static.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync, constants as zc } from 'node:zlib';
import { SITE, CATEGORIES, COLLECTIONS, PRODUCTS, FAQS } from './src/data/catalog.mjs';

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
const enquiry = (p) => `Hello Daivelle! I’m interested in the ${p.name}. Is it available?\n${abs(productUrl(p))}`;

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
// keep spaces required inside calc()/clamp() etc: re-insert around + and - only where minifier touched nothing (we never strip those)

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
  search: '<path d="M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Zm10 3-4.7-4.7"/>',
  menu: '<path d="M3 7h18M3 12h18M3 17h12"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2.3-2.3l.8-1-1-2L9 9.5Z"/>',
  phone: '<path d="M5 4h3l1.5 4-2 1.5a11 11 0 0 0 7 7l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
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
  alternateName: `${SITE.name} — ${SITE.tagline}`,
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
const website = {
  '@type': 'WebSite', '@id': SITE.url + '/#website', url: SITE.url + '/', name: SITE.name, alternateName: 'Daivelle The Everyday Edit',
  inLanguage: 'en-IN', publisher: { '@id': ORG_ID },
  potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: SITE.url + '/shop?q={search_term_string}' }, 'query-input': 'required name=search_term_string' }
};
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
      availability: p.stock === 'out' ? 'https://schema.org/OutOfStock' : p.stock === 'low' ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/InStock',
      seller: { '@id': ORG_ID }
    };
  }
  return ld;
}

/* ---------------------------------------------------------------- layout */
const NAV = [
  { label: 'Home', href: '/', key: 'home' },
  { label: 'New Arrivals', href: '/collections/new-arrivals', key: 'new' },
  { label: 'Clothing', href: '/shop', key: 'shop' },
  { label: 'Collections', href: '/#collections', key: 'collections', mega: true },
  { label: 'About Us', href: '/about', key: 'about' },
  { label: 'Contact', href: '/contact', key: 'contact' }
];

function header(active) {
  const mega = Object.entries(COLLECTIONS).map(([k, c]) => `
    <a class="mega__card" href="/collections/${k}">
      <div class="mega__img">${pic(c.image, { sizes: '200px', alt: '' })}</div>
      <p class="mega__title">${esc(c.title)}</p><span class="mega__cta">Explore</span>
    </a>`).join('');
  return `
<a class="skip-link" href="#main">Skip to content</a>
<div class="announce"><p class="announce__item"><a href="/shop">${esc(SITE.announcement)}</a></p></div>
<header class="header">
  <div class="container header__bar">
    <div class="header__left">
      <button class="icon-btn header__menu-btn" type="button" aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false" data-open-menu>${icon('menu')}</button>
      <a class="icon-btn" href="/shop#search" aria-label="Search the collection">${icon('search')}</a>
    </div>
    <a class="logo" href="/" aria-label="Daivelle — The Everyday Edit, home">
      <img class="logo__mark" src="${imgUrl('daivelle-monogram.webp')}" alt="" width="30" height="23">
      <span class="logo__word">DAIVELLE</span>
      <span class="logo__tag">The Everyday Edit</span>
    </a>
    <div class="header__right">
      <a class="icon-btn" href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Daivelle on Instagram">${icon('instagram')}</a>
      <a class="header-cta" href="${wa('Hello Daivelle! I’d like to know more about your collection.')}" target="_blank" rel="noopener">${icon('whatsapp')} Enquire</a>
    </div>
  </div>
  <nav class="nav" aria-label="Primary">
    <ul class="nav__list">
      ${NAV.map((n) => `<li class="nav__item"><a class="nav__link" href="${n.href}"${active === n.key ? ' aria-current="page"' : ''}><span>${n.label}</span>${n.mega ? icon('chevron') : ''}</a>${n.mega ? `<div class="mega">${mega}</div>` : ''}</li>`).join('')}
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
    ${NAV.map((n) => n.mega ? `<li><button class="mobile-menu__link" type="button" aria-expanded="false" data-sub-toggle>${n.label}${icon('plus')}</button><div class="mobile-menu__sub"><ul>${Object.entries(COLLECTIONS).map(([k, c]) => `<li><a href="/collections/${k}">${esc(c.title)}</a></li>`).join('')}</ul></div></li>`
      : `<li><a class="mobile-menu__link" href="${n.href}"${active === n.key ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('')}
  </ul>
  <div class="mobile-menu__foot">
    <a href="${wa('Hello Daivelle!')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp us</a>
    <a href="tel:${SITE.phoneHref}">${icon('phone')} ${SITE.phone}</a>
    <a href="${SITE.instagram}" target="_blank" rel="noopener">${icon('instagram')} ${SITE.instagramHandle}</a>
  </div>
</nav>`;
}

const footer = () => `
<footer class="footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand">
        <a class="logo" href="/"><span class="logo__word">DAIVELLE</span><span class="logo__tag">The Everyday Edit</span></a>
        <p>Thoughtfully curated everyday fashion for women who appreciate simplicity, confidence and timeless elegance — kurta sets, sarees, dresses and essentials.</p>
      </div>
      <nav aria-label="Quick links">
        <h2>Quick Links</h2>
        <ul><li><a href="/">Home</a></li><li><a href="/shop">Shop</a></li><li><a href="/collections/new-arrivals">New Arrivals</a></li><li><a href="/about">About Us</a></li><li><a href="/contact">Contact</a></li></ul>
      </nav>
      <nav aria-label="Customer support">
        <h2>Customer Support</h2>
        <ul><li><a href="/contact">Contact Us</a></li><li><a href="/policies#shipping">Shipping Policy</a></li><li><a href="/policies#returns">Return &amp; Refund Policy</a></li><li><a href="/policies#privacy">Privacy Policy</a></li><li><a href="/policies#terms">Terms &amp; Conditions</a></li></ul>
      </nav>
      <div class="footer__connect">
        <h2>Connect With Us</h2>
        <ul>
          <li><a href="${SITE.instagram}" target="_blank" rel="noopener">${icon('instagram')} Instagram</a></li>
          <li><a href="tel:${SITE.phoneHref}">${icon('phone')} ${SITE.phone}</a></li>
          <li><a href="mailto:${SITE.email}">${icon('mail')} ${SITE.email}</a></li>
          <li><a href="${wa('Hello Daivelle!')}" target="_blank" rel="noopener">${icon('whatsapp')} WhatsApp</a></li>
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© ${YEAR} Daivelle. All Rights Reserved.</span>
      <span>Shop by category: ${Object.entries(CATEGORIES).filter(([k]) => PRODUCTS.some((p) => p.category === k)).map(([k, c]) => `<a href="/shop/${k}">${esc(c.title)}</a>`).join(' · ')}</span>
    </div>
    <div class="footer__giant" aria-hidden="true">DAIVELLE</div>
  </div>
</footer>
<a class="wa-float" href="${wa('Hello Daivelle! I have a question.')}" target="_blank" rel="noopener" aria-label="Chat with Daivelle on WhatsApp">${icon('whatsapp')}</a>`;

function layout({ path, title, description, active = '', body, ld = [], ogImage = '/assets/og-image.jpg', ogType = 'website', preload = '', noindex = false }) {
  const canonical = abs(path);
  const graph = ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : '';
  return minifyHtml(`<!doctype html>
<html lang="en-IN" data-wa="${SITE.whatsapp}">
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
const stockLabel = (p) => (p.stock === 'out' ? ['out', 'Currently sold out'] : p.stock === 'low' ? ['low', 'Only a few left'] : ['in', 'Available']);
const priceHTML = (p) => (p.price ? `<span class="price">${inr(p.price)}${p.compareAt ? `<s>${inr(p.compareAt)}</s>` : ''}</span>` : '<span class="price price--request">Price on request</span>');
const CARD_SIZES = '(min-width: 1200px) 23vw, (min-width: 768px) 31vw, 48vw';

function card(p, i = 0, headingLevel = 3, eagerCount = 0) {
  const eager = i < eagerCount;
  const [sc, st] = stockLabel(p);
  const badge = p.stock === 'out' ? '<span class="card__badge card__badge--out">Sold Out</span>'
    : p.badge ? `<span class="card__badge${p.badge === 'Bestseller' ? ' card__badge--dark' : ''}">${esc(p.badge)}</span>` : '';
  const search = [p.name, CATEGORIES[p.category].title, ...p.colors.map((c) => c.name), ...p.collections.map((c) => COLLECTIONS[c].title), p.fabric].join(' ').toLowerCase();
  const alt = p.images[1] ? pic(p.images[1], { sizes: CARD_SIZES, cls: 'card__img card__img--alt', alt: '' }) : '';
  const h = `h${headingLevel}`;
  return `
<article class="card${eager ? '' : ' reveal'}" style="--i:${i % 4}" data-category="${p.category}" data-collections="${p.collections.join(' ')}" data-sizes="${esc(p.sizes.join('|'))}" data-stock="${p.stock}" data-added="${p.added}" data-pop="${p.popularity}" data-name="${esc(p.name)}" data-search="${esc(search)}">
  <div class="card__media">
    <a href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${pic(p.images[0], { sizes: CARD_SIZES, cls: 'card__img card__img--main', eager, priority: eager && i < 2, alt: `${p.name} — ${CATEGORIES[p.category].title} by Daivelle` })}${alt}</a>
    ${badge}
    <div class="card__actions">
      <a class="card__action" href="${productUrl(p)}" aria-label="View details of ${esc(p.name)}">${icon('eye')}<span class="card__action-label--long">View Details</span><span class="card__action-label--short">View</span></a>
      <a class="card__action" href="${wa(enquiry(p))}" target="_blank" rel="noopener" aria-label="Enquire about ${esc(p.name)} on WhatsApp">${icon('whatsapp')}<span class="card__action-label--long">Enquire</span><span class="card__action-label--short">Ask</span></a>
    </div>
  </div>
  <div class="card__body">
    <span class="card__cat">${esc(CATEGORIES[p.category].title)}</span>
    <${h} class="card__title"><a href="${productUrl(p)}">${esc(p.name)}</a></${h}>
    <div class="card__meta">${priceHTML(p)}<span class="swatches" role="img" aria-label="Colours: ${esc(p.colors.map((c) => c.name).join(', '))}">${p.colors.map((c) => `<span class="swatch" style="background:${c.hex}"></span>`).join('')}</span></div>
    <span class="stock stock--${sc}">${st}</span>
  </div>
</article>`;
}

const crumbsHTML = (items, left = false) => `<ol class="crumbs${left ? ' crumbs--left' : ''}" aria-label="Breadcrumb">${items.map(([n, href], i) => i === items.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${href}">${esc(n)}</a></li>`).join('')}</ol>`;
const arrowLink = (href, text, extra = '') => `<a class="link-arrow" href="${href}"${extra}>${text} ${icon('arrow')}</a>`;
const faqHTML = (items) => `<div class="faq">${items.map(([q, a]) => `<details class="reveal"><summary>${esc(q)}${icon('plus')}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const faqLd = (items) => ({ '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const metaDesc = (t) => (t.length <= 158 ? t : t.slice(0, 155).replace(/\s\S*$/, '') + '…');
const byNewest = (a, b) => b.added.localeCompare(a.added);
const byPop = (a, b) => b.popularity - a.popularity;
const pages = []; // [path, lastmod, images[]]

/* ================================================================ HOME */
{
  const sets = {
    trending: PRODUCTS.filter((p) => p.collections.includes('trending') && p.stock !== 'out').sort(byPop).slice(0, 8),
    new: PRODUCTS.filter((p) => p.collections.includes('new-arrivals')).sort(byNewest).slice(0, 8),
    best: [...PRODUCTS].filter((p) => p.stock !== 'out').sort(byPop).slice(0, 8)
  };
  const spot = PRODUCTS.find((p) => p.id === 'olive-embroidered-kurta-set');
  const heroSizes = '(min-width: 960px) 52vw, 100vw';
  const collCards = Object.entries(COLLECTIONS).map(([k, c], i) => `
    <a class="collection reveal" style="--i:${i}" href="/collections/${k}">
      ${pic(c.image, { sizes: i === 0 ? '(min-width: 1024px) 38vw, 100vw' : i === 3 ? '(min-width: 1024px) 60vw, 50vw' : '(min-width: 1024px) 30vw, 50vw', alt: `${c.title} — Daivelle women’s fashion collection`, style: 'object-position:center 22%' })}
      <div class="collection__body">
        <span class="collection__num">0${i + 1}</span>
        <h3 class="collection__title">${esc(c.title)}</h3>
        <p class="collection__desc">${esc(c.blurb)}</p>
        <span class="link-arrow">Explore Collection ${icon('arrow')}</span>
      </div>
    </a>`).join('');
  const tabs = [['trending', 'Trending'], ['new', 'New Arrivals'], ['best', 'Bestsellers']];
  const insta = ['daivelle-olive-ethnic-set-campaign', 'ivory-chikankari-anarkali-set', 'olive-kurta-floral-embroidery-detail', 'scarlet-belted-midi-dress', 'printed-cotton-kurta-dupatta', 'magenta-gold-silk-saree'];

  const body = `
<section class="hero" aria-labelledby="hero-title">
  <div class="hero__grid">
    <div class="hero__content">
      <span class="eyebrow">Women’s Everyday &amp; Ethnic Fashion</span>
      <h1 class="display" id="hero-title" style="margin-top:1.5rem"><span class="reveal-line"><span>Style That</span></span><span class="reveal-line"><span>Feels Like <em>You.</em></span></span></h1>
      <p class="hero__text">Discover thoughtfully curated styles designed to make every day effortlessly beautiful.</p>
      <div class="hero__ctas">
        <a class="btn btn--primary-hero" href="/shop">Shop the Collection</a>
        <a class="btn btn--secondary-hero" href="/about">Explore Daivelle</a>
      </div>
      <div class="hero__index">
        <div><b>Kurta Sets</b>Everyday ethnic</div><div><b>Sarees</b>Modern heirlooms</div><div><b>Dresses</b>Effortless ease</div>
      </div>
    </div>
    <div class="hero__media">
      ${pic('daivelle-hero-ivory-anarkali', { sizes: heroSizes, cls: 'hero__img', alt: 'Woman in a flowing ivory chikankari anarkali with a sheer gold-edged dupatta — Daivelle, The Everyday Edit', eager: true, priority: true })}
      <a class="hero__caption" href="/products/ivory-chikankari-anarkali-set">
        ${pic('ivory-chikankari-anarkali-set', { sizes: '56px', alt: '' })}
        <span><small>Shop the look</small><strong>Ivory Chikankari Anarkali Set</strong></span>
      </a>
    </div>
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="marquee__track">
  ${[0, 1].map(() => '<div class="marquee__group"><span>Everyday, Elevated</span><i></i><span>Thoughtfully Curated</span><i></i><span>Grace in Every Detail</span><i></i><span>Dress Beautifully, Live Confidently</span><i></i></div>').join('')}
</div></div>

<section class="section" id="collections" aria-labelledby="collections-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div><span class="eyebrow reveal">Featured Collections</span><h2 class="h2 reveal" id="collections-title" style="margin-top:1rem">Curated for the way <em>you</em> live.</h2></div>
      <p class="lede reveal">Four edits, one philosophy — kurta sets, sarees, dresses and essentials that move with you from morning plans to evening moments.</p>
    </div>
    <div class="collections stagger">${collCards}</div>
  </div>
</section>

<section class="section section--sand" aria-labelledby="trending-title" style="padding-top:clamp(3.5rem,7vw,6rem)">
  <div class="container">
    <div class="section-head section-head--split">
      <div><span class="eyebrow reveal">The Edit</span><h2 class="h2 reveal" id="trending-title" style="margin-top:1rem">Trending <em>now</em></h2></div>
      <div class="tabs reveal" role="tablist" aria-label="Featured pieces" data-tabs>
        ${tabs.map(([k, l], i) => `<button class="tab" role="tab" type="button" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${l}</button>`).join('')}
      </div>
    </div>
    ${tabs.map(([k], i) => `<div class="grid grid--4 stagger" role="tabpanel" id="panel-${k}" aria-labelledby="tab-${k}"${i ? ' hidden' : ''}>${sets[k].map((p, j) => card(p, j)).join('')}</div>`).join('')}
    <div class="center mt-3"><a class="btn btn--ghost" href="/shop">View All Pieces</a></div>
  </div>
</section>

<section class="section" aria-labelledby="story-title">
  <div class="container">
    <div class="story">
      <div class="story__media">
        ${pic('daivelle-boutique-rail', { sizes: '(min-width: 960px) 45vw, 100vw', cls: 'story__img-main reveal-img', alt: 'Warm-toned women’s clothing on a boutique rail', style: 'object-position:30% center' })}
        ${pic('olive-kurta-floral-embroidery-detail', { sizes: '(min-width: 960px) 20vw, 1px', cls: 'story__img-inset reveal-img', alt: 'Close-up of rust and ivory floral thread embroidery' })}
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

<section class="section section--beige" aria-labelledby="spot-title">
  <div class="container">
    <div class="spotlight">
      <div class="spotlight__gallery">
        ${pic('olive-embroidered-kurta-set-full-length', { sizes: '(min-width: 960px) 26vw, 56vw', cls: 'spotlight__main reveal-img', alt: 'Daivelle Olive Embroidered Kurta Set with matching palazzo pants, full length', style: 'object-position:center top' })}
        ${pic('olive-kurta-square-neckline-detail', { sizes: '(min-width: 960px) 18vw, 38vw', cls: 'spotlight__detail reveal', alt: 'Stylish square neckline with printed border' })}
        ${pic('olive-kurta-floral-embroidery-detail', { sizes: '(min-width: 960px) 18vw, 38vw', cls: 'spotlight__detail reveal', alt: 'Beautiful floral embroidered work' })}
        ${pic('olive-printed-palazzo-detail', { sizes: '(min-width: 960px) 18vw, 38vw', cls: 'spotlight__detail reveal', alt: 'Matching printed palazzo pants' })}
      </div>
      <div>
        <span class="eyebrow reveal">Just Landed</span>
        <h2 class="h2 reveal" id="spot-title" style="margin:1rem 0 1.25rem">Grace in <em>every detail.</em></h2>
        <p class="lede reveal">The ${esc(spot.name)} — a sleeveless straight kurta with floral thread-work, paired with matching printed palazzo pants. Lightweight, effortless, made for all-day comfort.</p>
        <ul class="spotlight__features">
          <li class="reveal"><span class="num">i.</span><div><b>Stylish Neck Design</b><span>A square neckline framed by a delicate printed border.</span></div></li>
          <li class="reveal"><span class="num">ii.</span><div><b>Beautiful Embroidered Work</b><span>Rust and ivory florals bloom down the front panel.</span></div></li>
          <li class="reveal"><span class="num">iii.</span><div><b>Matching Palazzo Pants</b><span>Olive green · Sizes L, XL, XXL.</span></div></li>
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
      <a class="editorial__panel" href="/collections/contemporary-classics">
        ${pic('aubergine-handloom-border-saree', { sizes: '(min-width: 900px) 56vw, 100vw', alt: 'Woman in an aubergine handloom saree', style: 'object-position:center 20%', attrs: 'data-parallax' })}
        <div class="editorial__text reveal"><span class="eyebrow eyebrow--plain" style="color:var(--beige)">Chapter One</span><h2 style="margin-top:.75rem">Everyday, <em>Elevated.</em></h2><p>Heirloom textures, worn with a modern ease.</p><span class="link-arrow">Shop Classics ${icon('arrow')}</span></div>
      </a>
      <a class="editorial__panel" href="/shop/dresses">
        ${pic('floral-wrap-midi-dress', { sizes: '(min-width: 900px) 40vw, 100vw', alt: 'Ivory floral wrap midi dress in motion', attrs: 'data-parallax' })}
        <div class="editorial__text reveal"><span class="eyebrow eyebrow--plain" style="color:var(--beige)">Chapter Two</span><h2 style="margin-top:.75rem">Effortless Looks. <em>Endless Possibilities.</em></h2><span class="link-arrow">Shop Dresses ${icon('arrow')}</span></div>
      </a>
      <div class="editorial__panel editorial__panel--text">
        <div class="editorial__text reveal"><span class="eyebrow">Chapter Three</span><h2 style="margin-top:1rem">Your Style. <em>Your Story.</em></h2><p>Mix a kurta with denim, a saree with a crisp shirt, a wrap dress with a crochet layer. Daivelle is made to be made yours.</p>${arrowLink('/shop', 'Start Your Edit')}</div>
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

  const hero = IMG['daivelle-hero-ivory-anarkali'];
  writeOut('index.html', layout({
    path: '/', active: 'home',
    title: 'Daivelle — The Everyday Edit | Kurta Sets, Sarees & Dresses',
    description: 'Shop Daivelle — The Everyday Edit: curated women’s fashion in India. Embroidered kurta sets, sarees, dresses and essentials. Order on WhatsApp.',
    preload: `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset('daivelle-hero-ivory-anarkali', 'avif')}" imagesizes="${heroSizes}" fetchpriority="high">`,
    ld: [organization, website, faqLd(FAQS), itemList(sets.trending)],
    body
  }));
  pages.push(['/', TODAY, ['daivelle-hero-ivory-anarkali', 'olive-embroidered-kurta-set-full-length']]);
  void hero;
}

/* ================================================================ SHOP + CATEGORY LISTINGS */
function listingPage({ path, title, h1, lede, description, crumbs, list, intro = '', active = 'shop', preset = {}, related = '' }) {
  const usedCats = Object.entries(CATEGORIES).filter(([k]) => list.some((p) => p.category === k));
  const usedSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'].filter((s) => list.some((p) => p.sizes.includes(s)));
  const usedCols = Object.entries(COLLECTIONS).filter(([k]) => list.some((p) => p.collections.includes(k)));
  const count = (fn) => list.filter(fn).length;
  const body = `
<header class="page-hero container">
  ${crumbsHTML(crumbs)}
  <h1 class="h1">${h1}</h1>
  <p class="lede">${esc(lede)}</p>
  <nav class="cat-links" aria-label="Shop by category">${Object.entries(CATEGORIES).filter(([k]) => PRODUCTS.some((p) => p.category === k)).map(([k, c]) => `<a class="chip${preset.category === k ? ' is-active' : ''}" href="/shop/${k}"${preset.category === k ? ' aria-current="page"' : ''}>${esc(c.title)}</a>`).join('')}</nav>
</header>
<div class="shop-toolbar">
  <div class="container shop-toolbar__inner">
    <button class="filter-toggle" type="button" data-open-filters aria-controls="filters">${icon('filter')} Filter <span class="badge" data-filter-badge hidden>0</span></button>
    <span class="shop-toolbar__count" data-result-count aria-live="polite">${list.length} pieces</span>
    <div class="select"><label for="sort">Sort</label><select id="sort"><option value="latest">Latest</option><option value="popular">Popularity</option><option value="name">Name</option></select></div>
  </div>
</div>
<div class="container shop-layout">
  <aside class="filters" id="filters" aria-label="Product filters">
    <div class="filters__head"><h2>Filter</h2><button class="icon-btn" type="button" aria-label="Close filters" data-close-drawers>${icon('close')}</button></div>
    <form class="filters__body" id="filters-form">
      ${usedCats.length > 1 ? `<fieldset class="filter-group"><legend>Category</legend>${usedCats.map(([k, c]) => `<label class="check"><input type="checkbox" name="category" value="${k}"> ${esc(c.title)} <small>${count((p) => p.category === k)}</small></label>`).join('')}</fieldset>` : ''}
      ${usedCols.length > 1 ? `<fieldset class="filter-group"><legend>Collection</legend>${usedCols.map(([k, c]) => `<label class="check"><input type="checkbox" name="collection" value="${k}"> ${esc(c.title)} <small>${count((p) => p.collections.includes(k))}</small></label>`).join('')}</fieldset>` : ''}
      <fieldset class="filter-group"><legend>Size</legend><div class="size-filter">${usedSizes.map((s) => `<label><input type="checkbox" name="size" value="${esc(s)}"><span>${esc(s)}</span></label>`).join('')}</div></fieldset>
      <fieldset class="filter-group"><legend>Availability</legend><label class="check"><input type="checkbox" name="instock" value="1"> Available now</label></fieldset>
    </form>
    <div class="filters__foot"><button class="btn btn--ghost btn--sm" type="button" data-clear-all>Clear</button><button class="btn btn--sm" type="submit" form="filters-form">Show results</button></div>
  </aside>
  <div>
    <div class="shop-search" id="search">${icon('search')}<label class="sr-only" for="shop-q">Search the collection</label><input id="shop-q" type="search" placeholder="Search kurtas, sarees, dresses…" autocomplete="off"></div>
    <div class="grid" data-shop-grid>${list.map((p, i) => card(p, i, 2, 2)).join('')}</div>
    <div class="empty-state" data-empty hidden><h2>Nothing matches — yet</h2><p>Try removing a filter, or ask us on WhatsApp — new pieces arrive often.</p><button class="btn btn--ghost" type="button" data-clear-all>Clear filters</button></div>
    <p class="sample-note" style="margin-top:3rem">Prices and availability are confirmed personally on WhatsApp. Some pieces are shown with representative styling photography.</p>
  </div>
</div>
${intro ? `<section class="section section--sand" aria-label="About this collection"><div class="container seo-copy">${intro}</div></section>` : ''}
${related}`;
  writeOut(path === '/shop' ? 'shop.html' : path.slice(1) + '.html', layout({
    path, title, description, active, body,
    ld: [breadcrumbs(crumbs.map(([n, h]) => [n, h])), { '@type': 'CollectionPage', name: title, url: abs(path), description, isPartOf: { '@id': SITE.url + '/#website' }, mainEntity: itemList(list) }]
  }));
  pages.push([path, TODAY, list.slice(0, 6).map((p) => p.images[0])]);
}

listingPage({
  path: '/shop', title: 'Shop Women’s Kurta Sets, Sarees & Dresses | Daivelle',
  h1: 'The <em>Collection</em>', lede: 'Thoughtfully curated pieces for every day — from easy essentials to quiet statements.',
  description: 'Browse the full Daivelle collection of women’s kurta sets, kurtas, sarees, dresses, tops and layers. Filter by size and category, then enquire on WhatsApp.',
  crumbs: [['Home', '/'], ['Shop', '/shop']], list: [...PRODUCTS].sort(byNewest),
  intro: `<span class="eyebrow eyebrow--plain">Daivelle · The Everyday Edit</span><h2 class="h3" style="margin:1rem 0">Everyday fashion for women, thoughtfully curated</h2><p>Daivelle brings together embroidered kurta sets with palazzos, printed cotton kurtas, silk and handloom-inspired sarees, wrap and midi dresses and soft everyday layers. Every piece is chosen for comfort, quality fabric and the small details that make getting dressed a pleasure. Found something you love? Message us on WhatsApp with your size and we’ll confirm availability, price and delivery personally.</p>`
});

for (const [k, c] of Object.entries(CATEGORIES)) {
  const list = PRODUCTS.filter((p) => p.category === k).sort(byNewest);
  if (!list.length) continue;
  listingPage({
    path: `/shop/${k}`, title: `${c.plural} for Women | Daivelle — The Everyday Edit`,
    h1: `${esc(c.title)}`, lede: c.blurb,
    description: `${c.blurb} Discover ${c.plural.toLowerCase()} at Daivelle and enquire on WhatsApp for sizes and availability.`.slice(0, 158),
    crumbs: [['Home', '/'], ['Shop', '/shop'], [c.title, `/shop/${k}`]], list, preset: { category: k },
    intro: `<h2 class="h3" style="margin-bottom:1rem">Shop ${esc(c.plural.toLowerCase())} at Daivelle</h2><p>${esc(c.blurb)} Each Daivelle piece is curated for everyday comfort and timeless style. Message us on WhatsApp with the piece and size you like — we confirm availability and delivery personally.</p>`
  });
}

/* ================================================================ COLLECTIONS */
for (const [k, c] of Object.entries(COLLECTIONS)) {
  const list = PRODUCTS.filter((p) => p.collections.includes(k)).sort(k === 'new-arrivals' ? byNewest : byPop);
  listingPage({
    path: `/collections/${k}`, active: k === 'new-arrivals' ? 'new' : 'collections',
    title: `${c.title} — Women’s Fashion Collection | Daivelle`,
    h1: esc(c.title), lede: c.blurb, description: c.intro.slice(0, 158),
    crumbs: [['Home', '/'], ['Collections', '/#collections'], [c.title, `/collections/${k}`]], list,
    intro: `<h2 class="h3" style="margin-bottom:1rem">About ${esc(c.title)}</h2><p>${esc(c.intro)}</p><p>${Object.entries(COLLECTIONS).filter(([x]) => x !== k).map(([x, o]) => `<a class="link-underline" href="/collections/${x}">${esc(o.title)}</a>`).join(' · ')}</p>`
  });
}

/* ================================================================ PRODUCTS */
for (const p of PRODUCTS) {
  const [sc, st] = stockLabel(p);
  const cat = CATEGORIES[p.category];
  const out = p.stock === 'out';
  const firstSize = p.sizes.length === 1 ? p.sizes[0] : '';
  const related = PRODUCTS.filter((x) => x.id !== p.id)
    .map((x) => ({ x, s: (x.category === p.category ? 3 : 0) + x.collections.filter((c) => p.collections.includes(c)).length }))
    .sort((a, b) => b.s - a.s || b.x.popularity - a.x.popularity).slice(0, 4).map((r) => r.x);
  const main = p.images[0];
  const gallerySizes = '(min-width: 960px) 48vw, 100vw';
  const sizeRows = [['XS', 32, 26, 35], ['S', 34, 28, 37], ['M', 36, 30, 39], ['L', 38, 32, 41], ['XL', 40, 34, 43], ['XXL', 42, 36, 45]].filter((r) => p.sizes.includes(r[0]));
  const crumbs = [['Home', '/'], ['Shop', '/shop'], [cat.title, `/shop/${p.category}`], [p.name, productUrl(p)]];
  const body = `
<div class="container">
  <section class="pdp" data-pdp data-name="${esc(p.name)}" data-color="${esc(p.colors[0].name)}" data-size="${esc(firstSize)}" aria-label="Product details">
    <div class="gallery">
      ${p.images.length > 1 ? `<div class="gallery__thumbs" aria-label="Product images">${p.images.map((n, i) => `<button class="gallery__thumb" type="button" aria-current="${i === 0}" aria-label="Show image ${i + 1} of ${p.images.length}" data-thumb data-avif="${srcset(n, 'avif')}" data-webp="${srcset(n, 'webp')}" data-src="${fallback(n)}" data-alt="${esc(p.name)} — view ${i + 1}">${pic(n, { sizes: '88px', alt: '' })}</button>`).join('')}</div>` : ''}
      <div class="gallery__main" data-zoom>
        ${pic(main, { sizes: gallerySizes, alt: `${p.name} by Daivelle`, eager: true, priority: true, attrs: 'data-main-img' })}
        ${p.images.length > 1 ? `<button class="gallery__nav gallery__nav--prev" type="button" aria-label="Previous image" data-gal-step="-1">${icon('arrow')}</button><button class="gallery__nav gallery__nav--next" type="button" aria-label="Next image" data-gal-step="1">${icon('arrow')}</button>` : ''}
      </div>
    </div>
    <div class="pdp__info">
      ${crumbsHTML(crumbs.slice(0, 3), true)}
      ${out ? '<span class="pdp__badge">Sold Out</span>' : p.badge ? `<span class="pdp__badge">${esc(p.badge)}</span>` : ''}
      <h1 class="pdp__title">${esc(p.name)}</h1>
      <div class="pdp__price">${priceHTML(p)}<span class="stock stock--${sc}" style="width:100%">${st}</span></div>
      <p class="pdp__desc">${esc(p.description)}</p>
      <div class="opt">
        <div class="opt__label">Colour <span data-color-name>${esc(p.colors[0].name)}</span></div>
        <div class="color-opts" role="radiogroup" aria-label="Colour">${p.colors.map((c, i) => `<button type="button" class="color-opt" role="radio" aria-checked="${i === 0}" aria-label="${esc(c.name)}" data-color="${esc(c.name)}"><span style="background:${c.hex}"></span></button>`).join('')}</div>
      </div>
      <div class="opt">
        <div class="opt__label">Size <span>Select to include in your enquiry</span></div>
        <div class="size-opts" role="radiogroup" aria-label="Size">${p.sizes.map((s) => `<button type="button" class="size-opt" role="radio" aria-checked="${s === firstSize}" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      </div>
      <div class="pdp__enquire">
        <a class="btn btn--block btn--wa" href="${wa(enquiry(p))}" target="_blank" rel="noopener" data-enquire>${icon('whatsapp')} ${out ? 'Ask About Restock' : 'Enquire on WhatsApp'}</a>
        <a class="btn btn--ghost btn--block" href="${SITE.instagram}" target="_blank" rel="noopener">${icon('instagram')} Message on Instagram</a>
      </div>
      <p class="pdp__note">We confirm availability, price and delivery with you personally before you pay.</p>
      <div class="accordion">
        <details class="faq-item accordion__item" open><summary class="accordion__btn">Product Details ${icon('plus')}</summary><div class="inner" style="padding-bottom:1.25rem;color:var(--muted)"><ul class="detail-list">${p.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div></details>
        <details class="accordion__item"><summary class="accordion__btn">Fabric &amp; Care ${icon('plus')}</summary><div class="inner" style="padding-bottom:1.25rem;color:var(--muted)"><p><strong>Fabric:</strong> ${esc(p.fabric)}</p><p>${esc(p.care)}</p></div></details>
        ${sizeRows.length ? `<details class="accordion__item"><summary class="accordion__btn">Size Guide ${icon('plus')}</summary><div class="inner" style="padding-bottom:1.25rem;color:var(--muted)"><table class="table size-table"><caption class="sr-only">Body measurements in inches</caption><thead><tr><th scope="col">Size</th><th scope="col">Bust</th><th scope="col">Waist</th><th scope="col">Hip</th></tr></thead><tbody>${sizeRows.map((r) => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table><p style="font-size:.8rem;margin-top:.75rem">Body measurements in inches (indicative). Between sizes? Message us and we’ll help.</p></div></details>` : ''}
        <details class="accordion__item"><summary class="accordion__btn">Delivery &amp; Returns ${icon('plus')}</summary><div class="inner" style="padding-bottom:1.25rem;color:var(--muted)"><p>Orders are confirmed personally over WhatsApp or phone. We share final price, delivery charges and timelines for your pin code before you pay.</p><p>See our <a class="link-underline" href="/policies#shipping">Shipping Policy</a> and <a class="link-underline" href="/policies#returns">Return &amp; Refund Policy</a>.</p></div></details>
      </div>
    </div>
  </section>
</div>
<section class="section section--sand" aria-labelledby="related-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div><span class="eyebrow">Complete the Look</span><h2 class="h2" id="related-title" style="margin-top:1rem">You may <em>also love</em></h2></div>
      ${arrowLink(`/shop/${p.category}`, `More ${esc(cat.plural)}`)}
    </div>
    <div class="grid grid--4 stagger">${related.map((x, i) => card(x, i)).join('')}</div>
  </div>
</section>`;
  const title = `${p.name} — ${p.colors[0].name} ${cat.title.replace(/s$/, '')} | Daivelle`;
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
  title: 'About Daivelle — The Everyday Edit | Our Story & Philosophy',
  description: 'Discover Daivelle’s story: thoughtfully curated everyday and ethnic fashion for women who value simplicity, comfort, confidence and timeless elegance.',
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
    <p class="big reveal">We believe the most beautiful wardrobe is the one you <em>actually live in</em> — pieces that feel effortless on a Tuesday morning and just as right at a Saturday celebration.</p>
  </div>
</section>
<section class="section section--sand" aria-labelledby="story-h">
  <div class="container"><div class="split">
    <div class="split__media">${pic('daivelle-boutique-rail', { sizes: '(min-width: 900px) 45vw, 100vw', cls: 'reveal-img', alt: 'Women’s clothing in warm tones on a boutique rail', style: 'object-position:30% center' })}</div>
    <div class="split__body">
      <span class="eyebrow reveal">Our Story</span>
      <h2 class="h2 reveal" id="story-h" style="margin:1rem 0 1.5rem">The Art of <em>Everyday</em> Dressing.</h2>
      <p class="reveal">At Daivelle, we believe style should feel effortless. Our collections are thoughtfully curated for women who appreciate simplicity, confidence, and timeless elegance.</p>
      <p class="reveal">Daivelle — The Everyday Edit — began with a simple question: why should feeling beautiful be saved for special occasions? We set out to curate pieces that bring a little grace to ordinary days: an embroidered kurta set for the office, a soft saree for a family lunch, an easy dress for the weekend.</p>
      <p class="reveal">From everyday essentials to statement pieces, discover fashion that fits beautifully into your everyday life.</p>
    </div>
  </div></div>
</section>
<section class="section" aria-labelledby="pillars-h">
  <div class="container">
    <div class="section-head section-head--center"><span class="eyebrow eyebrow--plain reveal">Our Approach</span><h2 class="h2 reveal" id="pillars-h">Three things we <em>never</em> compromise on.</h2></div>
    <div class="pillars stagger">
      <div class="pillar reveal" style="--i:0"><span class="pillar__num">01</span><h3>Thoughtful Curation</h3><p>We edit, so you don’t have to. Every piece is chosen for its fabric, its fit and how easily it becomes part of your life.</p></div>
      <div class="pillar reveal" style="--i:1"><span class="pillar__num">02</span><h3>Comfort, Always</h3><p>Lightweight, breathable fabrics and easy silhouettes — because true elegance begins with feeling at ease.</p></div>
      <div class="pillar reveal" style="--i:2"><span class="pillar__num">03</span><h3>Grace in Detail</h3><p>A considered neckline, a hand-finished border, a bloom of embroidery. Small details that make a piece feel special.</p></div>
    </div>
  </div>
</section>
<section class="section section--beige" aria-labelledby="vision-h">
  <div class="container"><div class="split split--rev">
    <div class="split__media">${pic('olive-embroidered-kurta-set', { sizes: '(min-width: 900px) 45vw, 100vw', cls: 'reveal-img', alt: 'The Daivelle Olive Embroidered Kurta Set' })}</div>
    <div class="split__body">
      <span class="eyebrow reveal">Our Vision</span>
      <h2 class="h2 reveal" id="vision-h" style="margin:1rem 0 1.5rem">Timeless, <em>wearable,</em> yours.</h2>
      <p class="reveal">We imagine a wardrobe built slowly and lovingly — fewer, better pieces that blend Indian craft with contemporary ease, and that you return to season after season.</p>
      <p class="reveal">As Daivelle grows, our promise stays the same: thoughtful design, honest service, and clothes that make you feel like the best version of yourself — every single day.</p>
      <a class="btn reveal mt-2" href="/shop">Explore the Collection</a>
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
pages.push(['/about', TODAY, ['daivelle-boutique-rail']]);

/* ================================================================ CONTACT */
const contactCard = (href, ic, label, value, ext) => `<a class="contact-card reveal" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="contact-card__icon">${icon(ic)}</span><span><small>${label}</small><strong>${value}</strong></span>${icon('arrow', 'icon--arrow')}</a>`;
writeOut('contact.html', layout({
  path: '/contact', active: 'contact',
  title: 'Contact Daivelle — WhatsApp, Phone, Email & Instagram',
  description: 'Contact Daivelle on WhatsApp or call +91 78744 64819, email us or message us on Instagram for sizing, styling and orders.',
  ld: [{ '@type': 'ContactPage', name: 'Contact Daivelle', url: abs('/contact'), about: { '@id': ORG_ID } }, breadcrumbs([['Home', '/'], ['Contact', '/contact']]), organization],
  body: `
<header class="page-hero container">
  ${crumbsHTML([['Home', '/'], ['Contact', '/contact']])}
  <h1 class="h1">Let’s <em>talk.</em></h1>
  <p class="lede">Questions about sizing, styling or an order? We’d love to hear from you — the quickest way to reach us is WhatsApp.</p>
</header>
<div class="container contact">
  <div>
    <div class="contact-cards">
      ${contactCard(wa('Hello Daivelle!'), 'whatsapp', 'WhatsApp', 'Chat with us', true)}
      ${contactCard(`tel:${SITE.phoneHref}`, 'phone', 'Phone', SITE.phone)}
      ${contactCard(`mailto:${SITE.email}`, 'mail', 'Email', SITE.email)}
      ${contactCard(SITE.instagram, 'instagram', 'Instagram', SITE.instagramHandle, true)}
    </div>
    ${pic('olive-kurta-floral-embroidery-detail', { sizes: '(min-width: 960px) 40vw, 100vw', cls: 'reveal-img', alt: 'Floral embroidery detail on a Daivelle kurta', style: 'margin-top:1rem;aspect-ratio:16/9;object-fit:cover;width:100%;height:auto' })}
  </div>
  <form class="form reveal" id="contact-form" data-email="${SITE.email}" novalidate>
    <h2>Send a <em style="color:var(--cocoa)">message</em></h2>
    <p>Fill in the form and send it by email or WhatsApp — whichever you prefer.</p>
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
  <nav class="policy-nav" aria-label="Policies"><a class="chip" href="#shipping">Shipping</a><a class="chip" href="#returns">Returns &amp; Refunds</a><a class="chip" href="#privacy">Privacy</a><a class="chip" href="#terms">Terms</a></nav>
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
  body: `<section class="page-hero container" style="padding-bottom:var(--section)"><span class="eyebrow eyebrow--plain">Error 404</span><h1 class="h1">This page has <em>stepped out.</em></h1><p class="lede">The page you’re looking for doesn’t exist or has moved.</p><div class="hero__ctas" style="justify-content:center;margin-top:2rem"><a class="btn" href="/shop">Shop the Collection</a><a class="btn btn--ghost" href="/">Back to Home</a></div></section>`
}));

/* ================================================================ SEO files */
writeOut('robots.txt', `User-agent: *\nAllow: /\nDisallow: /404\n\nSitemap: ${abs('/sitemap.xml')}\n`);
writeOut('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(([path, lastmod, imgs]) => `  <url>
    <loc>${abs(path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${path === '/' || path.startsWith('/collections') || path.startsWith('/shop') ? 'weekly' : 'monthly'}</changefreq>
    <priority>${path === '/' ? '1.0' : path.startsWith('/products') ? '0.8' : path.startsWith('/collections') || path.startsWith('/shop') ? '0.9' : '0.6'}</priority>
${[...new Set(imgs)].map((n) => `    <image:image><image:loc>${abs(largest(n))}</image:loc></image:image>`).join('\n')}
  </url>`).join('\n')}
</urlset>
`);
writeOut('site.webmanifest', JSON.stringify({
  name: 'Daivelle — The Everyday Edit', short_name: 'Daivelle', start_url: '/', display: 'standalone',
  background_color: '#F8F5F0', theme_color: '#F8F5F0', lang: 'en-IN',
  icons: [{ src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }]
}, null, 2));

/* ================================================================ precompress */
function walk(dir) { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); }
let total = 0, files = 0;
for (const f of walk(OUT)) {
  if (!['.html', '.js', '.css', '.xml', '.txt', '.webmanifest', '.svg', '.json'].includes(extname(f))) continue;
  const buf = readFileSync(f);
  if (buf.length < 512) continue;
  writeFileSync(f + '.gz', gzipSync(buf, { level: zc.Z_BEST_COMPRESSION }));
  total += buf.length; files++;
}
const home = readFileSync(join(OUT, 'index.html'));
console.log(`Built ${pages.length} pages → dist/ (${files} text files precompressed). Home: ${(home.length / 1024).toFixed(1)} KB, ${(gzipSync(home).length / 1024).toFixed(1)} KB gzip. JS: ${(JS.length / 1024).toFixed(1)} KB.`);
