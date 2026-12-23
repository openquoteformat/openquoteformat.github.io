// Specification pages 0.3 (working draft): Parts 0 to 4, Annex A, the changes from 0.2, the index. 0.3 is 0.2 plus the optional
// Part 4, Factory, and corrections. The 0.2 pages are built by spec.mjs and are not touched by this file. No PDF of the whole text is made for 0.3.
import { readFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit, w, plain, techArticle } from './common.mjs';
import { loadMarkdownIt, renderMarkdown } from './markdown.mjs';
import { SPEC_PARTS_03 as PARTS, CHANGES_03, makeRoute } from './routes.mjs';
import { altMapOf } from './spec.mjs';

const T = {
  banner: ['0.3 · EARLIER VERSION', '0.3 · VERSION ANTÉRIEURE'], cur04: ['Current version: 0.4', 'Version courante : 0.4'],
  prev02: ['Previous version: 0.2', 'Version précédente : 0.2'], changes: ['Changes from 0.2', 'Changements depuis la 0.2'],
  h1: ['OpenQuote Format 0.3', 'OpenQuote Format 0.3'],
  desc: ['OpenQuote Format 0.3, an earlier version: version 0.2 plus an optional Part 4, Factory: supplier order forms filled from an order, as PDF forms.', 'OpenQuote Format 0.3, version antérieure : la 0.2 plus une partie 4 facultative, Usine, pour remplir les bons de commande fournisseur en PDF.'],
  lead: ['An earlier version, kept online unchanged; the current version is 0.4. 0.3 is 0.2 plus one optional module, Part 4, Factory, and corrections: package security, orders of a dealer with restrictions, currency. The English text is normative; the French text mirrors it section by section, with the same numbering.', 'Une version antérieure, conservée en ligne sans changement ; la version courante est la 0.4. La 0.3 est la 0.2 plus un module facultatif, la partie 4, Usine, et des corrections : sécurité des paquets, commandes d’un revendeur qui a des restrictions, devise. Le texte anglais fait foi ; le texte français en est le miroir, section par section, avec la même numérotation.'],
  parts_h: ['The parts', 'Les parties'], mirror: ['French mirror', 'Miroir français'],
  beside_h: ['Beside the text', 'À côté du texte'],
  ch_desc: ['What changes between OpenQuote Format 0.2 and 0.3: the optional factory module, package security, orders, schemas, conformance; and what stays the same.', 'Ce qui change entre OpenQuote Format 0.2 et 0.3 : module usine facultatif, sécurité des paquets, commandes, schémas, conformité ; et ce qui ne change pas.'],
  read02: ['Read 0.2', 'Lire la 0.2'], gal: ['Factory gallery', 'Galerie de l’usine'],
};
const t = (k, L) => T[k][L.i];

function banner(L) {
  return `<div class="vbanner"><div class="wrap"><b>OQF ${esc(t('banner', L))}</b>
    <span>${esc(w('v_normative', L))}</span>
    <a href="${L.base}/specification/0.4/"><b>${esc(t('cur04', L))}</b></a>
    <a href="${L.base}/specification/0.3/changes/">${esc(t('changes', L))}</a>
    <a href="${L.base}/specification/0.2/">${esc(t('prev02', L))}</a></div></div>`;
}
function sideToc(L, key, toc) {
  const parts = PARTS.map((p) => `<a href="${L.base}/specification/0.3/${p.key}/"${p.key === key ? ' aria-current="page"' : ''}>${esc(p.title[L.i])}</a>`).join('');
  const own = `<ul>${toc.filter((h) => h.level <= 3).map((h) => `<li><a href="#${h.id}" data-lvl="${h.level}"${h.level === 3 ? ' class="sub"' : ''}>${esc(h.text)}</a></li>`).join('')}</ul>`;
  return `<nav class="parts" aria-label="${esc(w('parts', L))}">${parts}</nav>${own}`;
}

export function buildSpec03() {
  const { SITE, ROOT, GH, LANGS } = ctx;
  const specRoot = join(ROOT, 'spec');
  const MarkdownIt = loadMarkdownIt(ROOT);
  const route = makeRoute(specRoot);
  const v03 = join(specRoot, 'spec', '0.3');
  // figures (the French versions are renamed: a file name with ".fr." is kept private by the publication script)
  const out = join(SITE, 'specification', '0.3', 'assets');
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(join(v03, 'assets'))) copyFileSync(join(v03, 'assets', f), join(out, f.replace(/\.fr\.(svg|png)$/, '-fr.$1')));
  const problems = [], rendered = {};
  const all = [...PARTS, { ...CHANGES_03, title: [t('changes', LANGS.en), t('changes', LANGS.fr)] }];
  for (const L of Object.values(LANGS)) {
    for (const p of all) {
      const file = join(v03, L.code, L.code === 'en' ? p.en : p.fr);
      const r = renderMarkdown(readFileSync(file, 'utf8'), { MarkdownIt, file, repoRoot: specRoot, route, ghBase: GH, tocLevels: [2, 3, 4, 5] });
      for (const m of r.missing) problems.push(`${file}: link target not found: ${m}`);
      rendered[`${L.code}/${p.key}`] = { ...r, file, h1: plain(/<h1[^>]*>(.*?)<\/h1>/s.exec(r.html)?.[1] ?? p.title[L.i]) };
    }
  }
  for (const L of Object.values(LANGS)) {
    const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
    all.forEach((p, n) => {
      const r = rendered[`${L.code}/${p.key}`], o = rendered[`${O.code}/${p.key}`];
      const isPart = n < PARTS.length;
      const prev = isPart ? PARTS[n - 1] : null, next = isPart ? PARTS[n + 1] : null;
      const pager = isPart ? `<nav class="pagernav" aria-label="${esc(w('parts', L))}">${prev ? `<a href="${L.base}/specification/0.3/${prev.key}/">← ${esc(prev.title[L.i])}</a>` : '<span></span>'}${next ? `<a href="${L.base}/specification/0.3/${next.key}/">${esc(next.title[L.i])} →</a>` : '<span></span>'}</nav>` : '';
      const src = `<p class="meta-line"><a href="${GH}/blob/main/spec/0.3/${L.code}/${L.code === 'en' ? p.en : p.fr}">${esc(w('source_gh', L))}</a></p>`;
      const desc = isPart ? p.desc?.[L.i] ?? p.sum[L.i] : t('ch_desc', L);
      emit(L, `/specification/0.3/${p.key}/`, page({
        L, route: `/specification/0.3/${p.key}/`, nav: 'spec', title: r.h1.replace(/\s*\(working draft\)|\s*\(brouillon de travail\)/, ''), h1: r.h1,
        desc, banner: banner(L), toc: isPart ? sideToc(L, p.key, r.toc) : undefined, crumbs: [[w('nav_spec', L), `${L.base}/specification/`], ['0.3', `${L.base}/specification/0.3/`]],
        altMap: altMapOf(r.toc, o.toc), main: r.html.replace('</h1>', `</h1>\n${src}`) + pager,
        ld: [techArticle(L, { route: `/specification/0.3/${p.key}/`, headline: r.h1, desc, version: '0.3', date: '2026-12-22' })],
      }));
    });
    // 0.3 index
    const rows = PARTS.map((p) => `<tr><th><a href="${L.base}/specification/0.3/${p.key}/">${esc(p.title[L.i])}</a></th><td>${esc(p.sum[L.i])}</td><td><a href="${O.base}/specification/0.3/${p.key}/" hreflang="${O.code}">${O.code.toUpperCase()}</a></td></tr>`).join('');
    const fr = L.code === 'fr';
    const card = (h, p, href, label) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p><a class="more" href="${href}">${esc(label)} →</a></li>`;
    const open = fr ? 'Ouvrir' : 'Open';
    const main = `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>
<h2>${esc(t('parts_h', L))}</h2><div class="tbl"><table><tbody>${rows}</tbody></table></div>
<p><a href="${L.base}/specification/0.3/changes/"><b>${esc(t('changes', L))}</b></a> · <a href="${L.base}/specification/0.2/">${esc(t('read02', L))}</a></p>
<h2>${esc(t('beside_h', L))}</h2>
<ul class="cards2">
${card(t('gal', L), fr ? 'Les bons des deux exemples, en PDF à vrais champs, en français et en anglais.' : 'The forms of the two examples, as PDF forms with real fields, in English and French.', `${L.base}/factory/`, open)}
${card(fr ? 'Remplir les bons de commande fournisseur' : 'Fill the supplier order forms', fr ? 'Le guide : un bon, un mapping, une table de codes, un dessin, un script.' : 'The guide: a form, a mapping, a table of codes, a design, a script.', `${L.base}/guides/order-forms/`, open)}
${card(fr ? 'Schémas JSON 0.3' : 'JSON Schemas 0.3', fr ? 'Schémas de chaque document, avec ceux des modules d’impression et usine.' : 'Schemas of every document, with those of the print and factory modules.', `${GH}/tree/main/schemas/0.3`, 'GitHub')}
${card(fr ? 'Suite de conformité 0.3' : 'Conformance suite 0.3', fr ? 'Paquets, commandes et conditions, valides ou à refuser.' : 'Valid and invalid packages, orders and conditions, with the refusals expected.', `${GH}/tree/main/conformance/0.3`, 'GitHub')}
${card(fr ? 'Exemples avec leurs bons' : 'Examples with their forms', fr ? 'Les exemples window et entrance-door portent un dossier factory/.' : 'The examples window and entrance-door carry a factory/ folder.', `${GH}/tree/main/examples`, 'GitHub')}
</ul>`;
    emit(L, '/specification/0.3/', page({ L, route: '/specification/0.3/', nav: 'spec', title: t('h1', L) + ' · ' + w('nav_spec', L), h1: t('h1', L), desc: t('desc', L), banner: banner(L), main,
      crumbs: [[w('nav_spec', L), `${L.base}/specification/`]] }));
  }
  return { problems };
}
