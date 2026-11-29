#!/usr/bin/env node
/**
 * Post-build checks that guard SEO and quality. Fails CI on any problem.
 *  - every internal href/src/srcset resolves to a file in dist/
 *  - each page has exactly one <h1>, a canonical URL, a title (≤ 70) and description (70 to 165)
 *  - no em dashes anywhere in the published text (brand style)
 *  - every <img> has an alt attribute and explicit width/height (no layout shift)
 *  - all JSON-LD blocks parse
 *  - sitemap URLs all exist
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const resolves = (u) => {
  const clean = u.split('#')[0].split('?')[0];
  if (clean === '/' || clean === '') return true;
  const p = join(DIST, clean);
  return (existsSync(p) && statSync(p).isFile()) || existsSync(p + '.html');
};

const errors = [];
const pages = walk(DIST).filter((f) => f.endsWith('.html'));
for (const file of pages) {
  const rel = file.slice(DIST.length);
  const html = readFileSync(file, 'utf8');
  for (const [, u] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) if (!resolves(u)) errors.push(`${rel}: broken link ${u}`);
  for (const [, set] of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const part of set.split(',')) { const u = part.trim().split(' ')[0]; if (u.startsWith('/') && !resolves(u)) errors.push(`${rel}: broken image ${u}`); }
  }
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) errors.push(`${rel}: ${h1} <h1> elements`);
  const decode = (t) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const title = decode((html.match(/<title>(.*?)<\/title>/) || [])[1] || '');
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  if (!title || title.length > 70) errors.push(`${rel}: title length ${title.length}`);
  if (!rel.endsWith('404.html') && (desc.length < 70 || desc.length > 165)) errors.push(`${rel}: description length ${desc.length}`);
  if (!/<link rel="canonical" href="https:\/\/daivelle\.com/.test(html)) errors.push(`${rel}: missing canonical`);
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt="/.test(tag)) errors.push(`${rel}: <img> without alt`);
    if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) errors.push(`${rel}: <img> without width/height`);
  }
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch (e) { errors.push(`${rel}: invalid JSON-LD (${e.message})`); }
  }
}
// Brand style: no em dashes in anything we publish
for (const file of walk(DIST).filter((f) => /\.(html|xml|txt|webmanifest|js)$/.test(f))) {
  if (/\u2014|&mdash;|&#8212;/.test(readFileSync(file, 'utf8'))) errors.push(`${file.slice(DIST.length)}: contains an em dash`);
}
const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
for (const [, loc] of sitemap.matchAll(/<loc>https:\/\/daivelle\.com([^<]*)<\/loc>/g)) if (!resolves(loc)) errors.push(`sitemap: ${loc} missing`);

if (errors.length) { console.error(`✗ ${errors.length} problem(s):\n  ` + errors.join('\n  ')); process.exit(1); }
console.log(`✓ ${pages.length} pages verified — links, headings, metadata, images and structured data OK.`);
