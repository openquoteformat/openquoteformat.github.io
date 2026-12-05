// Pictures for sharing and for home screens:
//   node scripts/make-share.mjs
// - assets/share/<product-name>-openquote-format.jpg (one per language): the 1200 x 630 picture of each product page (scripts/share.html),
//   from the carousel data (run scripts/make-carousel.mjs first) and its gallery picture;
// - apple-touch-icon.png (180), icon-192.png, icon-512.png and favicon-48.png from favicon.svg.
// Needs Google Chrome (CHROME=/path to change it). Then run scripts/build-pages.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const SITE = join(here, '..');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = mkdtempSync(join(tmpdir(), 'oqf-share-'));

// One headless Chrome screenshot of a page at the given size.
const shot = (url, w, h, out) => execFileSync(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run',
  '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${out}`, '--virtual-time-budget=3000', url], { stdio: 'ignore' });

// icons: drawn once at 512 px (headless Chrome has a minimum window width), then scaled down with macOS sips
{
  const page = join(profile, 'icon.html'), big = join(SITE, 'icon-512.png');
  // square and opaque: phones round the corners themselves
  writeFileSync(page, `<style>html,body{margin:0;background:#0c1a33}svg{display:block;width:100vw;height:100vh}</style>${readFileSync(join(SITE, 'favicon.svg'), 'utf8')}`);
  shot(pathToFileURL(page).href, 512, 512, big);
  for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['favicon-48.png', 48]])
    execFileSync('sips', ['-z', String(size), String(size), big, '--out', join(SITE, name)], { stdio: 'ignore' });
  console.log('ok icons');
}

// share pictures of the product pages
const slides = JSON.parse(readFileSync(join(SITE, 'assets/carousel.json'), 'utf8'));
mkdirSync(join(SITE, 'assets/share'), { recursive: true });
const money = (s, i) => new Intl.NumberFormat(['en-GB', 'fr-FR'][i], { style: 'currency', currency: s.currency }).format(+s.total);
for (const s of slides) {
  if (!s.image || !existsSync(join(SITE, s.image))) { console.log(`skip ${s.key}: no gallery picture`); continue; }
  for (const i of [0, 1]) {
    const kids = s.children.map(([n, l]) => `${n} × ${l[i]}`).join(', ');
    const q = new URLSearchParams({ img: pathToFileURL(join(SITE, s.image)).href, trade: s.trade[i], name: s.name[i],
      kids: kids ? `${['Contains', 'Contient'][i]} ${kids}` : '', price: money(s, i), ex: s.example, lang: ['en', 'fr'][i] });
    // descriptive file name, JPEG (light enough for WhatsApp and Messenger previews): assets/share/dressing-sur-mesure-openquote-format.jpg
    const png = join(profile, 'share.png'), jpg = join(SITE, 'assets/share', `${s.slug[i]}-openquote-format.jpg`);
    shot(`${pathToFileURL(join(here, 'share.html')).href}?${q}`, 1200, 630, png);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', jpg], { stdio: 'ignore' });
  }
  console.log(`ok share ${s.key}`);
}
