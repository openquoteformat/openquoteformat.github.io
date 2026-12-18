// Two more pages of the Print section: the starter models (/print/starters/) and the capabilities of the PDF engines (/print/engines/).
// The starters come from scripts/make-starters.mjs (print/starters/), the engine table from tools/print/README(.fr).md.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit } from './common.mjs';
import { loadMarkdownIt, renderMarkdown } from './markdown.mjs';
import { STYLES } from './print.mjs';

const T = {
  s_h1: ['Starter models', 'Modèles de départ'],
  s_desc: ['Five free starter models for printing a tariff (classic, modern, inventive, catalogue, dense list), CC0, with four page layouts: how to copy them and what they look like.', 'Cinq modèles de départ libres pour imprimer un tarif (classique, moderne, inventif, catalogue, liste dense), CC0, avec quatre mises en page : comment les copier et ce qu’ils donnent.'],
  s_lead: ['Five styles and four page layouts, with no brand and no hand-written amount: every price is asked of the reader. They are CC0: copy them, change them, sell what you make with them. Below, each one printed on the roller-shutter example.', 'Cinq styles et quatre mises en page, sans marque ni montant écrit à la main : chaque prix est demandé au lecteur. Ils sont CC0 : copiez-les, modifiez-les, vendez ce que vous en faites. Ci-dessous, chacun imprimé sur l’exemple des volets roulants.'],
  s_info: ['Informative: Part 3 §14 describes the starters; they are not required by the specification.', 'Informatif : la partie 3, §14, décrit les modèles de départ ; la spécification ne les impose pas.'],
  s_how: ['How to copy a starter', 'Comment copier un modèle de départ'],
  s_steps: [
    ['Copy the folder of a style into print/models/<name>/ of your package (for example print/models/classic/).', 'Copiez le dossier d’un style dans print/models/<nom>/ de votre paquet (par exemple print/models/classic/).'],
    ['Copy the files layouts/*.liquid into print/shared/layouts/ (only if you call the page layouts), and the rules of layouts/layouts.css into your style sheet.', 'Copiez les fichiers layouts/*.liquid dans print/shared/layouts/ (seulement si vous appelez les mises en page), et les règles de layouts/layouts.css dans votre feuille de style.'],
    ['List the model in print/manifest.json (path, template "main.liquid", rights), then seal the files in the package manifest.', 'Déclarez le modèle dans print/manifest.json (path, template « main.liquid », rights), puis scellez les fichiers dans le manifeste du paquet.'],
    ['Make it yours: a model of your own with "extends": "models/classic/settings.json", its own theme variables (§4.3), its logo, its fonts.', 'Faites-le vôtre : un modèle à vous avec "extends": "models/classic/settings.json", ses variables theme (§4.3), son logo, ses polices.'],
  ],
  s_rights: ['Rights a starter needs: tariff.read and price.compute.', 'Droits nécessaires à un modèle de départ : tariff.read et price.compute.'],
  s_layouts_h: ['The page layouts', 'Les mises en page'],
  s_layouts: ['table-and-photo, two-columns, photo and product-page (Part 3 §6.4). In a Markdown page: [table-and-photo vr_alu37 photo=media/window.svg side=left].', 'table-and-photo, two-columns, photo et product-page (partie 3, §6.4). Dans une page Markdown : [table-and-photo vr_alu37 photo=media/window.svg side=left].'],
  s_cover: ['cover', 'couverture'], s_inside: ['inside page', 'page intérieure'], s_pdf: ['PDF', 'PDF'], s_src: ['Source on GitHub', 'Source sur GitHub'], s_lic: ['Licence: CC0 (public domain).', 'Licence : CC0 (domaine public).'],
  s_note: ['These renderings use the generic template of each starter on the roller-shutter tariff, without a brand; your own model will add its logo, fonts and wording.', 'Ces rendus emploient le gabarit générique de chaque modèle de départ sur le tarif des volets roulants, sans marque ; votre modèle ajoutera son logo, ses polices et ses mots.'],
  s_alt: ['{s} starter, {p}', 'Modèle de départ {s}, {p}'],
  e_h1: ['PDF engine capabilities', 'Capacités des moteurs PDF'],
  e_desc: ['What each PDF engine (Chrome, Gotenberg, Paged.js) can do with an OpenQuote Format print document, capability by capability, as tested by the reference implementation.', 'Ce que chaque moteur PDF (Chrome, Gotenberg, Paged.js) sait faire d’un document d’impression OpenQuote Format, capacité par capacité, tel que testé par l’implémentation de référence.'],
  e_lead: ['The specification does not name a PDF engine: any program that turns HTML and CSS Paged Media into PDF will do (Part 3 §8.6). This table is the result of the tests of the reference implementation. It is generated from the README of the print tool, so it is always the current one.', 'La spécification ne nomme aucun moteur PDF : tout programme qui transforme du HTML et du CSS Paged Media en PDF convient (partie 3, §8.6). Ce tableau est le résultat des tests de l’implémentation de référence. Il est tiré du README de l’outil d’impression : c’est toujours le tableau à jour.'],
  e_out: ['Not in 0.2', 'Hors de la 0.2'],
  e_outp: ['The entry page print/index.html and its parameters in the fragment of the address (model, scope, range, product, selection, paper, lang, market, tax) are not part of 0.2. A reference implementation may offer such a page as an informative convenience; 0.2 does not define it (Part 3 §16).', 'La page d’entrée print/index.html et ses paramètres dans le fragment de l’adresse (model, scope, range, product, selection, paper, lang, market, tax) ne font pas partie de la 0.2. Une implémentation de référence peut offrir une telle page comme commodité informative ; la 0.2 ne la définit pas (partie 3, §16).'],
  e_src: ['Source: README of the print tool', 'Source : README de l’outil d’impression'],
  e_back: ['Back to Print', 'Retour à Impression'],
};
const t = (k, L) => T[k][L.i];
const SLUG = { s14: ['14-styles-and-themes', '14-styles-et-thèmes'], s16: ['16-not-in-02', '16-hors-de-la-02'] };
const NOTICE = (txt) => `<p class="notice"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>${esc(txt)}</span></p>`;
export const OUT_OF_SCOPE = (L) => `${NOTICE(t('e_outp', L))}`;

// The engine table and its notes, taken from the README of the print tool (so the figures are the tested ones, never typed here).
let MD;
export function engineHtml(L, problems) {
  const { ROOT, GH } = ctx;
  MD ??= loadMarkdownIt(ROOT);
  const i = L.i, file = join(ROOT, 'tools/print', i ? 'README.fr.md' : 'README.md');
  const md = readFileSync(file, 'utf8');
  const start = md.search(i ? /^## Moteurs PDF/m : /^## PDF engines/m);
  if (start < 0) { problems.push(`${file}: the engines section was not found`); return ''; }
  const rest = md.slice(start), end = rest.indexOf('\n## ', 5);
  const section = rest.slice(rest.indexOf('\n') + 1, end < 0 ? undefined : end);   // without the heading: the page has its own
  return renderMarkdown(section, { MarkdownIt: MD, file, repoRoot: ROOT, route: () => null, ghBase: GH, tocLevels: [2] }).html;
}

export function buildPrintExtra() {
  const { LANGS, ROOT, GH } = ctx;
  const problems = [];
  const starters = existsSync(join(ctx.SITE, 'print/starters/starters.json')) ? JSON.parse(readFileSync(join(ctx.SITE, 'print/starters/starters.json'), 'utf8')) : null;
  if (!starters) problems.push('print/starters/starters.json is missing: run scripts/make-starters.mjs');
  for (const L of Object.values(LANGS)) {
    const i = L.i;
    // ---- starters ----
    if (starters) {
      const cards = Object.keys(STYLES).slice(0, 5).map((s) => {
        const it = starters.items.find((x) => x.style === s && x.lang === L.code);
        if (!it) { problems.push(`no starter rendering for ${s} (${L.code})`); return ''; }
        const img = (p, lab) => `<figure><img src="/print/starters/${s}-${L.code}-p${p}.webp" alt="${esc(t('s_alt', L).replace('{s}', STYLES[s][i]).replace('{p}', lab))}" loading="lazy"><figcaption>${esc(lab)}</figcaption></figure>`;
        return `<li class="scard" id="${s}"><h2>${esc(STYLES[s][i])} <code>${s}</code></h2><p>${esc(STYLES[s][2 + i])}</p>
<div class="spair">${img(1, t('s_cover', L))}${it.pages > 1 ? img(2, t('s_inside', L)) : ''}</div>
<p class="facts">${it.pages} ${it.pages === 1 ? 'page' : 'pages'} · <a href="/print/starters/${s}-${L.code}.pdf" download>${esc(t('s_pdf', L))} (${Math.round(it.pdfBytes / 1024)} KB)</a> · <a href="${GH}/tree/main/print/0.2/starters/${s}">${esc(t('s_src', L))}</a></p></li>`;
      }).join('\n');
      const steps = T.s_steps.map((x) => `<li>${esc(x[i])}</li>`).join('');
      const main = `<h1>${esc(t('s_h1', L))}</h1><p class="lead2">${esc(t('s_lead', L))}</p>
${NOTICE(t('s_info', L))}
<p><a class="btn btn-sm" href="${L.base}/specification/0.2/part-3/#${SLUG.s14[i]}">${i ? 'Lire la partie 3, §14' : 'Read Part 3, §14'} →</a> <a class="btn btn-sm" href="${GH}/tree/main/print/0.2/starters">GitHub</a></p>
<h2 id="how">${esc(t('s_how', L))}</h2><ol>${steps}</ol><p>${esc(t('s_rights', L))}</p>
<pre><code>cp -r spec/print/0.2/starters/classic   my-package/print/models/classic
cp    spec/print/0.2/starters/layouts/*.liquid my-package/print/shared/layouts/</code></pre>
<h2 id="layouts">${esc(t('s_layouts_h', L))}</h2><p>${esc(t('s_layouts', L))}</p>
<ul class="scards">${cards}</ul>
<p class="meta-line">${esc(t('s_note', L))} ${esc(t('s_lic', L))} <a href="${L.base}/print/">${esc(t('e_back', L))}</a></p>`;
      emit(L, '/print/starters/', page({ L, route: '/print/starters/', nav: 'print', title: t('s_h1', L), h1: t('s_h1', L), desc: t('s_desc', L), main, kind: 'website', og: '/og-print' + L.ogSuffix + '.png', crumbs: [[i ? 'Impression' : 'Print', `${L.base}/print/`]] }));
    }
    // ---- engines ----
    const html = engineHtml(L, problems);
    if (!html) continue;
    const main = `<h1>${esc(t('e_h1', L))}</h1><p class="lead2">${esc(t('e_lead', L))}</p>${html}
<h2 id="out">${esc(t('e_out', L))}</h2>${NOTICE(t('e_outp', L))}
<p class="meta-line">${esc(t('e_src', L))}: <a href="${ctx.GH.replace('/spec', '/tools')}/blob/main/print/README${i ? '.fr' : ''}.md">tools/print/README${i ? '.fr' : ''}.md</a> · <a href="${L.base}/print/">${esc(t('e_back', L))}</a></p>`;
    emit(L, '/print/engines/', page({ L, route: '/print/engines/', nav: 'print', title: t('e_h1', L), h1: t('e_h1', L), desc: t('e_desc', L), main, kind: 'website', og: '/og-print' + L.ogSuffix + '.png', crumbs: [[i ? 'Impression' : 'Print', `${L.base}/print/`]] }));
  }
  return { problems };
}
