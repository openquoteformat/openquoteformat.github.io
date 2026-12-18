// Prepares the print gallery of the site from the rendered examples:
//   node scripts/make-print-gallery.mjs [print-gallery-build]
// Input: the folder written by `node tools/print/bin/render-examples.mjs <folder>` (summary.json, <example>/<model>.<lang>.<engine>.pdf|png).
// Output (published): print/gallery/pdf/<example>/<model>-<lang>.pdf (the Chrome PDF), print/gallery/thumb/<example>-<model>-<lang>.webp
// (first page, compressed) and print/gallery/gallery.json (read by build-pages.mjs). Only what the pages need is copied; the input folder
// itself is never published. Needs cwebp and pdfinfo (poppler).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, statSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { setPdfMeta } from './site/pdf-meta.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const IN = resolve(process.argv[2] ?? join(SITE, 'print-gallery-build'));
const OUT = join(SITE, 'print', 'gallery');
const ENGINE = 'chrome';
const summary = JSON.parse(readFileSync(join(IN, 'summary.json'), 'utf8'));

// the product of each example, in both languages
const EXAMPLES = {
  'roller-shutter': ['Roller shutter', 'Volet roulant'], window: ['Window', 'Fenêtre'], 'entrance-door': ['Entrance door', 'Porte d’entrée'],
  pergola: ['Pergola with screens', 'Pergola avec stores'], bicycle: ['City bicycle', 'Vélo de ville'], car: ['Car trims and packs', 'Voiture : finitions et packs'],
  'kitchen-cabinet': ['Kitchen cabinet', 'Meuble de cuisine'], 'bathroom-vanity': ['Bathroom vanity', 'Meuble de salle de bain'], 'office-bench': ['Office bench', 'Bench de bureau'],
  'fitted-wardrobe': ['Fitted wardrobe', 'Dressing sur mesure'], showcase: ['Showcase (every product family)', 'Vitrine (toutes les familles de produits)'],
};
// the style of a model: the word in brackets of its label ("Price list (modern)"), else its pattern
const STYLE_OF_WORD = { modern: 'modern', classic: 'classic', magazine: 'inventive', inventive: 'inventive', 'catalogue style': 'catalogue', catalogue: 'catalogue', 'dense list': 'dense-list' };
const styleOf = (m) => {
  const word = /\(([^)]+)\)/.exec(m.label.en)?.[1]?.toLowerCase();
  if (word && STYLE_OF_WORD[word]) return STYLE_OF_WORD[word];
  if (m.pattern === 'x-function-tour') return 'tour';
  if (m.pattern === 'x-order-form') return 'form';
  if (m.pattern === 'dense-list') return 'dense-list';
  if (m.pattern === 'catalogue') return 'catalogue';
  return 'classic';
};
const bare = (s) => s.replace(/\s*\([^)]*\)\s*$/, '');
const paper = (size) => {
  const [w, h] = size.split('x').map(Number);
  const [a, b] = [Math.min(w, h), Math.max(w, h)];
  const name = Math.abs(a - 210) < 3 && Math.abs(b - 297) < 3 ? 'A4' : Math.abs(a - 297) < 3 && Math.abs(b - 420) < 3 ? 'A3' : `${a}×${b} mm`;
  return { name, orientation: w > h ? 'landscape' : 'portrait', size };
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'pdf'), { recursive: true });
mkdirSync(join(OUT, 'thumb'), { recursive: true });
const items = [];
let bytes = 0, thumbBytes = 0;
for (const r of summary.results) {
  const e = r.engines[ENGINE];
  if (!e || !e.ok) { console.warn(`skipped (no passing ${ENGINE} rendering): ${r.example}/${r.model}/${r.lang}`); continue; }
  const manifest = JSON.parse(readFileSync(join(ROOT, 'spec/examples', r.example, 'print/manifest.json'), 'utf8'));
  const model = manifest.models.find((m) => m.id === r.model);
  if (!model) { console.warn(`no model ${r.model} in ${r.example}`); continue; }
  const src = join(IN, e.pdf);
  const info = execFileSync('pdfinfo', [src], { encoding: 'utf8' });
  const pages = Number(/Pages:\s+(\d+)/.exec(info)[1]);
  const mm = /Page size:\s+([\d.]+) x ([\d.]+) pts/.exec(info);
  const size = `${Math.round(mm[1] * 25.4 / 72)}x${Math.round(mm[2] * 25.4 / 72)}`;
  const file = `${r.model}-${r.lang}.pdf`; // no ".fr." in a file name: the publication script keeps those private
  mkdirSync(join(OUT, 'pdf', r.example), { recursive: true });
  copyFileSync(src, join(OUT, 'pdf', r.example, file));
  // document properties: the engine leaves them empty
  const brand = manifest.name.en.split(':')[0], prod = EXAMPLES[r.example]?.[r.lang === 'fr' ? 1 : 0] ?? r.example, lab = bare(model.label[r.lang] ?? model.label.en);
  await setPdfMeta(join(OUT, 'pdf', r.example, file), { title: `${brand} · ${prod} · ${lab}`, author: 'OpenQuote Format', creator: 'OpenQuote Format print tool',
    subject: r.lang === 'fr' ? 'Document d’exemple fictif imprimé avec le module d’impression d’OpenQuote Format.' : 'Fictitious example document printed with the OpenQuote Format print module.',
    keywords: `OpenQuote Format, ${r.example}, ${r.model}`, language: r.lang });
  const thumb = `${r.example}-${r.model}-${r.lang}.webp`;
  execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', '-metadata', 'none', join(IN, e.png), '-o', join(OUT, 'thumb', thumb)]);
  const size1 = statSync(join(OUT, 'pdf', r.example, file)).size, size2 = statSync(join(OUT, 'thumb', thumb)).size;
  bytes += size1; thumbBytes += size2;
  items.push({
    example: r.example, brand: manifest.name.en.split(':')[0], product: EXAMPLES[r.example] ?? [r.example, r.example],
    model: r.model, label: [bare(model.label.en), bare(model.label.fr)], pattern: model.pattern, style: styleOf(model), lang: r.lang,
    pages, paper: paper(size), pdf: `/print/gallery/pdf/${r.example}/${file}`, pdfBytes: size1, thumb: `/print/gallery/thumb/${thumb}`,
    amounts: r.amounts, check: { replayed: e.replayed, expected: e.expected, mismatches: e.mismatches, missing: e.missing },
  });
}
const order = Object.keys(EXAMPLES);
items.sort((a, b) => order.indexOf(a.example) - order.indexOf(b.example) || ['price-list', 'product-sheet', 'catalogue'].indexOf(a.model) - ['price-list', 'product-sheet', 'catalogue'].indexOf(b.model) || a.lang.localeCompare(b.lang));
writeFileSync(join(OUT, 'gallery.json'), JSON.stringify({ engine: ENGINE, generated: new Date().toISOString().slice(0, 10), items }, null, 1) + '\n');
console.log(`${items.length} entries; PDF ${(bytes / 1e6).toFixed(1)} MB, thumbnails ${(thumbBytes / 1e6).toFixed(2)} MB -> print/gallery/`);
