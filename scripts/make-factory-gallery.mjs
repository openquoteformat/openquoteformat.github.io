// Makes the gallery of the Factory page from the factory examples of the specification repository:
//   node scripts/make-factory-gallery.mjs
// For each example package that has a folder factory/ and each order in factory/examples/, it runs `oqf factory pdf` (one PDF for each
// form, in English and in French), checks every PDF with `oqf factory check`, then writes
//   factory/gallery/pdf/<example>/<form>-<lang>.pdf       the PDF form (fields, the plan attached as oqf-plan.json)
//   factory/gallery/thumb/<example>-<form>-<lang>.webp    its first page
//   factory/gallery/gallery.json                          read by build-pages.mjs
// The same way as scripts/make-print-gallery.mjs. Needs Chrome (the print chain), pdftoppm, pdfinfo and cwebp. Gotenberg is not used.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, statSync, readdirSync, mkdtempSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const OUT = join(SITE, 'factory', 'gallery');
const OQF = join(ROOT, 'tools/reader/bin/oqf.js');
const { PDFDocument, PDFName, PDFString, PDFBool } = createRequire(join(ROOT, 'tools/print/package.json'))('@cantoo/pdf-lib');

const PRODUCTS = { window: ['Windows and roller shutters', 'Fenêtres et volets roulants'], 'entrance-door': ['Entrance door', 'Porte d’entrée'] };
const LANGS = ['en', 'fr'];
const SUBJECT = { en: 'Fictitious example form made with the OpenQuote Format factory module.', fr: 'Bon d’exemple fictif fabriqué avec le module usine d’OpenQuote Format.' };
const run = (args) => execFileSync('node', [OQF, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'pdf'), { recursive: true });
mkdirSync(join(OUT, 'thumb'), { recursive: true });
const work = mkdtempSync(join(tmpdir(), 'oqf-factory-gallery-'));
const items = [];
let bytes = 0;
for (const example of Object.keys(PRODUCTS)) {
  const pkg = join(ROOT, 'spec/examples', example);
  const manifest = JSON.parse(readFileSync(join(pkg, 'factory/manifest.json'), 'utf8'));
  const brand = manifest.name.en.split(':')[0];
  const orders = readdirSync(join(pkg, 'factory/examples')).filter((f) => /^order-.*\.json$/.test(f)).sort();
  for (const orderFile of orders) {
    const order = join(pkg, 'factory/examples', orderFile);
    for (const lang of LANGS) {
      const dir = join(work, `${example}-${lang}`);
      const common = ['--locale', lang, '--documents', 'per-form'];
      const log = run(['factory', 'pdf', pkg, order, '--out', dir, ...common]);
      const plan = JSON.parse(readFileSync(join(dir, 'plan.json'), 'utf8'));
      for (const form of plan.forms) {
        const entry = manifest.forms.find((f) => f.id === form.form);
        const src = join(dir, `${form.form}.pdf`);
        const fields = Number(new RegExp(`${form.form}\\.pdf: \\d+ page\\(s\\), (\\d+) fields`).exec(log)?.[1] ?? NaN);
        const label = [entry.label.en, entry.label.fr ?? entry.label.en];
        // the engine leaves no author and no language: set them, and keep the plan, the fields and the keywords as they are
        const pdf = await PDFDocument.load(readFileSync(src), { updateMetadata: false });
        pdf.setTitle(`${brand} · ${label[lang === 'fr' ? 1 : 0]}`); pdf.setAuthor('OpenQuote Format'); pdf.setSubject(SUBJECT[lang]);
        pdf.setCreator('OpenQuote Format factory tool'); pdf.setProducer('OpenQuote Format factory tool');
        pdf.catalog.set(PDFName.of('Lang'), PDFString.of(lang));
        pdf.catalog.set(PDFName.of('ViewerPreferences'), pdf.context.obj({ DisplayDocTitle: PDFBool.True }));
        writeFileSync(src, await pdf.save());
        const file = `${form.form}-${lang}.pdf`;                       // no ".fr." in a file name: the publication script keeps those private
        mkdirSync(join(OUT, 'pdf', example), { recursive: true });
        copyFileSync(src, join(OUT, 'pdf', example, file));
        const info = execFileSync('pdfinfo', [src], { encoding: 'utf8' });
        const mm = /Page size:\s+([\d.]+) x ([\d.]+) pts/.exec(info);
        const w = Math.round(mm[1] * 25.4 / 72), h = Math.round(mm[2] * 25.4 / 72);
        const png = join(dir, `${form.form}-p1`);
        execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', '110', '-png', '-singlefile', src, png]);
        const thumb = `${example}-${form.form}-${lang}.webp`;
        execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', '-metadata', 'none', `${png}.png`, '-o', join(OUT, 'thumb', thumb)]);
        const pdfBytes = statSync(join(OUT, 'pdf', example, file)).size; bytes += pdfBytes;
        items.push({
          example, brand, product: PRODUCTS[example], form: form.form, label, layout: form.layout, lang,
          pages: form.sheets.length, paper: { name: 'A4', orientation: w > h ? 'landscape' : 'portrait', size: `${w}x${h}` },
          fields, entries: form.sheets.reduce((n, s) => n + s.entries.length, 0), todo: plan.todo.filter((t) => t.form === form.form).length,
          pdf: `/factory/gallery/pdf/${example}/${file}`, pdfBytes, thumb: `/factory/gallery/thumb/${thumb}`,
        });
      }
      // every PDF of the set is replayed against the plan before it is published
      const pdfs = plan.forms.flatMap((f) => ['--pdf', join(dir, `${f.form}.pdf`)]);   // the check pairs a PDF with its document by the file name
      const verdict = run(['factory', 'check', pkg, order, ...pdfs, ...common]);
      if (!/check: OK/.test(verdict)) throw new Error(`factory check failed for ${example} ${lang}:\n${verdict}`);
    }
  }
}
rmSync(work, { recursive: true, force: true });
const order = Object.keys(PRODUCTS);
items.sort((a, b) => order.indexOf(a.example) - order.indexOf(b.example) || a.lang.localeCompare(b.lang) || 0);
writeFileSync(join(OUT, 'gallery.json'), JSON.stringify({ engine: 'chrome', generated: new Date().toISOString().slice(0, 10), items }, null, 1) + '\n');
console.log(`${items.length} entries; PDF ${(bytes / 1e6).toFixed(1)} MB -> factory/gallery/`);
