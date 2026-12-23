// Function reference: one page per function, from the catalogue spec/print/0.4/functions.json. Every example is shown with
// its template, its expected output, and the output RENDERED by the print library at build time, inserted in a sandboxed
// preview that uses the print style sheet. The build fails when a function has no example, or when an example does not
// render to what the catalogue says.
import { readFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ctx, esc, escText, page, emit } from './common.mjs';
import { loadMarkdownIt } from './markdown.mjs';

const CAT = {
  find: ['Finding things in the tariff', 'Retrouver des éléments du tarif'], price: ['Amounts', 'Montants'], format: ['Number and unit formats', 'Formats de nombre et d’unité'],
  explain: ['Explanations and worked examples', 'Explications et exemples chiffrés'], option: ['Options', 'Options'], table: ['Tables', 'Tableaux'], image: ['Images', 'Images'],
  text: ['Small marks and notes', 'Petites marques et notes'], document: ['Document functions (QR code, PDF fields)', 'Fonctions de document (QR code, champs PDF)'],
  factory: ['Supplier order forms (factory module)', 'Bons de commande fournisseur (module usine)'],
};
// what a function returns: a block of HTML or a piece of text (shown translated)
const RET = { block: ['block', 'bloc'], inline: ['inline', 'en ligne'], text: ['text', 'texte'], object: ['object', 'objet'], boolean: ['boolean', 'booléen'] };
const KIND = { tag: ['tag', 'balise'], filter: ['filter', 'filtre'] };
// search descriptions written by hand where the catalogue summary would be cut in the middle of a sentence
const DESC = {
  field: ['Form field tag: an input on screen and a real PDF form field after post-processing (text, list, check box, radio), with an optional calculation.',
    'Balise de champ de formulaire : un champ à l’écran, un vrai champ dans le PDF (texte, liste, case à cocher, radio), avec un calcul facultatif.'],
  matrix: ['Ready-to-print table from one or several price grids of the package: groups side by side, colour zones, row and column selection, prices from the reader.',
    'Tableau prêt à imprimer tiré d’une ou plusieurs grilles du paquet : groupes côte à côte, zones de couleur, sélection, prix demandés au lecteur.'],
};
const T = {
  h1: ['Function reference', 'Référence des fonctions'],
  desc: ['Every tag and filter of the OpenQuote Format print templates: parameters, French alias, examples and rendered result.', 'Toutes les balises et tous les filtres des gabarits d’impression OpenQuote Format : paramètres, alias français, exemples et résultat rendu.'],
  title: ['Print template functions', 'Fonctions des gabarits d’impression'],
  lead: ['The print templates (Part 3) call small functions: filters that find or format a value, tags that write a block. This reference is generated from the function catalogue, the same file that the print tool and its tests read. Every example below was rendered when this site was built, with the print library, on a fictitious example package, and compared with the expected output.', 'Les gabarits d’impression (partie 3) appellent de petites fonctions : des filtres qui trouvent ou mettent en forme une valeur, des balises qui écrivent un bloc. Cette référence est générée depuis le catalogue des fonctions, le même fichier que lisent l’outil d’impression et ses tests. Chaque exemple ci-dessous a été rendu à la construction du site, avec la bibliothèque d’impression, sur un paquet d’exemple fictif, et comparé à la sortie attendue.'],
  search: ['Filter the functions…', 'Filtrer les fonctions…'], all: ['all', 'toutes'],
  alias: ['French alias', 'Alias français'], rights: ['Rights', 'Droits'], none: ['none', 'aucun'],
  params: ['Parameters', 'Paramètres'], noparams: ['This function has no parameter.', 'Cette fonction n’a aucun paramètre.'],
  th: [['Parameter', 'French alias', 'Type', 'Required', 'Default', 'Values', 'Meaning'], ['Paramètre', 'Alias français', 'Type', 'Obligatoire', 'Défaut', 'Valeurs', 'Rôle']],
  yes: ['yes', 'oui'], source: ['source', 'source'], depends: ['depends on', 'dépend de'], oneof: ['one of', 'parmi'], dyn: ['any property of the product', 'toute propriété du produit'],
  position: ['Position of unnamed values', 'Position des valeurs sans nom'], writes: ['Writes', 'Écrit'], classes: ['Classes', 'Classes CSS'],
  short: ['Short syntax', 'Syntaxe courte'], shortp: ['In Markdown pages, written as a block; the unnamed values are read in this order:', 'Dans les pages Markdown, écrite comme un bloc ; les valeurs sans nom se lisent dans cet ordre :'],
  syntax: ['How to write it', 'Comment l’écrire'], examples: ['Examples', 'Exemples'], template: ['Template', 'Gabarit'], expected: ['Expected output', 'Sortie attendue'],
  contains: ['The output contains', 'La sortie contient'], rendered: ['Rendered', 'Rendu'], pkg: ['Package', 'Paquet'],
  annex: ['Annex A entry', 'Entrée de l’annexe A'], part3: ['Part 3, templates', 'Partie 3, gabarits'], all_fn: ['All functions', 'Toutes les fonctions'],
  count: ['{n} functions · {e} examples, each rendered in English and French', '{n} fonctions · {e} exemples, chacun rendu en français et en anglais'],
  ex1: ['example', 'exemple'], exn: ['examples', 'exemples'],
};
const t = (k, L) => T[k][L.i];
/** What the page is about, in one sentence: a heading made of a bare name says nothing by itself. */
const whatIs = (list, L) => {
  const { name, aliases, category } = list[0], both = list.length > 1, n = `<code>${escText(name)}</code>`, same = aliases.fr === name;
  const kinds = list.map((f) => (L.i ? (f.kind === 'tag' ? 'une balise' : 'un filtre') : `a ${f.kind}`));
  const kind = both ? (L.i ? `à la fois ${kinds.join(' et ')}` : `both ${kinds.join(' and ')}`) : kinds[0];
  const alias = same ? (L.i ? 'Son alias français est identique à son nom.' : 'Its French alias is the same word.') : `${L.i ? 'Son alias français est' : 'Its French alias is'} <code>${escText(aliases.fr)}</code>.`;
  return L.i ? `${n} est ${kind} des gabarits d’impression OpenQuote Format, dans la catégorie « ${esc(CAT[category][1])} ». ${alias}`
    : `${n} is ${kind} of the OpenQuote Format print templates, in the category “${esc(CAT[category][0])}”. ${alias}`;
};
/** The description of a page for search results: the whole sentences that fit, otherwise a cut between two words. */
const short = (s, n = 158) => {
  if (s.length <= n) return s;
  const end = Math.max(...['. ', '! ', '? '].map((p) => s.lastIndexOf(p, n - 1)));
  return end > 60 ? s.slice(0, end + 1) : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[\s,;:.(]+$/, '') + '…';
};

export const CATEGORY_LABELS = CAT;
const PREVIEW_CSS = `body{margin:10px 12px;background:#fff;color:#111;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}`;

export async function buildFunctions() {
  const { SITE, ROOT, GH, LANGS } = ctx;
  const problems = [];
  const cat = JSON.parse(readFileSync(join(ROOT, 'spec/print/0.4/functions.json'), 'utf8'));
  const MarkdownIt = loadMarkdownIt(ROOT);
  const md = new MarkdownIt({ html: false });
  const inline = (s) => md.renderInline(s);
  const printLib = await import(pathToFileURL(join(ROOT, 'tools/print/src/node.js')).href);
  // the functions of the order forms (Part 4) are those of the factory tool: registered on the same engine, with the tables of the package
  const factoryTags = await import(pathToFileURL(join(ROOT, 'tools/factory/src/tags.js')).href), { loadFactoryPackage } = await import(pathToFileURL(join(ROOT, 'tools/factory/src/package.js')).href);
  const withForms = (node, base, lang) => {
    const tables = existsSync(join(base, 'factory')) ? loadFactoryPackage(base).factory.tables : {}, errors = [];
    factoryTags.registerTags(node.api, factoryTags.createView(node.api, { tables, locale: lang, defaultLocale: 'en', image: (x) => x, badChar: () => null, errors }));
    return node;
  };
  // the style of the preview: the print style sheet of the tool, copied to the site
  mkdirSync(join(SITE, 'print'), { recursive: true });
  copyFileSync(join(ROOT, 'tools/print/shared/oqf-print.css'), join(SITE, 'print', 'oqf-print.css'));
  const media = join(SITE, 'print', 'fn-media');
  rmSync(media, { recursive: true, force: true });

  const opened = new Map();
  const open = async (pkg, lang) => {
    const key = pkg + lang;
    if (!opened.has(key)) {
      const base = join(ROOT, 'spec/examples', basename(pkg));
      opened.set(key, withForms(await printLib.open(existsSync(join(base, 'manifest.json')) ? base : join(base, 'tariff.json'), { language: lang }), base, lang));
    }
    return opened.get(key);
  };
  const exampleHtml = (html, pkg) => html.replace(/(src|href)="images\/([^"]+)"/g, (m, attr, name) => {
    const base = join(ROOT, 'spec/examples', basename(pkg));
    const src = [join(base, 'media', name), join(base, 'print/images', name)].find(existsSync);
    if (!src) { problems.push(`function preview: image ${name} not found in ${pkg}`); return m; }
    mkdirSync(join(media, basename(pkg)), { recursive: true });
    copyFileSync(src, join(media, basename(pkg), name));
    return `${attr}="/print/fn-media/${basename(pkg)}/${name}"`;
  });
  // a filter that gives an amount writes a marked element; an example that expects the bare text is compared without the mark
  const norm = (s) => s.replace(/<span class="oqf-price" data-oqf="filter"[^>]*>([^<]*)<\/span>/g, '$1');

  // ---- render every example in both languages; the build refuses any gap
  const fns = cat.functions;
  const R = {};
  let nExamples = 0;
  for (const f of fns) {
    if (!f.examples?.length) { problems.push(`function ${f.kind}:${f.name} has no example`); continue; }
    for (const ex of f.examples) {
      nExamples++;
      for (const L of Object.values(LANGS)) {
        try {
          const node = await open(ex.package, L.code);
          const html = await node.render(ex.template, f.category === 'factory' ? { row: { n: 1 }, ...ex.context } : ex.context ?? {}); // a form that is a sheet has one row
          if (!html.trim()) problems.push(`function ${f.name}/${ex.id} (${L.code}): empty rendering`);
          if (/oqf-error/.test(html)) problems.push(`function ${f.name}/${ex.id} (${L.code}): the rendering holds an error`);
          const want = ex.output === undefined ? undefined : typeof ex.output === 'string' ? ex.output : ex.output[L.code];
          if (ex.outputContains) { for (const c of ex.outputContains) if (!html.includes(c)) problems.push(`function ${f.name}/${ex.id} (${L.code}): output lacks ${c}`); }
          else if ((want?.includes('<') ? html : norm(html)) !== want) problems.push(`function ${f.name}/${ex.id} (${L.code}): the rendering differs from the expected output`);
          R[`${f.kind}:${f.name}:${ex.id}:${L.code}`] = html;
        } catch (e) { problems.push(`function ${f.name}/${ex.id} (${L.code}): ${e.message}`); }
      }
    }
  }
  ctx.functions = fns;
  ctx.nExamples = nExamples;

  const byName = new Map();
  for (const f of fns) { if (!byName.has(f.name)) byName.set(f.name, []); byName.get(f.name).push(f); }
  const names = [...byName.keys()];
  const cats = [...new Set(fns.map((f) => f.category))];
  const anchor = (f) => `fn-${f.kind}-${f.name}`;
  const code = (s) => `<code>${escText(s)}</code>`;

  const valuesOf = (p, L) => {
    let v = '';
    if (p.values?.list) v = `${t('oneof', L)} ${p.values.list.map(code).join(', ')}`;
    else if (p.values?.source) v = `${t('source', L)} ${code(p.values.source)}` + (p.values.dependsOn ? ` (${t('depends', L)} ${[].concat(p.values.dependsOn).map(code).join(', ')})` : '');
    if (p.dynamic) v = (v ? v + '; ' : '') + t('dyn', L);
    return v;
  };
  const syntax = (f) => {
    const ps = f.parameters.filter((p) => !p.dynamic);
    const named = (alias, list) => list.map((p) => `${alias ? (p.aliases?.fr ?? p.name) : p.name}: …`).join(', ');
    if (f.kind === 'tag') { const l = ps.slice(0, 3); return [`{% ${f.name}${l.length ? ' ' + named(false, l) : ''} %}`, `{% ${f.aliases.fr}${l.length ? ' ' + named(true, l) : ''} %}`]; }
    const rest = ps.filter((p) => p.position !== 0).slice(0, 2);
    const arg = (alias) => (rest.length ? ': ' + named(alias, rest) : '');
    return [`{{ value | ${f.name}${arg(false)} }}`, `{{ valeur | ${f.aliases.fr}${arg(true)} }}`];
  };

  const entryHtml = (f, L) => {
    const i = L.i;
    const params = f.parameters.length ? `<div class="tbl"><table><thead><tr>${t('th', L).map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${f.parameters.map((p) => `<tr><td>${code(p.name)}</td><td>${code(p.aliases?.fr ?? p.name)}</td><td>${code(p.type)}</td><td>${p.required ? t('yes', L) : ''}</td><td>${p.default !== undefined ? code(JSON.stringify(p.default)) : ''}</td><td>${valuesOf(p, L)}</td><td>${inline(p.summary[L.code])}</td></tr>`).join('')}</tbody></table></div>` : `<p>${esc(t('noparams', L))}</p>`;
    const positions = f.parameters.filter((p) => p.position !== undefined).map((p) => `${p.position}: ${code(p.name)}`);
    const [sEn, sFr] = syntax(f);
    const ex = f.examples.map((e, n) => {
      const html = R[`${f.kind}:${f.name}:${e.id}:${L.code}`] ?? '';
      const want = e.output === undefined ? null : typeof e.output === 'string' ? e.output : e.output[L.code];
      const doc = `<!doctype html><html lang="${L.code}"><head><meta charset="utf-8"><link rel="stylesheet" href="/print/oqf-print.css"><style>${PREVIEW_CSS}</style></head><body>${exampleHtml(html, e.package)}</body></html>`;
      return `<div class="ex" id="ex-${f.kind}-${f.name}-${e.id}">
<h4>${inline(e.title[L.code])}<small>${esc(t('pkg', L))}: <a href="${GH}/tree/main/${e.package}">${esc(e.package)}</a></small></h4>
<div class="cols"><div class="cell"><h5>${esc(t('template', L))}</h5><pre><code class="language-liquid">${escText(e.template)}</code></pre></div>
<div class="cell"><h5>${esc(want === null ? t('contains', L) : t('expected', L))}</h5><pre><code class="language-html">${want === null ? e.outputContains.map(escText).join('\n') : escText(want)}</code></pre></div></div>
<div class="view"><h5>${esc(t('rendered', L))}</h5><iframe sandbox="allow-same-origin" loading="lazy" title="${esc(t('rendered', L))}: ${esc(f.name)} ${n + 1}" srcdoc="${esc(doc)}" data-autosize></iframe></div>
</div>`;
    }).join('\n');
    return `<section id="${anchor(f)}">
<h2>${code(f.name)} <span class="pill ${f.kind}">${esc(KIND[f.kind][i])}</span></h2>
<p>${inline(f.summary[L.code])}</p>
<h3>${esc(t('syntax', L))}</h3><pre><code class="language-liquid">${escText(sEn)}\n${escText(sFr)}</code></pre>
<h3>${esc(t('params', L))}</h3>${params}
${positions.length ? `<p>${esc(t('position', L))}: ${positions.join(', ')}</p>` : ''}
<p><b>${esc(t('writes', L))}:</b> ${inline(f.returns.description[L.code])} (<code>${esc(RET[f.returns.kind]?.[i] ?? f.returns.kind)}</code>)${f.returns.classes?.length ? ` ${esc(t('classes', L))}: ${f.returns.classes.map(code).join(', ')}.` : ''}</p>
${f.short ? `<p><b>${esc(t('short', L))}.</b> ${esc(t('shortp', L))} ${f.short.order.length ? f.short.order.map(code).join(', ') : esc(t('none', L))}.</p>` : ''}
<h3>${esc(t('examples', L))}</h3>
${ex}
<p class="meta-line"><a href="${L.base}/specification/0.4/annex-a/#${anchor(f)}">${esc(t('annex', L))}</a></p>
</section>`;
  };

  rmSync(join(SITE, 'functions'), { recursive: true, force: true });
  rmSync(join(SITE, 'fr', 'functions'), { recursive: true, force: true });
  for (const L of Object.values(LANGS)) {
    const i = L.i;
    const groups = cats.map((c) => `<h2 class="fncat" id="cat-${c}">${esc(CAT[c][i])}</h2><ul class="fngrid">${fns.filter((f) => f.category === c).map((f) => `<li data-fn="${esc((f.name + ' ' + f.aliases.fr + ' ' + f.kind).toLowerCase())}" data-kind="${f.kind}"><a href="${L.base}/functions/${f.name}/#${anchor(f)}"><b>${esc(f.name)}</b> <span class="pill ${f.kind}">${esc(KIND[f.kind][i])}</span><small>${esc(t('alias', L))}: ${esc(f.aliases.fr)} · ${f.examples.length} ${f.examples.length > 1 ? t('exn', L) : t('ex1', L)}</small></a></li>`).join('')}</ul>`).join('\n');
    const main = `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>
<p class="meta-line">${esc(t('count', L).replace('{n}', fns.length).replace('{e}', nExamples))}</p>
<div class="fnidx"><input type="search" id="fnq" placeholder="${esc(t('search', L))}" aria-label="${esc(t('search', L))}"> <button class="pill" type="button" data-kindfilter="">${esc(t('all', L))}</button><button class="pill tag" type="button" data-kindfilter="tag">${esc(KIND.tag[i])}</button><button class="pill filter" type="button" data-kindfilter="filter">${esc(KIND.filter[i])}</button></div>
${groups}
<p class="meta-line"><a href="${L.base}/specification/0.4/annex-a/">${esc(t('annex', L))}</a> · <a href="${L.base}/specification/0.4/part-3/#${L.code === 'fr' ? '5-gabarits' : '5-templates'}">${esc(t('part3', L))}</a> · <a href="${GH}/blob/main/print/0.4/functions.json">functions.json</a></p>`;
    emit(L, '/functions/', page({ L, route: '/functions/', nav: 'functions', title: t('title', L), h1: t('h1', L), desc: t('desc', L), main, kind: 'website' }));
    names.forEach((name, n) => {
      const list = byName.get(name), f0 = list[0];
      const prev = names[n - 1], next = names[n + 1];
      const rights = list.map((f) => (f.rights.length ? f.rights.map(code).join(', ') : esc(t('none', L)))).filter((x, k, a) => a.indexOf(x) === k).join(' · ');
      const chips = `<div class="chips">${list.map((f) => `<span class="pill ${f.kind}">${esc(KIND[f.kind][i])}</span>`).join('')}<span class="pill">${esc(CAT[f0.category][i])}</span><span class="pill">${esc(t('alias', L))}: ${esc(f0.aliases.fr)}</span></div>
<p class="meta-line">${esc(t('rights', L))}: ${rights}</p>`;
      const main2 = `<p class="meta-line"><a href="${L.base}/functions/">← ${esc(t('all_fn', L))}</a></p><h1>${code(name)}</h1><p>${whatIs(list, L)}</p>${chips}
${list.map((f) => entryHtml(f, L)).join('\n')}
<nav class="pagernav">${prev ? `<a href="${L.base}/functions/${prev}/">← ${esc(prev)}</a>` : '<span></span>'}${next ? `<a href="${L.base}/functions/${next}/">${esc(next)} →</a>` : '<span></span>'}</nav>`;
      const sum = f0.summary[L.code].replace(/`/g, '');
      emit(L, `/functions/${name}/`, page({ L, route: `/functions/${name}/`, nav: 'functions', title: `${name} · ${t('h1', L)}`, h1: name, desc: DESC[name]?.[i] ?? short(sum), main: main2,
        crumbs: [[t('h1', L), `${L.base}/functions/`]] }));
    });
  }
  return { problems, names, count: fns.length, nExamples };
}
