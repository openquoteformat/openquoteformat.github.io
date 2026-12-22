// The facts added under the picture of a product page. Everything is computed here by the reference reader, or copied from the
// example (tariff.json, cases), so that a page can never say something the price list does not.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SLIDES, inputOf, json } from '../product-slides.mjs';

const MAX_ROWS = 14;
// UN/ECE unit codes of the examples; an unknown one stops the build rather than being shown as a code
const UNITS = { MMT: 'mm', MTK: 'm²', KGM: 'kg', '2N': 'dB', DD: '°', C62: '' };

export async function productFacts({ slide, L, ROOT, READER, t, esc, money, pretty }) {
  const { loadTariff, evaluate, effectiveDefinition, choiceValues, labelText } = READER;
  const { esc: keyPart } = await import(pathToFileURL(join(ROOT, 'tools/reader/src/keys.js')).href);
  const [, dir, product, start] = SLIDES.find(([key]) => key === slide.key);
  const example = join(ROOT, 'spec/examples', dir);
  const tariff = loadTariff(join(example, 'tariff.json'));
  const doc = json(join(example, 'tariff.json'));
  const input = inputOf(ROOT, dir, product, start);
  const r = evaluate(tariff, { ...input, language: L.code });
  const fail = (why) => { throw new Error(`product page ${slide.key} (${L.code}): ${why}`); };
  if (r.total !== slide.total) fail(`total ${r.total} differs from the carousel total ${slide.total}: run make-carousel.mjs`);

  // ---- texts: the label of an item in the language of the page, from the document or from the translations of the example
  const text = (label, key) => labelText(label, L.code, tariff.document.tariff.defaultLanguage ?? 'en', 'technical',
    tariff.document.tariff.languages ?? [], key && { catalogues: tariff.catalogues, key });
  const labelOf = (item) => {
    const base = tariff.index().owners.get(item);
    return text(item.label, base && `${base}.label`);
  };
  const number = (v, unit) => {
    if (unit !== undefined && UNITS[unit] === undefined) fail(`unknown unit ${unit}`);
    const n = new Intl.NumberFormat(L.code === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 2 }).format(v);
    return UNITS[unit] ? `${n}${unit === 'DD' ? '' : '\u00a0'}${UNITS[unit]}` : n;
  };
  // a table scrolls inside its own box on a narrow screen; `head` names the columns
  const table = (head, rows) => `  <div class="ptable"><table>
    <thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `\n      <tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
    </tbody>
  </table></div>`;

  // ---- the configuration
  const def = effectiveDefinition(tariff, input.product);
  const choiceLabel = (prop, id) => {
    const cv = choiceValues(tariff, prop).find((v) => v.id === id) ?? fail(`no choice ${id} in ${prop.id}`);
    const vf = prop.valuesFrom;
    const owner = tariff.index().owners.get(prop);
    const rowKey = vf && cv.row ? cv.row[tariff.document.tables[vf.table].key] : undefined;
    const key = rowKey !== undefined ? `tables.${vf.table}.rows.${keyPart(String(rowKey))}.${vf.label}` : owner && `${owner}.values.${keyPart(id)}.label`;
    return text(cv.label, key);
  };
  const shown = r.properties.filter((p) => p.visible && p.value !== null && p.value !== '');
  const settings = shown.slice(0, MAX_ROWS).map((p) => {
    const prop = def.properties.find((x) => x.id === p.id);
    const value = prop.type === 'choice' ? choiceLabel(prop, p.value)
      : prop.type === 'boolean' ? t(p.value ? 'fact_yes' : 'fact_no')
      : prop.type === 'number' ? number(p.value, prop.unit) : String(p.value);
    return [labelOf(prop), value, p.allowed ? String(p.allowed.length) : ''];
  });
  const hidden = shown.length - settings.length;

  // ---- the price: own lines, then one row per kind of sub-product, then the eco-contributions, which are outside the total
  const amount = (v) => money(v, slide.currency, L);
  const cents = (v) => Math.round(Number(v) * 100);
  const lines = r.lines.filter((l) => l.kind !== 'eco').map((l) => [l.label ?? l.id, l.amount]);
  const subs = new Map();
  for (const c of r.components) for (const i of c.instances) {
    const s = subs.get(i.product) ?? { n: 0, cents: 0 };
    subs.set(i.product, { n: s.n + 1, cents: s.cents + cents(i.total) });
  }
  for (const [id, s] of subs) lines.push([`${s.n}\u00a0× ${labelOf(tariff.document.products[id])}`, s.cents / 100]);
  const sum = lines.reduce((a, [, v]) => a + cents(v), 0);
  if (sum !== cents(r.total)) fail(`the price lines add up to ${sum / 100}, not to ${r.total}`);
  const ecoLabels = new Map();
  const readEco = (item) => {
    for (const l of item.lines) if (l.kind === 'eco') ecoLabels.set(l.scheme, l.label ?? l.id);
    for (const c of item.components) c.instances.forEach(readEco);
  };
  readEco(r);
  const priceRows = [...lines.map(([label, v]) => [label, amount(v)]), [t('fact_total'), amount(r.total)],
    ...(r.eco ?? []).map((e) => [t('fact_eco').replace('{label}', ecoLabels.get(e.scheme) ?? e.scheme), amount(e.total)])];

  // ---- measures, performances, certifications (an entry without a value says nothing: left out)
  const defs = [def];
  const readDefs = (item) => { for (const c of item.components) for (const i of c.instances) { defs.push(effectiveDefinition(tariff, i.product)); readDefs(i); } };
  readDefs(r);
  const measureRows = (r.measures ?? []).filter((m) => m.total !== null)
    .map((m) => [labelOf(defs.find((d) => d.measures.has(m.id)).measures.get(m.id)), number(m.total, m.unit)]);
  const perfRows = (r.performances ?? []).filter((p) => p.value !== null).map((p) => {
    const value = typeof p.value === 'number' ? number(p.value, p.unit) : p.value;
    return [labelOf(def.performances.get(p.id)), p.unitText ? `${value}\u00a0${p.unitText}` : value, p.standard ?? ''];
  });
  const certRows = (r.certifications ?? []).map((c) => [c.label ?? c.scheme, [c.reference, c.level].filter(Boolean).join(', ')]);

  // ---- an extract of the file: one choice setting and one rule, 15 to 30 lines, the most telling pair first
  const raw = doc.products[input.product];
  const telling = (p) => (p.values ?? []).some((v) => v.allowedWhen !== undefined) ? 2 : (p.values ?? []).some((v) => v.price !== undefined) ? 1 : 0;
  const props = (raw.properties ?? []).filter((p) => p.type === 'choice').sort((a, b) => telling(b) - telling(a));
  const rules = [...(raw.rules ?? [])].sort((a, b) => (b.effect === 'forbid') - (a.effect === 'forbid'));
  const extract = (p, rule) => pretty({ products: { [input.product]: { properties: [p], ...(rule ? { rules: [rule] } : {}) } } });
  // a long list of choices keeps its first ones only (the text says so)
  const short = props.flatMap((p) => [4, 3, 2].filter((n) => (p.values?.length ?? 0) > n).map((n) => ({ ...p, values: p.values.slice(0, n) })));
  const fits = ([p, rule]) => { const n = extract(p, rule).split('\n').length; return n >= 15 && n <= 30; };
  const pairs = (list) => [...list.flatMap((p) => rules.map((rule) => [p, rule])), ...list.map((p) => [p, null])];
  const pick = [...pairs(props), ...pairs(short)].find(fits) ?? fail('no extract of 15 to 30 lines');
  const cut = pick[0].values && pick[0].values.length < (props.find((p) => p.id === pick[0].id).values?.length ?? 0);
  const intro = t(pick[1] ? 'fact_file_both' : 'fact_file_property').replace('{property}', labelOf(def.properties.find((x) => x.id === pick[0].id)))
    + (cut ? ` ${t('fact_file_cut')}` : '');

  const casesFile = ['cases.json', 'conformance/cases.json'].map((f) => join(example, f)).find(existsSync);
  const nCases = casesFile ? json(casesFile).cases.filter((c) => c.input?.product === input.product).length : 0;
  const cases = nCases ? ` ${esc(nCases === 1 ? t('fact_cases_one') : t('fact_cases').replace('{n}', nCases))}` : '';

  const links = [['overview', 'guides/overview'], ['convert', 'guides/converting-existing-tariffs'], ['spec', 'specification/0.2/part-1'], ['print', 'print/gallery']]
    .map(([k, path]) => `    <li><a href="${L.base}/${path}/">${esc(t(`fact_l_${k}`))}</a>${L.code === 'fr' ? '\u00a0' : ''}: ${esc(t(`fact_l_${k}_d`))}</li>`).join('\n');

  const section = (title, body) => `  <h2>${esc(title)}</h2>\n${body}`;
  return [
    '  <div class="pfacts">',
    section(t('fact_config'), [`  <p>${esc(t('fact_config_intro'))}</p>`,
      table([t('fact_property'), t('fact_value'), t('fact_choices')], settings),
      ...(hidden ? [`  <p>${esc(hidden === 1 ? t('fact_more_one') : t('fact_more').replace('{n}', hidden))}</p>`] : [])].join('\n')),
    section(t('fact_price'), `  <p>${esc(t('fact_price_intro'))}</p>\n${table([t('fact_line'), t('fact_amount')], priceRows)}`),
    ...(measureRows.length ? [section(t('fact_measures'), table([t('fact_measure'), t('fact_value')], measureRows))] : []),
    ...(perfRows.length ? [section(t('fact_perf'), table([t('fact_perf_name'), t('fact_value'), t('fact_standard')], perfRows))] : []),
    ...(certRows.length ? [section(t('fact_certs'), table([t('fact_cert'), t('fact_reference')], certRows))] : []),
    section(t('fact_file'), `  <p>${esc(intro)}${cases}</p>\n  <pre data-json tabindex="0">${esc(extract(...pick))}</pre>`),
    section(t('fact_further'), `  <ul class="pkids">\n${links}\n  </ul>`),
    '  </div>',
  ].join('\n');
}
