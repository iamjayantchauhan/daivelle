#!/usr/bin/env node
/**
 * Generates responsive AVIF + WebP images from the originals in /images.
 * Run locally (macOS) whenever source images change:  node scripts/optimize-images.mjs
 * Only some images:  node scripts/optimize-images.mjs <name> [<name>…]  (keeps everything else)
 * Requires: sips (macOS), cwebp, avifenc  (brew install webp libavif)
 *
 * Output: src/assets/img/<name>-<width>.{avif,webp} + src/assets/img/manifest.json
 * The manifest (intrinsic size + generated widths) is committed and read by build.mjs,
 * so CI never needs image tooling.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'src/assets/img');
const tmp = mkdtempSync(join(tmpdir(), 'daivelle-img-'));

// name -> [source, widths]
const CARD = [400, 700, 1000];
const PORTRAIT = [400, 586];
const DETAIL = [160, 304];
const WIDE_TALL = [400, 700, 1000, 1400];
const IMAGES = {
  'daivelle-hero-ivory-anarkali': ['images/site/hero.jpg', [480, 800, 1200, 1600]],
  'ivory-chikankari-anarkali-set': ['images/products/ivory-anarkali.jpg', CARD],
  'printed-cotton-kurta-dupatta': ['images/products/printed-kurta.jpg', CARD],
  'lilac-floral-kurta-set': ['images/products/lilac-floral-kurta-set.jpg', CARD],
  'wine-brocade-kurta-set': ['images/products/wine-brocade-kurta-set.jpg', CARD],
  'red-gold-bridal-lehenga': ['images/products/red-gold-bridal-lehenga.jpg', CARD],
  'marigold-lehenga-dupatta': ['images/products/marigold-lehenga.jpg', CARD],
  'blush-pink-embroidered-suit': ['images/products/blush-embroidered-suit.jpg', WIDE_TALL],
  'sage-floral-anarkali-kurta-set': ['images/products/sage-anarkali-set-1.jpg', WIDE_TALL],
  'sage-floral-anarkali-kurta-set-garden': ['images/products/sage-anarkali-set-2.jpg', CARD],
  'rose-pink-brocade-suit': ['images/products/rose-brocade-suit.jpg', CARD],
  // Daivelle's own product photography
  'green-bandhani-kurta-set': ['images/products/images00001.jpeg', CARD],
  'navy-printed-kurta-set-mustard-dupatta-photo': ['images/products/images00002.jpeg', CARD],
  'berry-thread-work-kurta-set': ['images/products/images00003.jpeg', CARD],
  'teal-mandala-print-kurta-set': ['images/products/images00004.jpeg', CARD],
  'mehendi-green-printed-kurta-set': ['images/products/images00005.jpeg', CARD],
  'black-elephant-print-kurta-palazzo-set': ['images/products/images00006.jpeg', CARD],
  'olive-embroidered-kurta-palazzo-set': ['images/products/images00007.jpeg', CARD],
  'purple-printed-kurta-set-tie-dye-dupatta': ['images/products/images00009.jpeg', CARD],
  'lime-embroidered-yoke-kurta-set': ['images/products/images00010.jpeg', CARD],
  'olive-floral-butta-kurta-set': ['images/products/images00011.jpeg', CARD],
  'navy-printed-kurta-set-mustard-dupatta': ['images/products/images00012.jpeg', CARD],
  'maroon-printed-kurta-set-mustard-dupatta': ['images/products/images00013.jpeg', CARD],
  'embroidered-kurta-palazzo-coord-set': ['images/products/images00014.jpeg', CARD],
  'olive-embroidered-short-kurta-set': ['images/products/images_00001.jpeg', CARD],
  'plum-short-kurta-printed-pants-set': ['images/products/images_00002.jpeg', CARD],
  'red-embroidered-short-kurti': ['images/products/images_00003.jpeg', CARD],
  'purple-embroidered-short-kurti': ['images/products/images_00004.jpeg', CARD],
  // New arrivals: full poster, text-free portrait crop and round fabric close-up
  'olive-embroidered-palazzo-set-dupatta': ['images/products/olive-embroidered-palazzo-set-dupatta.jpeg', CARD],
  'olive-embroidered-palazzo-set-dupatta-portrait': ['images/products/olive-embroidered-palazzo-set-dupatta-portrait.jpg', PORTRAIT],
  'olive-embroidered-palazzo-set-dupatta-detail': ['images/products/olive-embroidered-palazzo-set-dupatta-detail.jpg', DETAIL],
  'emerald-bandhani-kurta-set-dupatta': ['images/products/emerald-bandhani-kurta-set-dupatta.jpeg', CARD],
  'emerald-bandhani-kurta-set-dupatta-portrait': ['images/products/emerald-bandhani-kurta-set-dupatta-portrait.jpg', PORTRAIT],
  'emerald-bandhani-kurta-set-dupatta-detail': ['images/products/emerald-bandhani-kurta-set-dupatta-detail.jpg', DETAIL]
};

const dims = (f) => {
  const o = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', f]).toString();
  return [Number(/pixelWidth: (\d+)/.exec(o)[1]), Number(/pixelHeight: (\d+)/.exec(o)[1])];
};

const only = process.argv.slice(2);
const unknown = only.filter((n) => !IMAGES[n]);
if (unknown.length) { console.error('Unknown image(s): ' + unknown.join(', ')); process.exit(1); }
if (!only.length && existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });
const manifest = only.length ? JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')) : {};

for (const [name, [src, widths]] of Object.entries(IMAGES)) {
  if (only.length && !only.includes(name)) continue;
  const file = join(root, src);
  const [w, h] = dims(file);
  const ws = [...new Set(widths.map((x) => Math.min(x, w)))];
  for (const width of ws) {
    const resized = join(tmp, `${name}-${width}.png`);
    execFileSync('sips', ['-s', 'format', 'png', '--resampleWidth', String(width), file, '--out', resized], { stdio: 'ignore' });
    execFileSync('cwebp', ['-quiet', '-q', '74', '-m', '6', '-af', resized, '-o', join(out, `${name}-${width}.webp`)]);
    execFileSync('avifenc', ['-q', '58', '-s', '4', '-j', 'all', resized, join(out, `${name}-${width}.avif`)], { stdio: 'ignore' });
  }
  manifest[name] = { w, h, widths: ws };
  process.stdout.write(`✓ ${name} (${ws.join(', ')})\n`);
}

// Static brand files
if (!only.length) {
  execFileSync('sips', ['-s', 'format', 'png', join(root, 'images/site/monogram.png'), '--out', join(out, 'daivelle-monogram.png')], { stdio: 'ignore' });
  execFileSync('cwebp', ['-quiet', '-q', '90', join(root, 'images/site/monogram.png'), '-o', join(out, 'daivelle-monogram.webp')]);
}

writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
rmSync(tmp, { recursive: true });
console.log('Done →', out);
