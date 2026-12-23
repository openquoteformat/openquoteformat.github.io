// Two short guides, English and French: from a spreadsheet to the file, and how a width × height price grid is read.
// The grid and the option prices are those of the fictitious roller shutter of spec/examples/roller-shutter. Every JSON shown is
// written to a temporary folder and every price, message and command output is asked of the reference reader while the site is
// built; the build stops when a result differs from the value the page announces.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ctx, esc, page, emit } from './common.mjs';

export const TARIFF_GUIDES = [
  { route: '/guides/excel-to-json/',
    title: ['Excel price list to JSON, step by step', 'Tarif Excel en JSON, pas à pas'],
    h1: ['From an Excel price list to a JSON file', 'D’un tarif Excel à un fichier JSON'],
    desc: ['A width × height grid and three options in a spreadsheet, the OpenQuote Format JSON file they become, and the real output of the check.',
      'Une grille largeur × hauteur et trois options dans un tableur, le fichier JSON OpenQuote Format obtenu, et la vraie sortie du contrôle.'] },
  { route: '/guides/price-grid/',
    title: ['Width × height price grid in JSON', 'Grille de prix largeur × hauteur'],
    h1: ['The width × height price grid', 'La grille de prix largeur × hauteur'],
    desc: ['How a width × height price grid is read: between two sizes, empty cells, beyond the last size, more than two axes. With a full calculation.',
      'Comment lire une grille largeur × hauteur : entre deux cotes, cases vides, au-delà du maximum, plus de deux axes. Avec un calcul complet.'] },
];
const [G1, G2] = TARIFF_GUIDES;
const TOOLS = 'https://github.com/openquoteformat/tools/tree/main/reader';

// ---------- the reader ----------
const fail = (why) => { throw new Error(`tariff guides: ${why}`); };
const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${what}: expected ${JSON.stringify(want)}, obtained ${JSON.stringify(got)}`); };

/** JSON as a person would write it: an object or a list stays on one line when it fits. */
function pretty(v, pad = '', used = 0) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  const list = Array.isArray(v), inner = pad + '  ';
  const entries = list ? v.map((x) => [null, x]) : Object.entries(v);
  const flat = entries.map(([k, x]) => (k === null ? '' : `${JSON.stringify(k)}: `) + pretty(x, '', 1e9));
  const line = list ? `[${flat.join(', ')}]` : `{ ${flat.join(', ')} }`;
  if (used + pad.length + line.length <= 78 && !line.includes('\n')) return line;
  if (used === 1e9) return line;
  const body = entries.map(([k, x]) => { const key = k === null ? '' : `${JSON.stringify(k)}: `; return inner + key + pretty(x, inner, key.length); });
  return `${list ? '[' : '{'}\n${body.join(',\n')}\n${pad}${list ? ']' : '}'}`;
}

/** Runs the command line of the reader on files written in an empty folder; returns its exit code and what it printed. */
function oqf(files, args) {
  const dir = mkdtempSync(join(tmpdir(), 'oqf-guide-'));
  try {
    for (const [name, doc] of Object.entries(files)) writeFileSync(join(dir, name), pretty(doc) + '\n');
    const r = spawnSync(process.execPath, [join(ctx.ROOT, 'tools/reader/bin/oqf.js'), ...args], { cwd: dir, encoding: 'utf8' });
    return { status: r.status, out: (r.stdout + r.stderr).trimEnd() };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const transcript = (runs) => runs.map(([args, r]) => `$ node bin/oqf.js ${args.join(' ')}\n${r.out}`).join('\n\n');

export async function buildTariffGuides() {
  const { loadTariff, evaluate, validateTariff } = await import(pathToFileURL(join(ctx.ROOT, 'tools/reader/src/index.js')).href);
  const example = JSON.parse(readFileSync(join(ctx.ROOT, 'spec/examples/roller-shutter/tariff.json'), 'utf8'));
  const grid = example.tables.alu37_base;
  const [heights, widths] = grid.axes.map((a) => a.values);
  const surcharge = Object.fromEntries(example.blocks.vr_common.properties.find((p) => p.id === 'operation').values.map((v) => [v.id, v.price]));
  same('option prices of the example', [surcharge.crank, surcharge.wired, surcharge.radio], ['45.00', '129.00', '189.00']);
  same('grid extract of the example', grid.values.slice(0, 3).map((r) => r.slice(0, 4).map(Number)), [[150, 172, 198, 226], [171, 199, 231, 266], [194, 228, 267, 309]]);
  same('grid axes of the example', [heights, widths], [[1000, 1500, 2000, 2500, 3300], [800, 1200, 1600, 2000, 2500, 3100]]);

  for (const L of Object.values(ctx.LANGS)) {
    const i = L.i, tr = (en, fr) => (i ? fr : en);
    const own = (path) => `${L.base}${path}`;
    const loc = i ? 'fr-FR' : 'en-GB';
    const num = (v) => new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v));
    const eur = (v) => new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR' }).format(Number(v));
    const gap = (v) => (Number(v) > 0 ? '+' : '−') + eur(Math.abs(Number(v)));
    const mm = (v) => new Intl.NumberFormat(loc).format(v);
    const size = (w, h) => `${mm(w)} × ${mm(h)} mm`;

    // ---- the small tariff
    const names = { strap: tr('Strap', 'Sangle'), crank: tr('Winch and crank', 'Treuil et manivelle'), wired: tr('Wired motor', 'Moteur filaire'), radio: tr('Radio motor', 'Moteur radio') };
    const tariffOf = ({ rows, cols, values = null, lookup = 'ceil', limits = true, at = ['height', 'width'] }) => {
      const dim = (id, label, list) => ({ id, type: 'number', label, unit: 'MMT', min: 400, ...(limits ? { max: list.at(-1) } : {}), required: true });
      return {
        oqf: '0.4',
        tariff: { id: 'demo_guide', version: '2026.1', label: tr('Demo shutter (fictitious)', 'Volet de démonstration (fictif)'), currency: 'EUR', defaultLanguage: L.code, defaultDiscountCode: 'shutter' },
        supplier: { id: 'demo', name: tr('Demo Shutters (fictitious)', 'Volets Démo (fictif)') },
        discountCodes: [{ id: 'shutter', label: tr('Roller shutters', 'Volets roulants') }],
        products: { vr_alu37: {
          label: tr('Roller shutter, 37 mm slats', 'Volet roulant, lames de 37 mm'),
          properties: [
            dim('width', tr('Width', 'Largeur'), widths.slice(0, cols)),
            dim('height', tr('Height', 'Hauteur'), heights.slice(0, rows)),
            { id: 'operation', type: 'choice', label: tr('Operation', 'Manœuvre'), required: true, default: 'strap',
              values: Object.keys(names).map((id) => ({ id, label: names[id], ...(surcharge[id] ? { price: surcharge[id] } : {}) })) },
          ],
          lines: [{ id: 'base', kind: 'base', label: tr('Roller shutter', 'Volet roulant'), price: { grid: 'base', at } }],
        } },
        tables: { base: { type: 'grid',
          axes: [{ id: 'height', values: heights.slice(0, rows), lookup }, { id: 'width', values: widths.slice(0, cols), lookup }],
          values: values ?? grid.values.slice(0, rows).map((r) => r.slice(0, cols)) } },
      };
    };
    const price = (doc, w, h, operation = 'strap') => {
      const t = loadTariff(doc), v = validateTariff(t);
      if (v.errors.length) fail(`invalid tariff: ${v.errors.map((e) => e.message).join('; ')}`);
      return evaluate(t, { product: 'vr_alu37', values: { width: w, height: h, operation } });
    };
    const base = (r) => r.lines.find((l) => l.id === 'base')?.amount ?? null;
    const caseOf = (id, width, height, operation, total) => ({ id, input: { product: 'vr_alu37', values: { width, height, operation } }, expect: { status: 'ok', total } });
    const clean = (files, names_) => {
      const v = oqf(files, ['validate', names_[0]]);
      same('validate', v, { status: 0, out: 'valid (0 warning(s))' });
      const t = oqf(files, ['test', ...names_]);
      same(`test (${t.out})`, t.status, 0);
      return transcript([[['validate', names_[0]], v], [['test', ...names_], t]]);
    };

    const code = (s) => `<pre tabindex="0"><code>${esc(s)}</code></pre>`;
    const tbl = (label, head, rows) => `<div class="tbl" tabindex="0" role="region" aria-label="${esc(label)}"><table><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>
${rows.map(([first, ...cells]) => `<tr><th scope="row" style="white-space:normal">${esc(first)}</th>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}</tbody></table></div>`;
    const viewer = `/viewer/#example=roller-shutter&amp;product=vr_alu37&amp;v.width=1200&amp;v.height=1400&amp;v.operation=radio${i ? '&amp;ui=fr&amp;lang=fr' : ''}`;
    const status = tr('All suppliers and prices here are fictitious. OpenQuote Format 0.4 is a working draft: the format can change before 1.0.',
      'Fournisseur et prix sont fictifs. OpenQuote Format 0.4 est un brouillon de travail : le format peut changer avant la 1.0.');
    const reader = tr(`The commands are those of the <a href="${TOOLS}">reference reader</a> (Node 22 or later, nothing to install), run from its folder with the files saved there. The output below is the one obtained when this page was built.`,
      `Les commandes sont celles du <a href="${TOOLS}">lecteur de référence</a>, dont les messages sont en anglais (Node 22 ou plus récent, rien à installer), lancées depuis son dossier où les fichiers sont enregistrés. La sortie ci-dessous est celle obtenue à la construction de cette page.`);
    const tryIt = `<p><a href="${viewer}">${tr(`Configure the example shutter (${size(1200, 1400)}, radio motor)`, `Configurer le volet d’exemple (${size(1200, 1400)}, moteur radio)`)} →</a><br>${tr(
      'The full example has more options and rules than this page, and shows an eco-contribution apart from the total.',
      'L’exemple complet a plus d’options et de règles que cette page, et affiche une éco-contribution à part du total.')}</p>`;
    const out = (g, main) => emit(L, g.route, page({ L, route: g.route, nav: 'guides', title: g.title[i], h1: g.h1[i], desc: g.desc[i],
      crumbs: [['Guides', own('/guides/')]],
      main: `<p class="meta-line"><a href="${own('/guides/')}">← ${tr('All guides', 'Tous les guides')}</a></p><h1>${esc(g.h1[i])}</h1>\n${main}\n<p class="meta-line">${status}</p>` }));

    // ================= guide 1: the spreadsheet and the file =================
    {
      const doc = tariffOf({ rows: 3, cols: 4 });
      const r = price(doc, 1200, 1400, 'radio');
      same('1200 x 1400, radio', [r.status, base(r), r.total], ['ok', '199.00', '388.00']);
      const cases = { oqf: '0.4', cases: [caseOf('radio-1200x1400', 1200, 1400, 'radio', '388.00'), caseOf('crank-800x1000', 800, 1000, 'crank', '195.00'), caseOf('strap-2000x2000', 2000, 2000, 'strap', '309.00')] };
      const good = clean({ 'shutter.json': doc, 'cases.json': cases }, ['shutter.json', 'cases.json']);
      // the same file with one cell typed wrong: what the check says
      const typo = structuredClone(doc); typo.tables.base.values[1][1] = '189.00';
      const bad = oqf({ 'shutter.json': typo, 'cases.json': cases }, ['test', 'shutter.json', 'cases.json']);
      if (bad.status !== 1 || !bad.out.includes('FAIL radio-1200x1400') || !bad.out.includes('378.00')) fail(`the wrong cell is not reported as announced: ${bad.out}`);

      const sheetHead = ['', 'A', 'B', 'C', 'D', 'E'];
      const sheet = [['1', tr('Height \\ Width', 'Hauteur \\ Largeur'), ...widths.slice(0, 4).map(mm)],
        ...doc.tables.base.values.map((row, n) => [String(n + 2), mm(heights[n]), ...row.map(num)])];
      const options = [['1', tr('Operation', 'Manœuvre'), tr('Surcharge', 'Supplément')], ['2', names.strap, tr('included', 'compris')],
        ...['crank', 'wired', 'radio'].map((id, n) => [String(n + 3), names[id], num(surcharge[id])])];
      const map = [
        [tr('Row and column headings', 'En-têtes de lignes et de colonnes'), tr('The values of the two axes of a grid', 'Les valeurs des deux axes d’une grille')],
        [tr('The cells of the grid', 'Les cases de la grille'), tr('values: one list per height, one amount per width', 'values : une liste par hauteur, un montant par largeur')],
        [tr('An option and its surcharge', 'Une option et son supplément'), tr('A value of a choice property, with its price', 'Une valeur d’une propriété à choix, avec son prix')],
        [tr('“The price is the cell plus the option”', '« Le prix est la case plus l’option »'), tr('A base line that reads the grid; each priced choice adds its own line', 'Une ligne de base qui lit la grille ; chaque choix chiffré ajoute sa ligne')],
      ];
      const lines = r.lines.map((l) => [l.label ?? l.id, eur(l.amount)]);
      out(G1, `<p class="lead2">${tr('A price list in a spreadsheet: a width × height grid and three options. Here is the file it becomes, then the check that compares its prices with the spreadsheet.',
        'Un tarif dans un tableur : une grille largeur × hauteur et trois options. Voici le fichier obtenu, puis le contrôle qui compare ses prix à ceux du tableur.')}</p>
<h2 id="sheet">${tr('1. The spreadsheet', '1. Le tableur')}</h2>
<p>${tr('First sheet: the price of the shutter, excluding tax, in euros. Sizes in millimetres.', 'Première feuille : le prix du volet, hors taxes, en euros. Cotes en millimètres.')}</p>
${tbl(tr('Price grid sheet', 'Feuille de la grille de prix'), sheetHead, sheet)}
<p>${tr('Second sheet: the operation of the shutter.', 'Seconde feuille : la manœuvre du volet.')}</p>
${tbl(tr('Options sheet', 'Feuille des options'), ['', 'A', 'B'], options)}
<h2 id="decide">${tr('2. What the spreadsheet does not say', '2. Ce que le tableur ne dit pas')}</h2>
<p>${tr('Ask the person who owns the price list before typing anything.', 'Demandez à la personne responsable du tarif avant de saisir.')}</p>
<ul>
<li>${tr('Which price applies between two sizes? Here: the next size up (<code>"lookup": "ceil"</code>).', 'Quel prix entre deux cotes ? Ici : la cote immédiatement supérieure (<code>"lookup": "ceil"</code>).')}</li>
<li>${tr('What does an empty cell mean? Usually “not made”: write <code>null</code>, never 0.', 'Que veut dire une case vide ? En général « non réalisable » : écrivez <code>null</code>, jamais 0.')}</li>
<li>${tr('What are the smallest and largest sizes accepted? Here 400 mm, and the last size of the grid.', 'Quelles sont les cotes minimale et maximale ? Ici 400 mm, et la dernière cote de la grille.')}</li>
</ul>
<h2 id="file">${tr('3. The file', '3. Le fichier')}</h2>
<p>${tr('This is the whole price list, saved as <code>shutter.json</code>. Amounts are written as texts with a decimal point, such as <code>"199.00"</code>.',
  'Voici le tarif entier, enregistré sous le nom <code>shutter.json</code>. Les montants sont des textes avec un point décimal, comme <code>"199.00"</code>.')}</p>
${code(pretty(doc))}
${tbl(tr('From the spreadsheet to the file', 'Du tableur au fichier'), [tr('In the spreadsheet', 'Dans le tableur'), tr('In the file', 'Dans le fichier')], map)}
<h2 id="cases">${tr('4. A few prices worked out by hand', '4. Quelques prix calculés à la main')}</h2>
<p>${tr(`Read them in the spreadsheet, not in the file. For ${size(1200, 1400)} with the radio motor: 1,400 is between 1,000 and 1,500, so row 1,500; the cell is ${num(199)}; add ${num(surcharge.radio)}; the price is ${num(388)}. Save them as <code>cases.json</code>.`,
  `Lisez-les dans le tableur, pas dans le fichier. Pour ${size(1200, 1400)} avec le moteur radio : 1\u00a0400 est entre 1\u00a0000 et 1\u00a0500, donc la ligne 1\u00a0500 ; la case vaut ${num(199)} ; ajoutez ${num(surcharge.radio)} ; le prix est ${num(388)}. Enregistrez-les dans <code>cases.json</code>.`)}</p>
${code(pretty(cases))}
<h2 id="check">${tr('5. The check', '5. Le contrôle')}</h2>
<p>${reader}</p>
${code(good)}
<p>${tr(`Now the same file with one cell typed wrong, ${num(189)} instead of ${num(199)}. The check names the case and the difference.`,
  `Le même fichier avec une case mal saisie, ${num(189)} au lieu de ${num(199)}. Le contrôle nomme le cas et l’écart.`)}</p>
${code(transcript([[['test', 'shutter.json', 'cases.json'], bad]]))}
<p>${tr('Three cases do not check every cell. For a real price list, take cases from several rows, columns and options, from existing quotes if you have them.',
  'Trois cas ne vérifient pas toutes les cases. Pour un vrai tarif, prenez des cas dans plusieurs lignes, colonnes et options, tirés de devis existants si vous en avez.')}</p>
<h2 id="price">${tr('6. The price, line by line', '6. Le prix, ligne par ligne')}</h2>
<p>${tr(`What the reader computes for ${size(1200, 1400)} with the radio motor.`, `Ce que le lecteur calcule pour ${size(1200, 1400)} avec le moteur radio.`)}</p>
${tbl(tr('Price lines', 'Lignes de prix'), [tr('Line', 'Ligne'), tr('Amount', 'Montant')], [...lines, ['Total', eur(r.total)]])}
<h2 id="next">${tr('Next', 'Pour continuer')}</h2>
<ul>
<li><a href="${own(G2.route)}">${esc(G2.h1[i])}</a>${tr(': between two sizes, empty cells, reading errors', ' : entre deux cotes, cases vides, erreurs de lecture')}</li>
<li><a href="${own('/guides/converting-existing-tariffs/')}">${tr('Converting existing price lists', 'Convertir un tarif existant')}</a>${tr(': larger price lists, and how to prove the result', ' : les tarifs plus grands, et comment prouver le résultat')}</li>
</ul>
${tryIt}`);
    }

    // ================= guide 2: reading a grid =================
    {
      const doc = tariffOf({ rows: heights.length, cols: widths.length });
      const gridRows = heights.map((h, n) => [mm(h), ...grid.values[n].map((v) => (v === null ? '—' : num(v)))]);
      // the three ways of reading between two sizes
      const sizes = [[1200, 1400], [1300, 1400], [1200, 1500]];
      const modes = { ceil: ['199.00', '231.00', '199.00'], floor: ['172.00', '172.00', '199.00'], exact: [null, null, '199.00'] };
      const got = Object.fromEntries(Object.keys(modes).map((m) => [m, sizes.map(([w, h]) => base(price(tariffOf({ rows: heights.length, cols: widths.length, lookup: m }), w, h)))]));
      same('lookup modes', got, modes);
      const none = tr('no price', 'pas de prix');
      const modeRows = [
        ['ceil', tr('the next size up (default)', 'la cote immédiatement supérieure (par défaut)')],
        ['floor', tr('the next size down', 'la cote immédiatement inférieure')],
        ['exact', tr('only a size written in the grid', 'seulement une cote écrite dans la grille')],
      ].map(([m, label]) => [m, label, ...got[m].map((v) => (v === null ? none : num(v)))]);

      // empty cell
      const empty = price(doc, 3100, 2500, 'radio');
      same('empty cell', [empty.status, base(empty), empty.total, empty.messages.map((m) => m.code)], ['blocked', null, null, ['price-unavailable']]);
      const zero = structuredClone(doc); zero.tables.base.values = zero.tables.base.values.map((r) => r.map((v) => v ?? '0.00'));
      const zeroR = price(zero, 3100, 2500, 'radio');
      same('empty cell written 0', [zeroR.status, zeroR.total], ['ok', '189.00']);
      // beyond the last size, below the first
      const open = tariffOf({ rows: heights.length, cols: widths.length, limits: false });
      const wide = price(open, 3200, 1400), capped = price(doc, 3200, 1400), narrow = price(doc, 700, 1400);
      same('beyond the grid, no max', [wide.status, base(wide), wide.messages.map((m) => m.code)], ['blocked', null, ['price-unavailable']]);
      same('beyond the max', [capped.status, capped.messages.map((m) => m.code)], ['blocked', ['out-of-range', 'price-unavailable']]);
      same('below the first size', base(narrow), '171.00');
      const messages = (r) => r.messages.map((m) => `${m.code.padEnd(18)} ${m.text}`).join('\n');

      // three axes: the operation as a text axis, strap and radio only
      const cube = tariffOf({ rows: 2, cols: 2 });
      const prod = cube.products.vr_alu37;
      prod.properties[2].values = ['strap', 'radio'].map((id) => ({ id, label: names[id] }));
      prod.lines[0].price.at = ['operation', 'height', 'width'];
      const small = grid.values.slice(0, 2).map((r) => r.slice(0, 2));
      cube.tables.base.axes.unshift({ id: 'operation', type: 'text', values: ['strap', 'radio'] });
      cube.tables.base.values = [small, small.map((r) => r.map((v) => (Number(v) + Number(surcharge.radio)).toFixed(2)))];
      same('three axes', price(cube, 1200, 1400, 'radio').total, '388.00');

      // the complete calculation
      const full = price(doc, 1200, 1400, 'radio');
      same('complete calculation', [base(full), full.total], ['199.00', '388.00']);
      const cases = { oqf: '0.4', cases: [caseOf('radio-1200x1400', 1200, 1400, 'radio', '388.00')] };
      const good = clean({ 'grid.json': doc, 'cases.json': cases }, ['grid.json', 'cases.json']);

      // the cell is not the price of the item: the full example, where the default operation of a large shutter is a motor
      const big = evaluate(loadTariff(join(ctx.ROOT, 'spec/examples/roller-shutter/tariff.json')), { product: 'vr_alu37', values: { width: 2500, height: 2500 } });
      const eco = big.lines.find((l) => l.kind === 'eco')?.amount;
      same('large shutter of the example', [big.status, base(big), big.properties.find((p) => p.id === 'operation').value, big.total, eco], ['ok', '416.00', 'radio', '605.00', '2.10']);

      // reading errors, on 1200 x 1400 with the radio motor
      const swapped = price(tariffOf({ rows: heights.length, cols: widths.length, at: ['width', 'height'] }), 1200, 1400, 'radio');
      const down = price(tariffOf({ rows: heights.length, cols: widths.length, lookup: 'floor' }), 1200, 1400, 'radio');
      // straight line between the rows 1,000 and 1,500 of the column 1,200, then the option: not something a grid does
      const between = (Math.round((172 + (199 - 172) * (1400 - 1000) / 500) * 100) + Number(surcharge.radio) * 100) / 100;
      const forgotten = price(doc, 1200, 1400, 'strap');
      same('reading errors', [swapped.total, down.total, between, forgotten.total], ['420.00', '361.00', 382.6, '199.00']);
      const errors = [
        [tr('Rows and columns swapped', 'Lignes et colonnes inversées'), swapped.total],
        [tr('Rounding the height down', 'Hauteur arrondie au-dessous'), down.total],
        [tr('Averaging between two rows', 'Moyenne entre deux lignes'), between],
        [tr('Radio motor forgotten', 'Moteur radio oublié'), forgotten.total],
      ].map(([label, v]) => [label, eur(v), gap(Number(v) - Number(full.total))]);

      out(G2, `<p class="lead2">${tr('A price grid gives a price for a width and a height. The questions that change the amount of a quote are all around it: between two sizes, in an empty cell, beyond the edge.',
        'Une grille donne un prix pour une largeur et une hauteur. Les questions qui changent le montant d’un devis sont autour : entre deux cotes, sur une case vide, au-delà du bord.')}</p>
<h2 id="read">${tr('How to read it', 'Comment la lire')}</h2>
<p>${tr('The fictitious 37 mm roller shutter, price excluding tax in euros. Heights in rows, widths in columns, in millimetres. A dash is an empty cell.',
  'Le volet roulant fictif à lames de 37 mm, prix hors taxes en euros. Hauteurs en lignes, largeurs en colonnes, en millimètres. Un tiret est une case vide.')}</p>
${tbl(tr('Price grid', 'Grille de prix'), [tr('Height \\ Width', 'Hauteur \\ Largeur'), ...widths.map(mm)], gridRows)}
<p>${tr('In the file, the order of the axes gives the order of the lists: here one list per height, and in it one amount per width. The product reads it with <code>"at": ["height", "width"]</code>.',
  'Dans le fichier, l’ordre des axes donne l’ordre des listes : ici une liste par hauteur, et dedans un montant par largeur. Le produit la lit avec <code>"at": ["height", "width"]</code>.')}</p>
${code(pretty({ tables: doc.tables }))}
<h2 id="between">${tr('Between two sizes', 'Entre deux cotes')}</h2>
<p>${tr('Each axis says how it is read, with <code>lookup</code>. The table shows the cell read for three sizes.',
  'Chaque axe dit comment il se lit, avec <code>lookup</code>. Le tableau montre la case lue pour trois cotes.')}</p>
${tbl(tr('The three ways of reading an axis', 'Les trois façons de lire un axe'), ['lookup', tr('Size taken', 'Cote retenue'), ...sizes.map(([w, h]) => `${mm(w)} × ${mm(h)}`)], modeRows)}
<p>${tr('A size written in the grid stays on its own row or column: 1,500 is read on row 1,500. Nothing is ever averaged between two cells.',
  'Une cote écrite dans la grille reste sur sa ligne ou sa colonne : 1\u00a0500 se lit sur la ligne 1\u00a0500. Il n’y a jamais de moyenne entre deux cases.')}</p>
<h2 id="empty">${tr('Empty cells', 'Cases vides')}</h2>
<p>${tr(`An empty cell is written <code>null</code>: there is no price. For ${size(3100, 2500)}, the reader blocks the configuration and gives no total. Its message:`,
  `Une case vide s’écrit <code>null</code> : il n’y a pas de prix. Pour ${size(3100, 2500)}, le lecteur bloque la configuration et ne donne pas de total. Son message, en anglais :`)}</p>
${code(messages(empty))}
<p>${tr(`Written 0 instead, the same file would quote ${eur(zeroR.total)}, the radio motor alone, for a shutter that is not made. Better still, add a <a href="${own('/specification/0.4/part-1/')}">rule</a> that says why, in words the customer understands.`,
  `Écrite 0, la même case donnerait un devis de ${eur(zeroR.total)}, le moteur radio seul, pour un volet qui ne se fabrique pas. Mieux encore : ajoutez une <a href="${own('/specification/0.4/part-1/')}">règle</a> qui dit pourquoi, avec des mots que le client comprend.`)}</p>
<h2 id="beyond">${tr('Beyond the edges', 'Au-delà des bords')}</h2>
<p>${tr(`After the last size there is no price either: a grid is never extended. Without a maximum on the property, a ${mm(3200)} mm width gives this.`,
  `Après la dernière cote, pas de prix non plus : une grille ne se prolonge jamais. Sans maximum sur la propriété, une largeur de ${mm(3200)} mm donne ceci.`)}</p>
${code(messages(wide))}
<p>${tr(`With <code>"max": ${widths.at(-1)}</code> on the width, the reader also says which value is out of range.`, `Avec <code>"max": ${widths.at(-1)}</code> sur la largeur, le lecteur dit en plus quelle valeur dépasse.`)}</p>
${code(messages(capped))}
<p>${tr(`Below the first size, it is the opposite: with <code>ceil</code>, a ${mm(700)} mm width is priced as ${mm(800)} mm (${eur(base(narrow))} for a height of ${mm(1400)} mm). Set a <code>min</code> to refuse the sizes you do not make.`,
  `Avant la première cote, c’est l’inverse : avec <code>ceil</code>, une largeur de ${mm(700)} mm est chiffrée comme ${mm(800)} mm (${eur(base(narrow))} pour une hauteur de ${mm(1400)} mm). Posez un <code>min</code> pour refuser ce que vous ne fabriquez pas.`)}</p>
<h2 id="axes">${tr('More than two axes', 'Plus de deux axes')}</h2>
<p>${tr('A grid has one to eight axes, and an axis can be a choice. Here the operation is the first one: one width × height grid for the strap, one for the radio motor, on a small extract. This is useful when the surcharge changes with the size; when it does not, an option price is shorter.',
  'Une grille a de un à huit axes, et un axe peut être un choix. Ici la manœuvre est le premier : une grille largeur × hauteur pour la sangle, une pour le moteur radio, sur un petit extrait. C’est utile quand le supplément change avec la taille ; sinon, un prix sur l’option est plus court.')}</p>
${code(pretty({ lines: prod.lines, tables: cube.tables }))}
<p>${tr(`For ${size(1200, 1400)} with the radio motor, this grid gives ${eur(388)} too.`, `Pour ${size(1200, 1400)} avec le moteur radio, cette grille donne aussi ${eur(388)}.`)}</p>
<h2 id="calc">${tr('A complete calculation', 'Un calcul complet')}</h2>
<p>${tr(`A shutter of ${size(1200, 1400)} with a radio motor.`, `Un volet de ${size(1200, 1400)} avec moteur radio.`)}</p>
<ol>
<li>${tr('Width 1,200: it is written in the grid.', 'Largeur 1\u00a0200 : elle est écrite dans la grille.')}</li>
<li>${tr('Height 1,400: not written; the next size up is 1,500.', 'Hauteur 1\u00a0400 : absente ; la cote supérieure est 1\u00a0500.')}</li>
<li>${tr(`Cell: ${eur(base(full))}.`, `Case lue : ${eur(base(full))}.`)}</li>
<li>${tr(`Radio motor: ${eur(surcharge.radio)} more.`, `Moteur radio : ${eur(surcharge.radio)} en plus.`)}</li>
<li>${tr(`Total: <b>${eur(full.total)}</b> excluding tax.`, `Total : <b>${eur(full.total)}</b> hors taxes.`)}</li>
</ol>
<p>${tr('The file checked below, <code>grid.json</code>, holds the whole grid above, the two sizes, the operation and one line that reads the grid.',
  'Le fichier contrôlé ci-dessous, <code>grid.json</code>, contient toute la grille ci-dessus, les deux cotes, la manœuvre et une ligne qui lit la grille.')} <a href="${own(G1.route)}">${tr('See such a file in full', 'Voir un tel fichier en entier')}</a>.</p>
<p>${reader}</p>
${code(good)}
<h2 id="cell">${tr('The cell is not always the price of the item', 'La case n’est pas toujours le prix de l’article')}</h2>
<p>${tr(`In the full example, above 6 m² the operation chosen by default is the radio motor. For ${size(2500, 2500)} the cell reads ${eur(base(big))}, but the total of the item is <b>${eur(big.total)}</b>: the motor is added. The eco-contribution, ${eur(eco)}, is shown apart from that total.`,
  `Dans l’exemple complet, au-dessus de 6 m², la manœuvre choisie par défaut est le moteur radio. Pour ${size(2500, 2500)}, la case vaut ${eur(base(big))}, mais le total de l’article est de <b>${eur(big.total)}</b> : le moteur s’ajoute. L’éco-contribution, ${eur(eco)}, est affichée à part de ce total.`)}</p>
<h2 id="errors">${tr('Classic reading errors', 'Les erreurs de lecture classiques')}</h2>
<p>${tr(`Same shutter, ${size(1200, 1400)} with the radio motor: the right total is ${eur(full.total)}.`, `Même volet, ${size(1200, 1400)} avec moteur radio : le bon total est de ${eur(full.total)}.`)}</p>
${tbl(tr('Reading errors and what they cost', 'Erreurs de lecture et leur coût'), [tr('Error', 'Erreur'), tr('Total obtained', 'Total obtenu'), tr('Difference', 'Écart')], errors)}
<h2 id="next">${tr('Next', 'Pour continuer')}</h2>
<ul>
<li><a href="${own(G1.route)}">${esc(G1.h1[i])}</a>${tr(': the whole file and its check', ' : le fichier entier et son contrôle')}</li>
<li><a href="${own('/guides/converting-existing-tariffs/')}">${tr('Converting existing price lists', 'Convertir un tarif existant')}</a></li>
<li><a href="${own('/specification/0.4/part-1/')}">${tr('Specification, part 1', 'Spécification, partie 1')}</a>${tr(': section 7.1 defines the grid', ' : la section 7.1 définit la grille')}</li>
</ul>
${tryIt}`);
    }
  }
}
