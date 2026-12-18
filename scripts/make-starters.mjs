// The starter models of the specification (spec/print/0.2/starters), each printed on the roller-shutter example, for the page
// /print/starters/:   node scripts/make-starters.mjs
// Each style is built with `oqf print build` and printed with `oqf print pdf` (Chrome), in English and French. The tariff comes
// without its own print/ folder, so the model is given as a folder (rights are not enforced: the package declares none).
// Output (published): print/starters/<style>-<lang>.pdf, <style>-<lang>-p1.webp and -p2.webp (pages 1 and 2), starters.json.
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { setPdfMeta } from './site/pdf-meta.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const OQF = join(ROOT, 'tools/reader/bin/oqf.js');
const STARTERS = join(ROOT, 'spec/print/0.2/starters');
const OUT = join(SITE, 'print/starters');
const STYLES = ['classic', 'modern', 'inventive', 'catalogue', 'dense-list'];
const work = join(tmpdir(), 'oqf-starters');
rmSync(work, { recursive: true, force: true }); rmSync(OUT, { recursive: true, force: true });
mkdirSync(work, { recursive: true }); mkdirSync(OUT, { recursive: true });

// the example tariff without its print/ folder (and without it in the package manifest)
const pkg = join(work, 'pkg');
cpSync(join(ROOT, 'spec/examples/roller-shutter'), pkg, { recursive: true });
rmSync(join(pkg, 'print'), { recursive: true });
const man = JSON.parse(readFileSync(join(pkg, 'manifest.json'), 'utf8'));
man.files = man.files.filter((f) => !f.path.startsWith('print/')); delete man.modules;
writeFileSync(join(pkg, 'manifest.json'), JSON.stringify(man, null, 2));

const items = [];
let bytes = 0;
for (const style of STYLES) {
  const dir = join(work, `m-${style}`);
  cpSync(join(STARTERS, style), dir, { recursive: true });
  cpSync(join(STARTERS, 'layouts'), join(dir, 'layouts'), { recursive: true }); // the page layout of every starter (flow.liquid), found next to the model
  const st = JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8')); st.template = 'main.liquid'; // declared in the manifest of a real package
  writeFileSync(join(dir, 'settings.json'), JSON.stringify(st, null, 2));
  for (const lang of ['en', 'fr']) {
    const out = join(work, `${style}-${lang}`);
    execFileSync('node', [OQF, 'print', 'build', pkg, dir, '--out', out, '--language', lang, '--rights', 'off'], { stdio: 'pipe' });
    const pdf = join(OUT, `${style}-${lang}.pdf`);
    execFileSync('node', [OQF, 'print', 'pdf', out, '--out', pdf], { stdio: 'pipe' });
    const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
    const pages = Number(/Pages:\s+(\d+)/.exec(info)[1]);
    // the inside page shown: the first one after the cover with no "image missing" placeholder (the example has no pictures), else the second
    const text = (n) => execFileSync('pdftotext', ['-f', String(n), '-l', String(n), pdf, '-'], { encoding: 'utf8' });
    const inner = Array.from({ length: pages - 1 }, (_, k) => k + 2).find((n) => !/image missing|image manquante/i.test(text(n))) ?? 2;
    for (const p of [1, 2].filter((n) => n <= pages)) { // a style with a single page has no second thumbnail
      const src = p === 1 ? 1 : inner;
      execFileSync('pdftoppm', ['-f', String(src), '-l', String(src), '-r', '72', '-png', '-singlefile', pdf, join(work, `${style}-${lang}-p${p}`)]);
      execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', '-metadata', 'none', join(work, `${style}-${lang}-p${p}.png`), '-o', join(OUT, `${style}-${lang}-p${p}.webp`)]);
    }
    await setPdfMeta(pdf, { title: `${style} starter model (${lang})`, author: 'OpenQuote Format', creator: 'OpenQuote Format print tool',
      subject: lang === 'fr' ? 'Modèle de départ (CC0) imprimé sur un exemple fictif.' : 'Starter model (CC0) printed on a fictitious example.', keywords: `OpenQuote Format, starter, ${style}`, language: lang });
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    const size = statSync(pdf).size; bytes += size;
    items.push({ style, lang, pages, pdfBytes: size, amounts: report.amounts?.length ?? report.amounts ?? null });
  }
}
writeFileSync(join(OUT, 'starters.json'), JSON.stringify({ example: 'roller-shutter', items }, null, 1) + '\n');
console.log(`${items.length} PDF, ${(bytes / 1e6).toFixed(2)} MB (PDF) -> print/starters/`);
