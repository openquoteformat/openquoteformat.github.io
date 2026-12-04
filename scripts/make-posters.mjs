// Regenerates the screenshots and the social image of the site:
//   node scripts/make-posters.mjs
// Needs Node 22+, Google Chrome, cwebp (optional, brew install webp) and the sibling repositories:
//   tools/viewer-html/dist/oqf-viewer-3d.html (the viewer with the 3D preview), tools/viewer-html/docs/*.png.
// Writes assets/screens/*.webp (hero and live-demo posters, light and dark, copies of the viewer
// screenshots) and og.png (1200 x 630, from scripts/og.html and assets/gallery/pergola.png).
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const SITE = resolve(here, '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const OUT = join(SITE, 'assets', 'screens');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

const viewer = pathToFileURL(join(ROOT, 'tools/viewer-html/dist/oqf-viewer-3d.html')).href;
const jobs = [
  // name, hash, scheme, then the wait condition (a 3D canvas in the page)
  ['hero-pergola-fr', '#example=showcase-fr&lang=fr&product=pg_bio', 'light'],
  ['hero-pergola-fr', '#example=showcase-fr&lang=fr&product=pg_bio', 'dark'],
  ['poster-shutter-fr', '#example=showcase-fr&lang=fr&product=rs_comfort', 'light'],
  ['poster-shutter-fr', '#example=showcase-fr&lang=fr&product=rs_comfort', 'dark'],
  ['hero-pergola', '#example=showcase-en&lang=en&product=pg_bio', 'light'],
  ['hero-pergola', '#example=showcase-en&lang=en&product=pg_bio', 'dark'],
  ['poster-shutter', '#example=showcase-en&lang=en&product=rs_comfort', 'light'],
  ['poster-shutter', '#example=showcase-en&lang=en&product=rs_comfort', 'dark'],
];

const port = 9500 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', '--no-proxy-server', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'oqf-posters-'))}`,
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
try {
  let targets;
  for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(150); } }
  if (!targets) throw new Error('Chrome did not start (set CHROME=/path/to/chrome)');
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); const p = pending.get(d.id); if (p) { pending.delete(d.id); d.error ? p.ko(new Error(d.error.message)) : p.ok(d.result); } };
  const send = (method, params = {}) => new Promise((ok, ko) => { const i = ++id; pending.set(i, { ok, ko }); ws.send(JSON.stringify({ id: i, method, params })); });
  const shot = async (url, w, h, scheme, file, wait) => {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url: 'about:blank' }); await sleep(200);
    await send('Page.navigate', { url });
    await sleep(2500);
    for (let i = 0; i < 80 && wait; i++) {
      const r = await send('Runtime.evaluate', { expression: wait, returnByValue: true });
      if (r.result.value) break; await sleep(150);
    }
    await send('Runtime.evaluate', { expression: "document.querySelector('canvas')?.scrollIntoView({ block: 'center' })" }); // bring the 3D view into the picture
    await sleep(1800); // let the 3D view settle
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(file, Buffer.from(data, 'base64'));
  };
  const webp = (png, out, width, keep = false) => {
    try { execFileSync('cwebp', ['-q', '80', '-m', '6', '-resize', String(width), '0', png, '-o', out], { stdio: 'ignore' }); if (!keep) unlinkSync(png); }
    catch { console.log(`cwebp missing: kept ${png}`); }
  };
  await send('Page.enable'); await send('Runtime.enable');
  for (const [name, hash, scheme] of jobs) {
    const png = join(OUT, `${name}-${scheme}.png`);
    await shot(viewer + hash, 1200, 800, scheme, png, "!!document.querySelector('canvas')");
    webp(png, join(OUT, `${name}-${scheme}.webp`), 1200);
    console.log(`ok ${name}-${scheme}.webp`);
  }
  // Viewer screenshots kept from the viewer's documentation (fictitious data only).
  const docs = join(ROOT, 'tools/viewer-html/docs');
  for (const [src, name, width] of [['test-cases.png', 'test-cases', 1200]]) {
    if (existsSync(join(docs, src))) { webp(join(docs, src), join(OUT, `${name}.webp`), width, true); }
  }
  // Social image.
  const og = pathToFileURL(join(here, 'og.html')).href;
  const ogPng = join(SITE, 'og.png');
  await shot(og, 1200, 630, 'light', ogPng, null);
  console.log('ok og.png');
  await shot(og + '?lang=fr', 1200, 630, 'light', join(SITE, 'og-fr.png'), null);
  console.log('ok og-fr.png');
} finally { chrome.kill(); }
