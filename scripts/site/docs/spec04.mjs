// Specification pages 0.4 (working draft): Parts 0 to 5, Annex A, the changes from 0.3, the index. 0.4 is 0.3 plus the optional
// Part 5, Dealer edition. The 0.3 pages are built by spec03.mjs and are not touched by this file. 0.4 is the current version; its PDF is made by scripts/make-spec-pdf.mjs.
import { readFileSync, existsSync, statSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit, w, plain, techArticle } from './common.mjs';
import { loadMarkdownIt, renderMarkdown } from './markdown.mjs';
import { SPEC_PARTS_04 as PARTS, CHANGES_04, makeRoute } from './routes.mjs';
import { altMapOf } from './spec.mjs';

export const PDF_04 = { en: '/specification/0.4/pdf/openquote-format-0.4-en.pdf', fr: '/specification/0.4/pdf/openquote-format-0.4-fr.pdf' };
const pdfSize = (c) => { const f = join(ctx.SITE, PDF_04[c].slice(1)); return existsSync(f) ? `${(statSync(f).size / 1e6).toFixed(1)} MB` : null; };

const T = {
  banner: ['0.4 · CURRENT VERSION (WORKING DRAFT)', '0.4 · VERSION COURANTE (BROUILLON DE TRAVAIL)'], pdf: ['Download the PDF', 'Télécharger le PDF'],
  pdf_h: ['Download the whole specification', 'Télécharger toute la spécification'], pdf_p: ['One PDF with a cover, a contents with page numbers and every part. It is made with the print tool of this project, from the same Markdown files.', 'Un PDF avec une page de garde, un sommaire avec numéros de page et toutes les parties. Il est fabriqué avec l’outil d’impression de ce projet, à partir des mêmes fichiers Markdown.'],
  pdf_en: ['Specification 0.4, English (PDF)', 'Spécification 0.4, anglais (PDF)'], pdf_fr: ['Specification 0.4, French (PDF)', 'Spécification 0.4, français (PDF)'],
  prev03: ['Previous version: 0.3', 'Version précédente : 0.3'], changes: ['Changes from 0.3', 'Changements depuis la 0.3'],
  h1: ['OpenQuote Format 0.4', 'OpenQuote Format 0.4'],
  desc: ['OpenQuote Format 0.4, the current version: core, order, and the optional modules print, factory and dealer edition. Read online or download the PDF.', 'OpenQuote Format 0.4, la version courante : base, commande, et les modules facultatifs impression, usine et édition du revendeur. En ligne ou en PDF.'],
  lead: ['The current version, a working draft: it may still change before 1.0. Parts 0 to 2 are the core; print, factory and dealer edition are optional modules that a program may ignore. 0.4 is 0.3 plus one optional module, Part 5, Dealer edition: a dealer makes its own documents from the tariff of a supplier, with its favourites, its names, its logo and its sale prices, without touching the tariff. The English text is normative; the French text mirrors it section by section, with the same numbering.', 'La version courante, un brouillon de travail : elle peut encore changer avant la 1.0. Les parties 0 à 2 sont la base ; impression, usine et édition du revendeur sont des modules facultatifs, qu’un programme peut ignorer. La 0.4 est la 0.3 plus un module facultatif, la partie 5, Édition du revendeur : un revendeur fait ses propres documents avec le tarif d’un fournisseur, avec ses favoris, ses noms, son logo et ses prix de vente, sans toucher au tarif. Le texte anglais fait foi ; le texte français en est le miroir, section par section, avec la même numérotation.'],
  parts_h: ['The parts', 'Les parties'], mirror: ['French mirror', 'Miroir français'],
  beside_h: ['Beside the text', 'À côté du texte'],
  ch_desc: ['What changes between OpenQuote Format 0.3 and 0.4: the optional dealer edition, the settings file, the white label, schemas, conformance; and what stays the same.', 'Ce qui change entre OpenQuote Format 0.3 et 0.4 : édition du revendeur facultative, fichier de réglages, marque blanche, schémas, conformité ; et ce qui ne change pas.'],
  read03: ['Read 0.3', 'Lire la 0.3'],
};
const t = (k, L) => T[k][L.i];

function banner(L) {
  return `<div class="vbanner"><div class="wrap"><b>OQF ${esc(t('banner', L))}</b>
    <span>${esc(w('v_normative', L))}</span>
    <a href="${L.base}/specification/0.4/changes/">${esc(t('changes', L))}</a>
    <a href="${L.base}/specification/0.3/">${esc(t('prev03', L))}</a>
    ${pdfSize(L.code) ? `<a class="dl" href="${PDF_04[L.code]}">${esc(t('pdf', L))}</a>` : ''}</div></div>`;
}
function sideToc(L, key, toc) {
  const parts = PARTS.map((p) => `<a href="${L.base}/specification/0.4/${p.key}/"${p.key === key ? ' aria-current="page"' : ''}>${esc(p.title[L.i])}</a>`).join('');
  const own = `<ul>${toc.filter((h) => h.level <= 3).map((h) => `<li><a href="#${h.id}" data-lvl="${h.level}"${h.level === 3 ? ' class="sub"' : ''}>${esc(h.text)}</a></li>`).join('')}</ul>`;
  return `<nav class="parts" aria-label="${esc(w('parts', L))}">${parts}</nav>${own}`;
}

export function buildSpec04() {
  const { SITE, ROOT, GH, LANGS } = ctx;
  const specRoot = join(ROOT, 'spec');
  const MarkdownIt = loadMarkdownIt(ROOT);
  const route = makeRoute(specRoot);
  const v04 = join(specRoot, 'spec', '0.4');
  // figures (the French versions are renamed: a file name with ".fr." is kept private by the publication script)
  const out = join(SITE, 'specification', '0.4', 'assets');
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(join(v04, 'assets'))) copyFileSync(join(v04, 'assets', f), join(out, f.replace(/\.fr\.(svg|png)$/, '-fr.$1')));
  const problems = [], rendered = {};
  const all = [...PARTS, { ...CHANGES_04, title: [t('changes', LANGS.en), t('changes', LANGS.fr)] }];
  for (const L of Object.values(LANGS)) {
    for (const p of all) {
      const file = join(v04, L.code, L.code === 'en' ? p.en : p.fr);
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
      const pager = isPart ? `<nav class="pagernav" aria-label="${esc(w('parts', L))}">${prev ? `<a href="${L.base}/specification/0.4/${prev.key}/">← ${esc(prev.title[L.i])}</a>` : '<span></span>'}${next ? `<a href="${L.base}/specification/0.4/${next.key}/">${esc(next.title[L.i])} →</a>` : '<span></span>'}</nav>` : '';
      const src = `<p class="meta-line"><a href="${GH}/blob/main/spec/0.4/${L.code}/${L.code === 'en' ? p.en : p.fr}">${esc(w('source_gh', L))}</a></p>`;
      const desc = isPart ? p.desc?.[L.i] ?? p.sum[L.i] : t('ch_desc', L);
      emit(L, `/specification/0.4/${p.key}/`, page({
        L, route: `/specification/0.4/${p.key}/`, nav: 'spec', title: r.h1.replace(/\s*\(working draft\)|\s*\(brouillon de travail\)/, ''), h1: r.h1,
        desc, banner: banner(L), toc: isPart ? sideToc(L, p.key, r.toc) : undefined, crumbs: [[w('nav_spec', L), `${L.base}/specification/`], ['0.4', `${L.base}/specification/0.4/`]],
        altMap: altMapOf(r.toc, o.toc), main: r.html.replace('</h1>', `</h1>\n${src}`) + pager,
        ld: [techArticle(L, { route: `/specification/0.4/${p.key}/`, headline: r.h1, desc, version: '0.4', date: '2026-12-23' })],
      }));
    });
    // 0.4 index
    const rows = PARTS.map((p) => `<tr><th><a href="${L.base}/specification/0.4/${p.key}/">${esc(p.title[L.i])}</a></th><td>${esc(p.sum[L.i])}</td><td><a href="${O.base}/specification/0.4/${p.key}/" hreflang="${O.code}">${O.code.toUpperCase()}</a></td></tr>`).join('');
    const fr = L.code === 'fr';
    const card = (h, p, href, label) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p><a class="more" href="${href}">${esc(label)} →</a></li>`;
    const open = fr ? 'Ouvrir' : 'Open';
    const pdfs = ['en', 'fr'].filter(pdfSize).map((c) => `<a class="btn ${c === L.code ? 'btn-primary' : ''}" href="${PDF_04[c]}" download>${esc(t('pdf_' + c, L))} · ${pdfSize(c)}</a>`).join('');
    const main = `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>
<h2>${esc(t('parts_h', L))}</h2><div class="tbl"><table><tbody>${rows}</tbody></table></div>
<p><a href="${L.base}/specification/0.4/changes/"><b>${esc(t('changes', L))}</b></a> · <a href="${L.base}/specification/0.3/">${esc(t('read03', L))}</a></p>
${pdfs ? `<h2>${esc(t('pdf_h', L))}</h2><p>${esc(t('pdf_p', L))}</p><div class="btnrow">${pdfs}</div>` : ''}
<h2>${esc(t('beside_h', L))}</h2>
<ul class="cards2">
${card(fr ? 'Référence des fonctions, une page par fonction' : 'Function reference, one page per function', fr ? `${ctx.functions?.length ?? ''} fonctions, chacune avec ses exemples rendus.` : `${ctx.functions?.length ?? ''} functions, each with its examples rendered.`, `${L.base}/functions/`, open)}
${card(fr ? 'Galerie d’impression' : 'Print gallery', fr ? 'Chaque exemple dans chaque style d’impression, en français et en anglais.' : 'Every example in every print style, in English and French.', `${L.base}/print/gallery/`, open)}
${card(fr ? 'Bons de commande' : 'Order forms', fr ? 'Les bons des deux exemples, en PDF à vrais champs.' : 'The forms of the two examples, as PDF forms with real fields.', `${L.base}/factory/`, open)}
${card(fr ? 'Faire vos propres documents' : 'Make your own documents', fr ? 'Le guide du revendeur : un fichier de réglages, des favoris, des noms, qui signe, plusieurs langues.' : 'The guide for a dealer: one settings file, favourites, names, who signs, several languages.', `${L.base}/guides/make-your-own-documents/`, open)}
${card(fr ? 'Schémas JSON 0.4' : 'JSON Schemas 0.4', fr ? 'Schémas de chaque document, avec ceux de l’édition et des réglages du revendeur.' : 'Schemas of every document, with those of the edition and of the settings of a dealer.', `${GH}/tree/main/schemas/0.4`, 'GitHub')}
${card(fr ? 'Suite de conformité 0.4' : 'Conformance suite 0.4', fr ? 'Paquets, commandes et conditions, valides ou à refuser.' : 'Valid and invalid packages, orders and conditions, with the refusals expected.', `${GH}/tree/main/conformance/0.4`, 'GitHub')}
${card(fr ? 'Un tarif, trois documents' : 'One tariff, three documents', fr ? 'Le même tarif fictif signé par le fournisseur, par les deux, puis par le revendeur seul.' : 'The same fictitious tariff signed by the supplier, by both, then by the dealer alone.', `${GH}/tree/main/examples/dealer-edition`, 'GitHub')}
</ul>`;
    emit(L, '/specification/0.4/', page({ L, route: '/specification/0.4/', nav: 'spec', title: t('h1', L) + ' · ' + w('nav_spec', L), h1: t('h1', L), desc: t('desc', L), banner: banner(L), main,
      crumbs: [[w('nav_spec', L), `${L.base}/specification/`]] }));
  }
  return { problems };
}
