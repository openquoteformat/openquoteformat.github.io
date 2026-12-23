// Social images of the print pages (og-print.png, og-print-fr.png): node scripts/make-og-print.mjs
// The figures on them (functions, PDF files) are read from the catalogue and from the gallery, never typed.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const f = JSON.parse(readFileSync(join(SITE, '../spec/print/0.4/functions.json'), 'utf8')).functions.length;
const g = JSON.parse(readFileSync(join(SITE, 'print/gallery/gallery.json'), 'utf8'));
const p = (g.items ?? g).length;
for (const [lang, out] of [['en', 'og-print.png'], ['fr', 'og-print-fr.png']]) {
  const url = `${pathToFileURL(join(SITE, 'scripts/og-print.html')).href}?lang=${lang}&f=${f}&p=${p}`;
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1200,630', '--virtual-time-budget=3000', `--screenshot=${join(SITE, out)}`, url], { stdio: 'ignore' });
  console.log(`ok ${out} (${f} functions, ${p} PDF)`);
}
