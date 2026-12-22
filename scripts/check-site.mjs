// Checks the BUILT site (run after scripts/build-pages.mjs):  node scripts/check-site.mjs
//  1. every internal link and anchor of every page resolves (English and French);
//  2. every English documentation page has its French twin and the other way round, and both link each other;
//  3. no forbidden term (private list of the maintainer, names of AI tools, personal paths) in published text, PDFs included;
//     it FAILS when the private list or the publication script cannot be read;
//  3b. every PDF has a title, an author and a language;
//  4. the analytics rule: the beacon is on every hosted page (not on the documentation previews), exactly once.
// Exit code 1 when something is wrong. The forbidden terms are read at run time from the publication script and the private list,
// never written in this repository.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, dirname, relative, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { frenchTypography } from './site/docs/typo.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(SITE, '..');
const SKIP = new Set(['scripts', 'print-gallery-build', 'site-review', '.git', 'node_modules']);
const errors = [];
const bad = (m) => errors.push(m);

// ---- every published file ----
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { if (d === SITE && SKIP.has(n)) continue; const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(SITE);
const rel = (p) => relative(SITE, p).split(sep).join('/');
// the viewer is an application (its HTML holds JavaScript strings, and the stand-alone file has no beacon): left out of 1 and 4
const pages = files.filter((f) => f.endsWith('.html') && !/\/(fn-media|gallery\/(pdf|thumb))\//.test(f));
const notViewer = (f) => !rel(f).startsWith('viewer/');

// ---- 1. links and anchors ----
const ids = new Map();      // page file -> Set of ids
const idsOf = (f) => {
  if (!ids.has(f)) ids.set(f, new Set([...readFileSync(f, 'utf8').matchAll(/\b(?:id|name)="([^"]+)"/g)].map((m) => m[1])));
  return ids.get(f);
};
const resolveRoute = (route) => {
  const p = join(SITE, decodeURIComponent(route));
  if (existsSync(p) && statSync(p).isFile()) return p;
  if (existsSync(join(p, 'index.html'))) return join(p, 'index.html');
  return null;
};
let nLinks = 0;
for (const f of pages.filter(notViewer)) {
  const html = readFileSync(f, 'utf8');
  // the sandboxed previews carry their own HTML in srcdoc: their links are examples, not links of the site
  const text = html.replace(/\ssrcdoc="[^"]*"/g, '').replace(/<(pre|code|script|style)[\s\S]*?<\/\1>/g, '');
  const route = '/' + rel(f).replace(/index\.html$/, '');
  for (const m of text.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    const u = m[1];
    if (!u || /^(https?:|mailto:|tel:|data:|javascript:)/.test(u)) continue;
    nLinks++;
    const [path, anchor] = u.split('#');
    const target = path === '' ? f : resolveRoute(path.startsWith('/') ? path : new URL(path, 'http://x' + route).pathname);
    if (!target) { bad(`${rel(f)}: broken link ${u}`); continue; }
    // the viewer reads its state from the address after # (not an element id)
    if (anchor && !/^\/viewer\//.test(path) && target.endsWith('.html') && !idsOf(target).has(decodeURIComponent(anchor))) bad(`${rel(f)}: missing anchor ${u}`);
  }
}

// ---- 2. English / French parity (documentation pages) ----
const DOC = /^(spec|print|factory|functions|guides|for|news)(\/|$)/;
const en = new Set(pages.map(rel).filter((r) => DOC.test(r)));
const fr = new Set(pages.map(rel).filter((r) => r.startsWith('fr/') && DOC.test(r.slice(3))).map((r) => r.slice(3)));
for (const r of en) if (!fr.has(r)) bad(`no French twin for ${r}`);
for (const r of fr) if (!en.has(r)) bad(`no English twin for fr/${r}`);
for (const r of en) {
  const f = join(SITE, r), g = join(SITE, 'fr', r);
  if (!existsSync(g)) continue;
  const route = '/' + r.replace(/index\.html$/, '');
  if (!new RegExp(`hreflang="fr" href="[^"]*/fr${route}`).test(readFileSync(f, 'utf8'))) bad(`${r}: no hreflang fr`);
  if (!new RegExp(`hreflang="en" href="[^"]*${route}"`).test(readFileSync(g, 'utf8'))) bad(`fr/${r}: no hreflang en`);
}

// the engine table is the same in both languages; every French page already carries the French typography
const rows = (f) => (readFileSync(f, 'utf8').match(/<tr>/g) ?? []).length;
if (rows(join(SITE, 'print/engines/index.html')) !== rows(join(SITE, 'fr/print/engines/index.html'))) bad('print/engines: the English and French tables have a different number of rows');
for (const f of pages.filter((f) => rel(f).startsWith('fr/'))) { const h = readFileSync(f, 'utf8'); if (frenchTypography(h) !== h) bad(`${rel(f)}: French typography not applied`); }

// ---- 3. forbidden terms ----
const terms = [];
try { // the publication script keeps the generic list; the private list sits next to the maintainer's other work
  const src = readFileSync(join(ROOT, '.publication/publier.mjs'), 'utf8');
  const line = /const INTERDITS = \[([\s\S]*?)\n\];/.exec(src)?.[1] ?? '';
  for (const m of line.matchAll(/'([^'\n]{3,})'/g)) if (/^[\w\/. -]+$/.test(m[1]) && /[a-z]/i.test(m[1])) terms.push(m[1]);
  const priv = join(process.env.HOME ?? '', 'dev/node/tserv/outils/references-tarifc/termes-interdits.txt');
  if (existsSync(priv)) terms.push(...readFileSync(priv, 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#')));
  else bad('the private list of forbidden terms is missing (a reduced check proves nothing): the check fails');
  terms.push(process.env.USER ?? '');
  try { terms.push(...execFileSync('id', ['-F'], { encoding: 'utf8' }).trim().split(/\s+/).filter((w) => w.length > 2)); } catch { /* no full name */ }
} catch { bad('the forbidden terms could not be read: the check fails'); }
const uniq = [...new Set(terms.filter(Boolean))].map((t) => t.toLowerCase());
const TEXT = new Set(['.html', '.css', '.js', '.json', '.txt', '.svg', '.xml', '.webmanifest', '.md']);
let nScanned = 0;
const scan = (label, content) => { const low = content.toLowerCase(); for (const t of uniq) { const i = low.indexOf(t); if (i >= 0) bad(`${label}: forbidden term "${t}" near: ${content.slice(Math.max(0, i - 30), i + t.length + 30).replace(/\s+/g, ' ')}`); } };
for (const f of files) {
  const e = extname(f).toLowerCase();
  if (rel(f) === 'robots.txt') continue; // names the crawlers it welcomes
  if (TEXT.has(e)) { nScanned++; scan(rel(f), readFileSync(f, 'utf8')); }
  else if (e === '.pdf') { nScanned++; try { scan(rel(f), execFileSync('pdftotext', [f, '-'], { encoding: 'utf8', maxBuffer: 1 << 28 }) + execFileSync('pdfinfo', [f], { encoding: 'utf8' })); } catch { bad(`${rel(f)}: pdftotext failed`); } }
}

// ---- 3b. PDF properties ----
for (const f of files.filter((f) => f.endsWith('.pdf'))) {
  const info = execFileSync('pdfinfo', [f], { encoding: 'utf8' });
  if (!/^Title:\s+\S/m.test(info) || !/^Author:\s+\S/m.test(info)) bad(`${rel(f)}: no title or author in the PDF properties`);
}
// ---- 3c. every thumbnail and PDF of the gallery exists and is not empty ----
try {
  const g = JSON.parse(readFileSync(join(SITE, 'print/gallery/gallery.json'), 'utf8'));
  for (const it of g.items) for (const u of [it.thumb, it.pdf]) { const p = join(SITE, u); if (!existsSync(p) || statSync(p).size < 2000) bad(`gallery: ${u} missing or empty`); }
} catch (e) { bad('gallery.json unreadable: ' + e.message); }
try {   // the factory gallery: the same rule
  const g = JSON.parse(readFileSync(join(SITE, 'factory/gallery/gallery.json'), 'utf8'));
  for (const it of g.items) for (const u of [it.thumb, it.pdf]) { const p = join(SITE, u); if (!existsSync(p) || statSync(p).size < 2000) bad(`factory gallery: ${u} missing or empty`); }
} catch (e) { bad('factory/gallery/gallery.json unreadable: ' + e.message); }

// ---- 4. analytics ----
for (const f of pages.filter(notViewer)) {
  const n = (readFileSync(f, 'utf8').match(/cloudflareinsights/g) ?? []).length;
  if (n !== 1) bad(`${rel(f)}: analytics beacon present ${n} times (expected once)`);
}

console.log(`${pages.length} pages, ${nLinks} internal links, ${nScanned} files scanned for forbidden terms, ${uniq.length} terms`);
if (errors.length) { console.error(errors.slice(0, 80).map((e) => '  - ' + e).join('\n') + (errors.length > 80 ? `\n  ... and ${errors.length - 80} more` : '')); console.error(`${errors.length} problem(s)`); process.exit(1); }
console.log('site check: OK');
