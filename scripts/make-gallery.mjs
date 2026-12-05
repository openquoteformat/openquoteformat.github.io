// Renders one 3D thumbnail per product family of the showcase tariff into assets/gallery/<family>.png.
//   node scripts/make-gallery.mjs
// Needs Node 22+, Google Chrome, and the sibling repositories next to this one (or OQF_ROOT=/path):
//   spec/ (showcase example), tools/ (reference reader, browser build), render-3d/ (dist/oqf-3d-plugin.js).
// The reader evaluates the default configuration of each product in headless Chrome, then
// window.OQF3D.thumbnail(item) draws it. Families the 3D plugin cannot draw yet are reported and keep
// their SVG pictogram (assets/gallery/<family>.svg), which the page uses as a fallback.
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const ROOT = resolve(process.env.OQF_ROOT ?? join(here, '..', '..'));
const OUT = join(here, '..', 'assets', 'gallery');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 960, H = 720; // thumbnail size in px (displayed at about 400 x 300)

// family (file name) -> product id of the showcase tariff
const FAMILIES = {
  window: 'win_comfort', 'entrance-door': 'door_premium', 'garage-door': 'gd_comfort', 'roller-shutter': 'rs_comfort',
  'swing-shutter': 'sw_comfort', 'venetian-blind': 'vb_comfort', awning: 'aw_comfort', 'zip-screen': 'zs_comfort',
  'insect-screen': 'is_comfort', pergola: 'pg_bio', gate: 'gt_complete',
};

// other example tariffs of spec/examples: file -> [folder, input of the thumbnail] (a case id of its cases.json, or an input)
const EXTRA = {
  'ex-kitchen-cabinet': ['kitchen-cabinet', 'k2-another-front-product'],
  'ex-bathroom-vanity': ['bathroom-vanity', 'b2-double-basin-and-cabinet'],
  'ex-office-bench': ['office-bench', 'o2-six-seats-electric'],
  'ex-fitted-wardrobe': ['fitted-wardrobe', 'w2-four-bays-mirror'],
  'ex-bicycle': ['bicycle', { product: 'city_bike', values: { colour: 'red' }, components: { bags: [{}, {}] } }],
  'ex-car': ['car', 'c4-premium-pack-price-changes'],
};

const PAGE = `<!doctype html><meta charset=utf-8><body style="margin:0">
<script src="/render-3d/dist/oqf-3d-plugin.js"></script>
<script type="module">
import { loadTariff, evaluate } from '/tools/reader/src/browser.js';
const doc = await (await fetch('/spec/examples/showcase/tariff.json')).json();
const tariff = loadTariff(doc, { readInclude: async () => ({}) });
const FAMILIES = ${JSON.stringify(FAMILIES)};
window.renderAll = async () => {
  const out = {};
  for (const [family, product] of Object.entries(FAMILIES)) {
    try {
      const item = evaluate(tariff, { product, values: {} });
      out[family] = await OQF3D.thumbnail(item, { width: ${W}, height: ${H} });
    } catch (e) { out[family] = { error: String(e && e.message || e) }; }
  }
  for (const [file, [dir, input]] of Object.entries(${JSON.stringify(EXTRA)})) {
    try {
      const t = loadTariff(await (await fetch('/spec/examples/' + dir + '/tariff.json')).json(), { readInclude: async () => ({}) });
      const inp = typeof input === 'string' ? (await (await fetch('/spec/examples/' + dir + '/cases.json')).json()).cases.find((c) => c.id === input).input : input;
      out[file] = await OQF3D.thumbnail(evaluate(t, inp), { width: ${W}, height: ${H} });
    } catch (e) { out[file] = { error: String(e && e.message || e) }; }
  }
  return out;
};
window.ready = true;
</script>`;

const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.mjs': 'text/javascript' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/__gallery.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9500 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', '--no-proxy-server', `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'oqf-gallery-'))}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--no-first-run', 'about:blank'], { stdio: 'ignore' });
try {
  let targets;
  for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(150); } }
  if (!targets) throw new Error('Chrome did not start (set CHROME=/path/to/chrome)');
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); const p = pending.get(d.id); if (p) { pending.delete(d.id); d.error ? p.ko(new Error(d.error.message)) : p.ok(d.result); } };
  const send = (method, params = {}) => new Promise((ok, ko) => { const i = ++id; pending.set(i, { ok, ko }); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: `${base}/__gallery.html` });
  for (let i = 0; i < 100; i++) { if (await run('window.ready === true').catch(() => false)) break; await sleep(150); if (i === 99) throw new Error('page did not load'); }
  const out = await run('window.renderAll()');
  mkdirSync(OUT, { recursive: true });
  for (const [family, v] of Object.entries(out)) {
    if (typeof v === 'string' && v.startsWith('data:image/png;base64,')) {
      const file = join(OUT, `${family}.png`);
      writeFileSync(file, Buffer.from(v.split(',')[1], 'base64'));
      // Smaller file: 800 x 600, 192-colour palette with alpha (needs ImageMagick; skipped when absent).
      try { execFileSync('magick', [file, '-resize', '800x600', '-strip', '-colors', '192', `PNG8:${file}`], { stdio: 'ignore' }); } catch {}
      console.log(`ok       ${family}.png`);
    } else console.log(`fallback ${family}: ${v?.error ?? 'no image'} (keeps ${family}.svg)`);
  }
} finally { chrome.kill(); server.close(); }
// The pages choose .png or .svg per family: rebuild them.
execFileSync('node', [join(here, 'build-pages.mjs')], { stdio: 'inherit' });
