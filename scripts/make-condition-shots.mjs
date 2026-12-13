// Writes assets/screens/conditions/<case>-<en|fr>.webp: the viewer (tools/viewer-html/dist/oqf-viewer.html) on each case of the dealer
// conditions page (scripts/condition-cases.mjs), English and French, light theme. Needs Node 22+, Google Chrome and cwebp (brew install webp),
// and the sibling repository tools/ with the viewer built. Usage: node scripts/make-condition-shots.mjs
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { DC_CASES, DC_EXAMPLE } from './condition-cases.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const { launch } = await import(pathToFileURL(join(ROOT, 'tools/viewer-html/scripts/cdp.mjs')).href);
const page = pathToFileURL(join(ROOT, 'tools/viewer-html/dist/oqf-viewer.html')).href;
const out = join(SITE, 'assets/screens/conditions');
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const c = await launch();
try {
  // a tall window: the summary column scrolls on its own in a short one, and a clip measured in page coordinates would miss it
  await c.viewport({ width: 1280, height: 2400, scheme: 'light' });
  for (const lang of ['en', 'fr']) {
    for (const k of DC_CASES) {
      await c.goto('about:blank');
      await c.goto(`${page}#example=${DC_EXAMPLE}&${k.hash}&ui=${lang}${k.hash.includes('product=') ? `&lang=${lang}` : ''}`);
      await c.waitFor("!!document.querySelector('.layout')");
      // the summary column is sticky and scrolls on its own: laid out flat for the capture
      await c.eval(`(() => { const s = document.createElement('style'); s.textContent = '.layout aside, .layout .side, .layout [class*=summary] { position: static !important; max-height: none !important; overflow: visible !important; }'; document.head.append(s); return 1; })()`);
      if (k.prep) await c.eval(k.prep);
      await c.waitFor(`!!document.querySelector(${JSON.stringify(k.shot)})`);
      await sleep(600); // the price counter animates
      const r = await c.eval(`(() => { const e = document.querySelector(${JSON.stringify(k.shot)}); const b = e.getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height }; })()`);
      await sleep(300);
      const pad = 12;
      const clip = { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: Math.ceil(r.width + 2 * pad), height: Math.ceil(Math.min(r.height, 1400) + 2 * pad), scale: 1 };
      const { data } = await c.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
      const png = join(out, `${k.id}-${lang}.png`);
      (await import('node:fs')).writeFileSync(png, Buffer.from(data, 'base64'));
      execFileSync('cwebp', ['-quiet', '-q', '82', png, '-o', png.replace(/\.png$/, '.webp')]);
      rmSync(png);
      console.log(`${k.id}-${lang}.webp ${clip.width}x${clip.height}`);
    }
  }
} finally { c.close(); }
