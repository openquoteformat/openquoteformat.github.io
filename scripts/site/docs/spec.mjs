// Specification pages 0.2: Parts 0 to 3, Annex A, the note on Part 4, the index, the changelog from 0.1, and the versions page.
import { readFileSync, existsSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit, w, plain, techArticle } from './common.mjs';
import { loadMarkdownIt, renderMarkdown } from './markdown.mjs';
import { SPEC_PARTS, makeRoute, SPEC_PARTS_03, SPEC_PARTS_04 } from './routes.mjs';

export const PDF = { en: '/specification/0.2/pdf/openquote-format-0.2-en.pdf', fr: '/specification/0.2/pdf/openquote-format-0.2-fr.pdf' };
const T = {
  spec_h1: ['Specification', 'Spécification'],
  spec_desc: ['The OpenQuote Format specification in English and French: version 0.2 (current), drafts 0.3 and 0.4, previous versions, JSON Schemas.', 'La spécification OpenQuote Format en français et en anglais : version 0.2 (courante), brouillons 0.3 et 0.4, versions précédentes, schémas JSON.'],
  spec_title: ['Open price list format specification', 'Spécification du format de tarif ouvert'],
  spec_lead: ['OpenQuote Format is specified in parts. Part 1 is the core; the other parts are optional modules a program may ignore. The text is written in English, which is normative, and mirrored in French.', 'OpenQuote Format est spécifié en parties. La partie 1 est le cœur ; les autres parties sont des modules facultatifs qu’un programme peut ignorer. Le texte est écrit en anglais, qui fait foi, et reflété en français.'],
  cur: ['Current working draft', 'Brouillon de travail courant'], prev: ['Previous version', 'Version précédente'],
  cur_p: ['0.2 is 0.1 plus an optional Part 3, Print, a function reference, and the member modules of the package manifest.', 'La 0.2 est la 0.1 plus une partie 3 facultative, Impression, une référence des fonctions, et le membre modules du manifeste de paquet.'],
  prev_p: ['0.1 stays online, unchanged, on GitHub. Every 0.1 document is valid in 0.2 once its member oqf is changed.', 'La 0.1 reste en ligne, inchangée, sur GitHub. Tout document 0.1 est valide en 0.2 une fois son membre oqf changé.'],
  next03: ['Working draft', 'Brouillon de travail'], next03_p: ['0.3 is 0.2 plus an optional Part 4, Factory: supplier order forms filled from an order, as PDF forms with real fields. It is a draft; 0.2 stays the current version.', 'La 0.3 est la 0.2 plus une partie 4 facultative, Usine : les bons de commande fournisseur remplis depuis une commande, en PDF à vrais champs. C’est un brouillon ; la 0.2 reste la version courante.'], read03: ['Read the 0.3 draft', 'Lire le brouillon 0.3'],
  next04_p: ['0.4 is 0.3 plus an optional Part 5, Dealer edition: a dealer prints the price list of a supplier with its own favourites, names, logo and sale prices. It is a draft; 0.2 stays the current version.', 'La 0.4 est la 0.3 plus une partie 5 facultative, Édition du revendeur : un revendeur imprime le tarif d’un fournisseur avec ses favoris, ses noms, son logo et ses prix de vente. C’est un brouillon ; la 0.2 reste la version courante.'], read04: ['Read the 0.4 draft', 'Lire le brouillon 0.4'],
  read02: ['Read 0.2', 'Lire la 0.2'], read01: ['Read 0.1 on GitHub', 'Lire la 0.1 sur GitHub'], changes: ['Changes from 0.1 to 0.2', 'Changements de la 0.1 à la 0.2'],
  idx_h1: ['OpenQuote Format 0.2', 'OpenQuote Format 0.2'],
  idx_desc: ['OpenQuote Format 0.2 working draft: Part 0 foundations, Part 1 core, Part 2 order, Part 3 print, Annex A function reference. Read online or download the PDF.', 'OpenQuote Format 0.2, brouillon de travail : fondations, base, commande, impression, référence des fonctions. À lire en ligne ou en PDF.'],
  idx_lead: ['Working draft. The English text is normative; the French text mirrors it section by section, with the same numbering.', 'Brouillon de travail. Le texte anglais fait foi ; le texte français en est le miroir, section par section, avec la même numérotation.'],
  parts_h: ['The parts', 'Les parties'], pdf_h: ['Download the whole specification', 'Télécharger toute la spécification'],
  pdf_p: ['One PDF with a cover, a contents with page numbers and every part. It is made with the print tool of this project, from the same Markdown files.', 'Un PDF avec une page de garde, un sommaire avec numéros de page et toutes les parties. Il est fabriqué avec l’outil d’impression de ce projet, à partir des mêmes fichiers Markdown.'],
  pdf_en: ['Specification 0.2, English (PDF)', 'Spécification 0.2, anglais (PDF)'], pdf_fr: ['Specification 0.2, French (PDF)', 'Spécification 0.2, français (PDF)'],
  beside_h: ['Beside the text', 'À côté du texte'],
  b_schemas: ['JSON Schemas 0.2', 'Schémas JSON 0.2'], b_conf: ['Conformance suite 0.2: print module', 'Suite de conformité 0.2 : module d’impression'], b_examples: ['Examples with their print models', 'Exemples avec leurs modèles d’impression'],
  b_funcs: ['Function reference, one page per function', 'Référence des fonctions, une page par fonction'], b_guides: ['Guides', 'Guides'], b_gallery: ['Print gallery', 'Galerie d’impression'], b_catalogue: ['The function catalogue (JSON, CC0)', 'Le catalogue des fonctions (JSON, CC0)'],
  mirror: ['French mirror', 'Miroir français'], english: ['English (normative)', 'Anglais (fait foi)'],
  ch_h1: ['Changes from 0.1 to 0.2', 'Changements de la 0.1 à la 0.2'],
  ch_desc: ['What changes between OpenQuote Format 0.1 and 0.2: the optional print module, the function reference, the package manifest; and what stays the same.', 'Ce qui change entre OpenQuote Format 0.1 et 0.2 : module d’impression facultatif, référence des fonctions, manifeste ; et ce qui ne change pas.'],
  ch_lead: ['0.2 is 0.1 plus one optional module. A program that implements 0.1 and ignores the folder print/ implements 0.2.', 'La 0.2 est la 0.1 plus un module facultatif. Un programme qui met en œuvre la 0.1 et ignore le dossier print/ met en œuvre la 0.2.'],
  ch_norm: ['The normative list (Part 0, section 6)', 'La liste normative (partie 0, section 6)'],
  ch_new: ['What is new, in practice', 'Ce qui est nouveau, en pratique'],
  ch_same: ['What does not change', 'Ce qui ne change pas'],
  ch_same_p: ['The tariff document, expressions, evaluation, results, dealer conditions, supplier agreements, conformance cases, the order and the acknowledgement are unchanged. 0.1 is kept online as it was published: a published version is never modified.', 'Le document de tarif, les expressions, le calcul, les résultats, les conditions du revendeur, les accords particuliers, les cas de conformité, la commande et l’accusé de réception ne changent pas. La 0.1 reste en ligne telle que publiée : une version publiée n’est jamais modifiée.'],
  ch_migrate: ['Moving from 0.1', 'Passer de la 0.1 à la 0.2'],
  ch_migrate_p: ['Nothing to do to keep working: a reader of 0.2 reads a tariff of 0.1. To use the print module, add a folder print/ to the package, list its files in the package manifest and add "modules": ["print"].', 'Rien à faire pour continuer : un lecteur de la 0.2 lit un tarif de la 0.1. Pour employer le module d’impression, ajoutez un dossier print/ au paquet, listez ses fichiers dans le manifeste et ajoutez "modules": ["print"].'],
  ch_th: [['Where', 'What'], ['Où', 'Quoi']],
  banner_draft: ['Working draft', 'Brouillon de travail'],
  all_parts: ['All parts', 'Toutes les parties'],
  other_lang: ['This page in English', 'Cette page en français'],
};
const t = (k, L) => { const v = T[k]; if (!v) throw new Error(`docs word ${k}`); return v[L.i]; };
export { t as specWord };

const num = (s) => /^((?:[A-Z]\.)?\d+(?:\.\d+)*)[ .]/.exec(s)?.[1] ?? null;

/** id of each heading of this page -> id of the heading at the same place in the other language (for the language switch). */
export function altMapOf(a, b) {
  const map = {};
  if (a.length === b.length) a.forEach((h, i) => { map[h.id] = b[i].id; });
  else { const byNum = new Map(b.map((h) => [num(h.text), h.id])); for (const h of a) { const n = num(h.text); if (n && byNum.has(n)) map[h.id] = byNum.get(n); } }
  return map;
}

export function specBanner(L, { pdf = true } = {}) {
  return `<div class="vbanner"><div class="wrap"><b>OQF ${esc(t('cur', L).toUpperCase())} 0.2</b>
    <span>${esc(w('v_normative', L))}</span>
    <a href="${L.base}/specification/0.2/changes/">${esc(w('v_changes', L))}</a>
    <a href="https://github.com/openquoteformat/spec/tree/main/spec/0.1">${esc(w('v_prev', L))}</a>
    ${pdf && ctx.pdfExists?.[L.code] ? `<a class="dl" href="${PDF[L.code]}">${esc(w('v_pdf', L))} (PDF)</a>` : ''}</div></div>`;
}

function sideToc(L, key, toc) {
  const parts = SPEC_PARTS.map((p) => `<a href="${L.base}/specification/0.2/${p.key}/"${p.key === key ? ' aria-current="page"' : ''}>${esc(p.title[L.i])}</a>`).join('');
  const own = `<ul>${toc.filter((h) => h.level <= 3).map((h) => `<li><a href="#${h.id}" data-lvl="${h.level}"${h.level === 3 ? ' class="sub"' : ''}>${esc(h.text)}</a></li>`).join('')}</ul>`;
  return `<nav class="parts" aria-label="${esc(w('parts', L))}">${parts}</nav>${own}`;
}

export function buildSpec() {
  const { SITE, ROOT, GH, LANGS } = ctx;
  const specRoot = join(ROOT, 'spec');
  const MarkdownIt = loadMarkdownIt(ROOT);
  const route = makeRoute(specRoot);
  const v02 = join(specRoot, 'spec', '0.2');
  // assets of the figures (the French versions are renamed: a file name with ".fr." is kept private by the publication script)
  const out = join(SITE, 'specification', '0.2', 'assets');
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(join(v02, 'assets'))) copyFileSync(join(v02, 'assets', f), join(out, f.replace(/\.fr\.(svg|png)$/, '-fr.$1')));
  ctx.pdfExists = { en: existsSync(join(SITE, PDF.en.slice(1))), fr: existsSync(join(SITE, PDF.fr.slice(1))) };
  const problems = [];
  const rendered = {};
  for (const L of Object.values(LANGS)) {
    for (const p of SPEC_PARTS) {
      const file = join(v02, L.code, L.code === 'en' ? p.en : p.fr);
      const r = renderMarkdown(readFileSync(file, 'utf8'), { MarkdownIt, file, repoRoot: specRoot, route, ghBase: GH, tocLevels: [2, 3, 4, 5] });
      for (const m of r.missing) problems.push(`${file}: link target not found: ${m}`);
      rendered[`${L.code}/${p.key}`] = { ...r, file, h1: plain(/<h1[^>]*>(.*?)<\/h1>/s.exec(r.html)?.[1] ?? p.title[L.i]) };
    }
  }
  for (const L of Object.values(LANGS)) {
    const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
    SPEC_PARTS.forEach((p, n) => {
      const r = rendered[`${L.code}/${p.key}`], o = rendered[`${O.code}/${p.key}`];
      const prev = SPEC_PARTS[n - 1], next = SPEC_PARTS[n + 1];
      const pager = `<nav class="pagernav" aria-label="${esc(w('parts', L))}">${prev ? `<a href="${L.base}/specification/0.2/${prev.key}/">← ${esc(prev.title[L.i])}</a>` : '<span></span>'}${next ? `<a href="${L.base}/specification/0.2/${next.key}/">${esc(next.title[L.i])} →</a>` : '<span></span>'}</nav>`;
      const src = `<p class="meta-line"><a href="${GH}/blob/main/spec/0.2/${L.code}/${L.code === 'en' ? p.en : p.fr}">${esc(w('source_gh', L))}</a></p>`;
      const html = page({
        L, route: `/specification/0.2/${p.key}/`, nav: 'spec', title: p.tab?.[L.i] ?? r.h1.replace(/\s*\(working draft\)|\s*\(brouillon de travail\)/, ''), h1: r.h1,
        desc: p.desc?.[L.i] ?? p.sum[L.i], banner: specBanner(L), toc: sideToc(L, p.key, r.toc), crumbs: [[w('nav_spec', L), `${L.base}/specification/`], ['0.2', `${L.base}/specification/0.2/`]],
        altMap: altMapOf(r.toc, o.toc), main: r.html.replace('</h1>', `</h1>\n${src}`) + pager,
        ld: [techArticle(L, { route: `/specification/0.2/${p.key}/`, headline: r.h1, desc: p.desc?.[L.i] ?? p.sum[L.i], version: '0.2', date: '2026-12-18' })],
      });
      emit(L, `/specification/0.2/${p.key}/`, html);
    });
    // 0.2 index
    const rows = SPEC_PARTS.map((p) => `<tr><th><a href="${L.base}/specification/0.2/${p.key}/">${esc(p.title[L.i])}</a></th><td>${esc(p.sum[L.i])}</td><td><a href="${O.base}/specification/0.2/${p.key}/" hreflang="${O.code}">${O.code.toUpperCase()}</a></td></tr>`).join('');
    const pdfs = ['en', 'fr'].filter((c) => ctx.pdfExists[c]).map((c) => `<a class="btn ${c === L.code ? 'btn-primary' : ''}" href="${PDF[c]}" download>${esc(t('pdf_' + c, L))} · ${ctx.pdfSize?.[c] ?? ''}</a>`).join('');
    const main = `<h1>${esc(t('idx_h1', L))}</h1><p class="lead2">${esc(t('idx_lead', L))}</p>
<h2>${esc(t('parts_h', L))}</h2><div class="tbl"><table><tbody>${rows}</tbody></table></div>
<p><a href="${L.base}/specification/0.2/changes/"><b>${esc(t('changes', L))}</b></a> · <a href="https://github.com/openquoteformat/spec/tree/main/spec/0.1">${esc(t('read01', L))}</a></p>
${pdfs ? `<h2>${esc(t('pdf_h', L))}</h2><p>${esc(t('pdf_p', L))}</p><div class="btnrow">${pdfs}</div>` : ''}
<h2>${esc(t('beside_h', L))}</h2>
<ul class="cards2">
<li><h3>${esc(t('b_funcs', L))}</h3><p>${esc(String(ctx.functions?.length ?? ''))} ${L.code === 'en' ? 'functions, each with its examples rendered.' : 'fonctions, chacune avec ses exemples rendus.'}</p><a class="more" href="${L.base}/functions/">${L.code === 'en' ? 'Open' : 'Ouvrir'} →</a></li>
<li><h3>${esc(t('b_gallery', L))}</h3><p>${L.code === 'en' ? 'Every example in every print style, in English and French.' : 'Chaque exemple dans chaque style d’impression, en français et en anglais.'}</p><a class="more" href="${L.base}/print/gallery/">${L.code === 'en' ? 'Open' : 'Ouvrir'} →</a></li>
<li><h3>${esc(t('b_guides', L))}</h3><p>${L.code === 'en' ? 'Print your tariff, write a print model, implement a print renderer.' : 'Imprimer votre tarif, écrire un modèle d’impression, écrire un moteur de rendu.'}</p><a class="more" href="${L.base}/guides/">${L.code === 'en' ? 'Open' : 'Ouvrir'} →</a></li>
<li><h3>${esc(t('b_schemas', L))}</h3><p>${L.code === 'en' ? 'Schemas of every document, with those of the print module.' : 'Schémas de chaque document, avec ceux du module d’impression.'}</p><a class="more" href="${GH}/tree/main/schemas/0.2">GitHub →</a></li>
<li><h3>${esc(t('b_conf', L))}</h3><p>${L.code === 'en' ? 'Valid and invalid packages, one invalid package per rule.' : 'Paquets valides et invalides, un paquet invalide par règle.'}</p><a class="more" href="${GH}/tree/main/conformance/0.2/print">GitHub →</a></li>
<li><h3>${esc(t('b_catalogue', L))}</h3><p>${L.code === 'en' ? 'The single source of the function reference.' : 'La source unique de la référence des fonctions.'}</p><a class="more" href="${GH}/blob/main/print/0.2/functions.json">GitHub →</a></li>
</ul>`;
    emit(L, '/specification/0.2/', page({ L, route: '/specification/0.2/', nav: 'spec', title: t('idx_h1', L) + ' · ' + w('nav_spec', L), h1: t('idx_h1', L), desc: t('idx_desc', L), banner: specBanner(L), main,
      crumbs: [[w('nav_spec', L), `${L.base}/specification/`]] }));
    // versions page
    // every part with the version that holds it: those of 0.2 (without the note that reserved Part 4), then the parts that the drafts add
    const drafts = [['0.3', SPEC_PARTS_03.find((p) => p.key === 'part-4-factory')], ['0.4', SPEC_PARTS_04.find((p) => p.key === 'part-5-edition')]];
    const partRow = (v, p) => `<tr><th><a href="${L.base}/specification/${v}/${p.key}/">${esc(p.title[L.i])}</a></th><td>${esc(p.sum[L.i])}</td><td>${v === '0.2' ? v : `${L.code === 'en' ? 'draft' : 'brouillon'} ${v}`}</td></tr>`;
    const versionRows = [...SPEC_PARTS.filter((p) => p.key !== 'part-4-factory').map((p) => partRow('0.2', p)), ...drafts.map(([v, p]) => partRow(v, p))].join('');
    const vmain = `<h1>${esc(t('spec_h1', L))}</h1><p class="lead2">${esc(t('spec_lead', L))}</p>
<ul class="cards2">
<li class="cur"><h2>0.2 <span class="pill">${esc(t('cur', L))}</span></h2><p>${esc(t('cur_p', L))}</p><div class="btnrow"><a class="btn btn-primary btn-sm" href="${L.base}/specification/0.2/">${esc(t('read02', L))}</a><a class="btn btn-sm" href="${L.base}/specification/0.2/changes/">${esc(t('changes', L))}</a></div></li>
<li><h2>0.4 <span class="pill">${esc(t('next03', L))}</span></h2><p>${esc(t('next04_p', L))}</p><div class="btnrow"><a class="btn btn-sm" href="${L.base}/specification/0.4/">${esc(t('read04', L))}</a></div></li>
<li><h2>0.3 <span class="pill">${esc(t('next03', L))}</span></h2><p>${esc(t('next03_p', L))}</p><div class="btnrow"><a class="btn btn-sm" href="${L.base}/specification/0.3/">${esc(t('read03', L))}</a></div></li>
<li><h2>0.1 <span class="pill">${esc(t('prev', L))}</span></h2><p>${esc(t('prev_p', L))}</p><div class="btnrow"><a class="btn btn-sm" href="${GH}/tree/main/spec/0.1">${esc(t('read01', L))}</a></div></li>
</ul>
<h2>${esc(t('parts_h', L))}</h2><div class="tbl"><table><tbody>${versionRows}</tbody></table></div>`;
    emit(L, '/specification/', page({ L, route: '/specification/', nav: 'spec', title: t('spec_title', L), h1: t('spec_h1', L), desc: t('spec_desc', L), main: vmain, kind: 'website' }));
    // changes page
    const r0 = rendered[`${L.code}/part-0`];
    const sec = /<h2 id="6-[^"]*">[\s\S]*?<\/h2>([\s\S]*)$/.exec(r0.html)?.[1] ?? '';
    const norm = sec.split(/<h2 /)[0].trim();
    if (!norm) problems.push(`no section 6 in part 0 (${L.code})`);
    const NEWROWS = ctx.changeRows(L);
    const cmain = `<h1>${esc(t('ch_h1', L))}</h1><p class="lead2">${esc(t('ch_lead', L))}</p>
<h2>${esc(t('ch_new', L))}</h2><div class="tbl"><table><thead><tr><th>${esc(t('ch_th', L)[0])}</th><th>${esc(t('ch_th', L)[1])}</th></tr></thead><tbody>${NEWROWS.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</tbody></table></div>
<h2>${esc(t('ch_norm', L))}</h2>${norm.replace(/href="#/g, `href="${L.base}/specification/0.2/part-0/#`)}
<h2>${esc(t('ch_same', L))}</h2><p>${esc(t('ch_same_p', L))}</p>
<h2>${esc(t('ch_migrate', L))}</h2><p>${esc(t('ch_migrate_p', L))}</p>
<p><a class="btn btn-primary btn-sm" href="${L.base}/specification/0.2/">${esc(t('read02', L))}</a> <a class="btn btn-sm" href="${GH}/tree/main/spec/0.1">${esc(t('read01', L))}</a></p>`;
    emit(L, '/specification/0.2/changes/', page({ L, route: '/specification/0.2/changes/', nav: 'spec', title: t('ch_h1', L), h1: t('ch_h1', L), desc: t('ch_desc', L), banner: specBanner(L), main: cmain,
      crumbs: [[w('nav_spec', L), `${L.base}/specification/`], ['0.2', `${L.base}/specification/0.2/`]] }));
  }
  return { problems, rendered };
}
