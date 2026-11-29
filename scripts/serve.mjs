#!/usr/bin/env node
// Local preview of ./dist with the same clean-URL rules as nginx (try_files $uri $uri.html $uri/).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
const ROOT = join(import.meta.dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const tryFile = async (p) => { try { return (await stat(p)).isFile() ? p : null; } catch { return null; } };
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const base = join(ROOT, path);
  const file = (await tryFile(base)) || (await tryFile(base + '.html')) || (await tryFile(join(base, 'index.html')));
  if (!file) { res.writeHead(404, { 'content-type': TYPES['.html'] }); return res.end(await readFile(join(ROOT, '404.html'))); }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(PORT, () => console.log(`Preview → http://localhost:${PORT}`));
