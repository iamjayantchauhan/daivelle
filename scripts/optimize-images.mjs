#!/usr/bin/env node
/**
 * Generates responsive AVIF + WebP images from the originals in /images.
 * Run locally (macOS) whenever source images change:  node scripts/optimize-images.mjs
 * Requires: sips (macOS), cwebp, avifenc  (brew install webp libavif)
 *
 * Output: src/assets/img/<name>-<width>.{avif,webp} + src/assets/img/manifest.json
 * The manifest (intrinsic size + generated widths) is committed and read by build.mjs,
 * so CI never needs image tooling.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'src/assets/img');
const tmp = mkdtempSync(join(tmpdir(), 'daivelle-img-'));

// name -> [source, widths]
const CARD = [400, 700, 1000];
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
  'rose-pink-brocade-suit': ['images/products/rose-brocade-suit.jpg', CARD]
};

const dims = (f) => {
  const o = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', f]).toString();
  return [Number(/pixelWidth: (\d+)/.exec(o)[1]), Number(/pixelHeight: (\d+)/.exec(o)[1])];
};

if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });
const manifest = {};

for (const [name, [src, widths]] of Object.entries(IMAGES)) {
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
execFileSync('sips', ['-s', 'format', 'png', join(root, 'images/site/monogram.png'), '--out', join(out, 'daivelle-monogram.png')], { stdio: 'ignore' });
execFileSync('cwebp', ['-quiet', '-q', '90', join(root, 'images/site/monogram.png'), '-o', join(out, 'daivelle-monogram.webp')]);

writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
rmSync(tmp, { recursive: true });
console.log('Done →', out);
