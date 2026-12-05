// Builds the data of the live 3D carousel of the home page:
//   node scripts/make-carousel.mjs
// Evaluates one configuration per slide with the reference reader (../tools/reader), keeps only what the 3D plugin draws
// (visual and components), and writes assets/carousel.json. Copies the 3D plugin (../render-3d/dist/oqf-3d-plugin.js)
// to assets/oqf-3d.js, which the page loads only when the carousel comes into view.
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const SITE = join(here, '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const { loadTariff, evaluate } = await import(pathToFileURL(join(ROOT, 'tools/reader/src/index.js')).href);

// [key, example folder, product, input (a case id of the example, an input, or null for the defaults), [name en, fr], [trade en, fr], gallery image]
const SLIDES = [
  ['window', 'showcase', 'win_comfort', null, ['Window', 'Fenêtre'], ['Joinery', 'Menuiserie'], 'window'],
  ['pergola', 'pergola', 'pergola', 'p2-pergola-with-screens', ['Pergola with screens', 'Pergola avec stores'], ['Outdoor', 'Extérieur'], 'pergola'],
  ['car', 'car', 'sedan', 'c4-premium-pack-price-changes', ['Sedan, trims and packs', 'Berline, finitions et packs'], ['Automotive', 'Automobile'], 'ex-car'],
  ['kitchen', 'kitchen-cabinet', 'base_unit', 'k2-another-front-product', ['Kitchen cabinet', 'Meuble de cuisine'], ['Furniture', 'Mobilier'], 'ex-kitchen-cabinet'],
  ['bicycle', 'bicycle', 'city_bike', { product: 'city_bike', values: { colour: 'red' }, components: { bags: [{ product: 'pannier' }, { product: 'pannier' }] } }, ['City bike', 'Vélo de ville'], ['Cycles', 'Cycles'], 'ex-bicycle'],
  ['garage', 'showcase', 'gd_comfort', null, ['Garage door', 'Porte de garage'], ['Joinery', 'Menuiserie'], 'garage-door'],
  ['wardrobe', 'fitted-wardrobe', 'wardrobe', 'w2-four-bays-mirror', ['Fitted wardrobe', 'Dressing sur mesure'], ['Furniture', 'Mobilier'], 'ex-fitted-wardrobe'],
  ['shutter', 'showcase', 'rs_comfort', null, ['Roller shutter', 'Volet roulant'], ['Closures', 'Fermetures'], 'roller-shutter'],
  ['bench', 'office-bench', 'bench', 'o2-six-seats-electric', ['Office bench', 'Bench de bureau'], ['Office', 'Bureau'], 'ex-office-bench'],
  ['awning', 'showcase', 'aw_comfort', null, ['Awning', 'Store banne'], ['Sun protection', 'Protection solaire'], 'awning'],
  ['vanity', 'bathroom-vanity', 'vanity_unit', 'b2-double-basin-and-cabinet', ['Bathroom vanity', 'Meuble de salle de bain'], ['Furniture', 'Mobilier'], 'ex-bathroom-vanity'],
  ['door', 'showcase', 'door_premium', null, ['Entrance door', 'Porte d’entrée'], ['Joinery', 'Menuiserie'], 'entrance-door'],
  ['gate', 'showcase', 'gt_complete', null, ['Gate', 'Portail'], ['Outdoor', 'Extérieur'], 'gate'],
  ['blind', 'showcase', 'vb_comfort', null, ['Venetian blind', 'Store vénitien'], ['Sun protection', 'Protection solaire'], 'venetian-blind'],
  ['swing', 'showcase', 'sw_comfort', null, ['Swing shutter', 'Volet battant'], ['Closures', 'Fermetures'], 'swing-shutter'],
  ['zip', 'showcase', 'zs_comfort', null, ['Zip screen', 'Brise-soleil zip'], ['Sun protection', 'Protection solaire'], 'zip-screen'],
  ['insect', 'showcase', 'is_comfort', null, ['Insect screen', 'Moustiquaire'], ['Closures', 'Fermetures'], 'insect-screen'],
];

const tariffs = new Map();
const tariffOf = (dir) => {
  if (!tariffs.has(dir)) tariffs.set(dir, loadTariff(join(ROOT, 'spec/examples', dir, 'tariff.json')));
  return tariffs.get(dir);
};
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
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
  const inp = typeof input === 'string' ? json(join(ROOT, 'spec/examples', dir, 'cases.json')).cases.find((c) => c.id === input).input
    : input ?? { product, values: {} };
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
