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
const WIDE = [640, 1000, 1400];
const IMAGES = {
  'daivelle-hero-ivory-anarkali': ['images/site/hero.jpg', [480, 800, 1200, 1600]],
  'daivelle-boutique-rail': ['images/site/atelier-rack.jpg', WIDE],
  'daivelle-everyday-knits': ['images/site/knits.jpg', [400, 700, 1000]],
  'daivelle-everyday-essentials': ['images/site/essentials-rack.jpg', [400, 700, 1000]],
  'daivelle-olive-ethnic-set-campaign': ['images/site/olive-set-campaign-original.jpg', [400, 700, 1100]],
  'olive-embroidered-kurta-set': ['images/products/olive-set-1.jpg', [400, 480]],
  'olive-embroidered-kurta-set-full-length': ['images/products/olive-set-2.jpg', [300, 440]],
  'olive-kurta-floral-embroidery-detail': ['images/products/olive-set-3.jpg', [300, 600]],
  'olive-kurta-square-neckline-detail': ['images/products/olive-set-4.jpg', [300, 600]],
  'olive-printed-palazzo-detail': ['images/products/olive-set-5.jpg', [300, 600]],
  'ivory-chikankari-anarkali-set': ['images/products/ivory-anarkali.jpg', CARD],
  'printed-cotton-kurta-dupatta': ['images/products/printed-kurta.jpg', CARD],
  'magenta-gold-silk-saree': ['images/products/silk-saree.jpg', CARD],
  'aubergine-handloom-border-saree': ['images/products/border-saree.jpg', CARD],
  'crochet-fringe-cover-up': ['images/products/crochet-cover.jpg', CARD],
  'blush-tailored-joggers': ['images/products/blush-trousers.jpg', CARD],
  'floral-wrap-midi-dress': ['images/products/floral-wrap.jpg', CARD],
  'stone-grey-shift-dress': ['images/products/grey-shift.jpg', CARD],
  'ruby-flared-maxi-dress': ['images/products/ruby-maxi.jpg', CARD],
  'plum-off-shoulder-dress': ['images/products/plum-dress.jpg', CARD],
  'scarlet-belted-midi-dress': ['images/products/red-midi.jpg', CARD],
  'blush-ruffle-sleeve-blouse': ['images/products/blush-blouse.jpg', CARD]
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
