import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://sumberberkahbatualam.lulusinkuy.com';
const publicDir = path.join(root, 'public');

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? htmlFiles(file) : entry.name.endsWith('.html') ? [file] : [];
  }));
  return groups.flat();
}

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g)].map(([, key, value]) => [key.toLowerCase(), value]));
}

const pages = [path.join(root, 'index.html'), ...await htmlFiles(path.join(publicDir, 'artikel')), ...await htmlFiles(path.join(publicDir, 'koleksi'))];
const urls = new Set();
for (const file of pages) {
  const html = await readFile(file, 'utf8');
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attributes(tag));
  if (metas.some(meta => /^(robots|googlebot)$/i.test(meta.name ?? '') && /\b(noindex|none)\b/i.test(meta.content ?? ''))) continue;
  if (metas.some(meta => /^refresh$/i.test(meta['http-equiv'] ?? ''))) continue;
  const canonical = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => attributes(tag)).find(link => link.rel?.toLowerCase() === 'canonical')?.href;
  if (!canonical) throw new Error(`Canonical URL belum diisi: ${path.relative(root, file)}`);
  const expectedPath = file === path.join(root, 'index.html') ? '/' : '/' + path.relative(publicDir, file).split(path.sep).join('/').replace(/index\.html$/, '');
  const url = new URL(canonical);
  if (url.origin !== origin || decodeURI(url.pathname) !== expectedPath || url.search || url.hash) {
    throw new Error(`Canonical URL tidak sesuai halaman: ${path.relative(root, file)}`);
  }
  urls.add(url.href);
}
const escapeXml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + [...urls].sort().map(url => `  <url><loc>${escapeXml(url)}</loc></url>\n`).join('') + '</urlset>\n';
await writeFile(path.join(publicDir, 'sitemap.xml'), xml);
console.log(`Sitemap diperbarui: ${urls.size} halaman yang boleh diindeks.`);
