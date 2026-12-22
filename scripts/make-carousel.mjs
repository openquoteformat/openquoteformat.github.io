// Builds the data of the live 3D carousel of the home page:
//   node scripts/make-carousel.mjs
// Evaluates one configuration per slide with the reference reader (../tools/reader), keeps only what the 3D plugin draws
// (visual and components), and writes assets/carousel.json. Copies the 3D plugin (../render-3d/dist/oqf-3d-plugin.js)
// to assets/oqf-3d.js, which the page loads only when the carousel comes into view.
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SLIDES, inputOf, json } from './product-slides.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const SITE = join(here, '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const { loadTariff, evaluate } = await import(pathToFileURL(join(ROOT, 'tools/reader/src/index.js')).href);

const tariffs = new Map();
const tariffOf = (dir) => {
  if (!tariffs.has(dir)) tariffs.set(dir, loadTariff(join(ROOT, 'spec/examples', dir, 'tariff.json')));
  return tariffs.get(dir);
};
// A label is a string or a {lang: text} map; a text can itself be {simple, technical} (the technical name is the product name).
const text = (v, i) => {
  const t = typeof v === 'string' ? v : v?.[['en', 'fr'][i]] ?? v?.en ?? '';
  return typeof t === 'string' ? t : t?.technical ?? t?.simple ?? '';
};

// Only what the plugin draws: the visual and the components, recursively.
const slim = (r) => ({
  visual: r.visual,
  components: (r.components ?? []).filter((c) => c.instances?.length).map((c) => ({ id: c.id, instances: c.instances.map(slim) })),
});
// The sub-products of a result, counted by product: [[count, product id], ...]
const children = (r, out = new Map()) => {
  for (const c of r.components ?? []) for (const i of c.instances ?? []) { out.set(i.product, (out.get(i.product) ?? 0) + 1); children(i, out); }
  return out;
};

// The configuration in the viewer's address (tools/viewer-html/src/state.js): v.<prop>=value, c.<component>.<i>=product,
// v.<component>.<i>.<prop>=value, so a click opens the product exactly as the slide shows it.
const state = (input) => {
  const p = [['product', input.product]];
  const walk = (prefix, node) => {
    for (const [k, v] of Object.entries(node.values ?? {})) p.push([`v.${prefix}${k}`, String(v)]);
    for (const [cid, list] of Object.entries(node.components ?? {})) list.forEach((inst, i) => {
      if (inst?.product) p.push([`c.${prefix}${cid}.${i}`, inst.product]);
      walk(`${prefix}${cid}.${i}.`, inst ?? {});
    });
  };
  walk('', input);
  return p.map(([k, v]) => `${encodeURIComponent(k).replace(/%2E/g, '.')}=${encodeURIComponent(v)}`).join('&');
};

// Readable address and file name from a product name: 'Dressing sur mesure' -> 'dressing-sur-mesure'
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const out = [];
for (const [key, dir, product, input, name, trade, image] of SLIDES) {
  if (!existsSync(join(ROOT, 'spec/examples', dir, 'tariff.json'))) { console.log(`skip     ${key}: no example ${dir}`); continue; }
  const t = tariffOf(dir);
  const inp = inputOf(ROOT, dir, product, input);
  const r = evaluate(t, inp);
  if (!r.visual) { console.log(`skip     ${key}: no visual`); continue; }
  const doc = json(join(ROOT, 'spec/examples', dir, 'tariff.json'));
  const kids = [...children(r)].map(([id, n]) => [n, [0, 1].map((i) => text(doc.products?.[id]?.label, i))]);
  out.push({
    key, slug: name.map(slug), example: dir, product, state: state(inp), name, trade, image: existsSync(join(SITE, 'assets/gallery', `${image}.png`)) ? `/assets/gallery/${image}.png` : null,
    total: r.unitTotal, currency: doc.tariff?.currency ?? 'EUR', children: kids, item: slim(r),
  });
  console.log(`ok       ${key} (${r.unitTotal} ${doc.tariff?.currency ?? ''}, ${kids.length} sub-product(s))`);
}
writeFileSync(join(SITE, 'assets/carousel.json'), JSON.stringify(out));
copyFileSync(join(ROOT, 'render-3d/dist/oqf-3d-plugin.js'), join(SITE, 'assets/oqf-3d.js'));
console.log(`assets/carousel.json: ${out.length} slides, ${(readFileSync(join(SITE, 'assets/carousel.json')).length / 1024).toFixed(0)} KB`);
