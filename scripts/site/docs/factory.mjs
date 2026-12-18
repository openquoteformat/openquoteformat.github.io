// The Factory page: what the optional factory module of OpenQuote Format 0.3 is, how to try it, and the gallery of the order forms
// of the two examples (window, entrance-door) as PDF forms. The gallery comes from factory/gallery/gallery.json
// (scripts/make-factory-gallery.mjs). The page uses the same filters and cards as the print gallery.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit } from './common.mjs';

const T = {
  h1: ['Factory', 'Usine'],
  desc: ['The optional factory module of OpenQuote Format 0.3 (working draft): the supplier order forms that a workshop asks for, filled from an order, as PDF forms with real fields, with a check. Gallery of example forms.', 'Le module usine facultatif d’OpenQuote Format 0.3 (brouillon de travail) : les bons de commande fournisseur qu’un atelier demande, remplis depuis une commande, en PDF à vrais champs, avec un contrôle. Galerie de bons d’exemple.'],
  lead: ['A workshop often asks for its own order form, filled in by hand from an order that already says everything. The factory module fills it. From the order and the package it writes a plan, draws the forms as PDF forms with real fields, and checks that the PDF says what the plan says.', 'Un atelier demande souvent son propre bon de commande, rempli à la main à partir d’une commande qui dit déjà tout. Le module usine le remplit. À partir de la commande et du paquet, il écrit un plan, dessine les bons en PDF à vrais champs, et vérifie que le PDF dit ce que dit le plan.'],
  opt: ['A working draft of 0.3 and an optional module: a reader that ignores factory/ stays conformant and prices the same way. A form helps the dealer, it does not decide: what the plan cannot say stays empty, highlighted, and every field can be edited. Nothing is sent, and no price is written.', 'Un brouillon de la 0.3 et un module facultatif : un lecteur qui ignore factory/ reste conforme et calcule pareil. Un bon aide le revendeur, il ne décide pas : ce que le plan ne sait pas dire reste vide, surligné, et chaque champ reste modifiable. Rien n’est envoyé, et aucun prix n’est écrit.'],
  b_gallery: ['Gallery of forms', 'Galerie de bons'], b_part4: ['Part 4, Factory', 'Partie 4, Usine'], b_guide: ['Guide: fill the order forms', 'Guide : remplir les bons de commande'],
  what_h: ['What factory/ is', 'Ce qu’est factory/'],
  what: [
    ['The plan', 'a JSON document, a pure function of the order, the package and the request. It says which forms are needed, which lines each has, what every box holds and where each value comes from.'],
    ['Forms', 'a table of lines or a sheet for each entry, written as a design (a JSON description, no code) or as a template for a very drawn form. Several forms can serve one order, and an annex can follow a form.'],
    ['Tables of codes', 'the workshop has its own codes. A table turns the id of a value of the tariff into the code of the workshop, and says what is missing.'],
    ['Scripts', 'for what a table cannot say: a value that reads other units of the order, or a form that only a rule on several units adds. They run in a sandbox with no clock and no network, and return operations, never a plan.'],
  ],
  whatFr: [
    ['Le plan', 'un document JSON, fonction pure de la commande, du paquet et de la demande. Il dit quels bons sont nécessaires, quelles lignes a chacun, ce que contient chaque case et d’où vient chaque valeur.'],
    ['Les bons', 'un tableau de lignes ou une fiche par entrée, écrit comme un dessin (une description JSON, sans code) ou comme un gabarit pour un bon très dessiné. Plusieurs bons peuvent servir une commande, et une annexe peut suivre un bon.'],
    ['Les tables de codes', 'l’atelier a ses propres codes. Une table transforme l’identifiant d’une valeur du tarif en code de l’atelier, et dit ce qui manque.'],
    ['Les scripts', 'pour ce qu’une table ne sait pas dire : une valeur qui lit d’autres unités de la commande, ou un bon qu’une règle sur plusieurs unités peut seule ajouter. Ils tournent dans un bac à sable sans horloge ni réseau, et renvoient des opérations, jamais un plan.'],
  ],
  chain_h: ['From the order to the checked PDF', 'De la commande au PDF contrôlé'],
  chain_p: ['The plan is the single source: everything written on a form is first in the plan, and the plan is attached to the PDF. The check replays the plan from the order and the package, reads the fields of the PDF and compares them.', 'Le plan est la source unique : tout ce qui est écrit sur un bon est d’abord dans le plan, et le plan est joint au PDF. Le contrôle rejoue le plan à partir de la commande et du paquet, lit les champs du PDF et les compare.'],
  chain_alt: ['order, package and request give a plan; the plan gives HTML, then a PDF with fields; the check replays the plan and reads the PDF', 'la commande, le paquet et la demande donnent un plan ; le plan donne du HTML, puis un PDF à champs ; le contrôle rejoue le plan et lit le PDF'],
  try_h: ['Try it', 'Essayez'], try_p: ['With the repositories side by side (spec and tools), from tools/reader:', 'Avec les dépôts côte à côte (spec et tools), depuis tools/reader :'],
  g_h: ['Gallery of example forms', 'Galerie de bons d’exemple'],
  g_lead: ['{n} PDF forms made from the two examples that carry a factory/ folder, in English and French, one PDF for each form. Each was replayed by the check before it was published. Open one in a PDF reader to see the fields; the yellow boxes are the cells to complete. Suppliers, brands and orders are invented.', '{n} bons PDF générés à partir des deux exemples qui portent un dossier factory/, en français et en anglais, un PDF par bon. Chacun a été rejoué par le contrôle avant publication. Ouvrez-en un dans un lecteur PDF pour voir les champs ; les cases jaunes sont les cellules à compléter. Fournisseurs, marques et commandes sont inventés.'],
  f_kind: ['Layout', 'Mise en page'], f_lang: ['Language', 'Langue'], f_ex: ['Example', 'Exemple'], f_all: ['All', 'Tous'], f_allf: ['All', 'Toutes'], f_count: ['shown', 'affichés'],
  table: ['Table', 'Tableau'], sheet: ['Sheet', 'Fiche'],
  pdf: ['PDF', 'PDF'], fields: ['fields', 'champs'], todo: ['cells to complete', 'cellules à compléter'], todo_one: ['cell to complete', 'cellule à compléter'], alt_thumb: ['First page of the PDF form: {x}', 'Première page du bon PDF : {x}'],
  limits_h: ['Known limits of this draft', 'Limites connues de ce brouillon'],
  limits: ['The labels of the codes in the example tables are in English only, the door sheet of the entrance-door example is written in English only (its French card shows English text), a form that only a dispatcher adds needs a condition that is never true, and a unit is never split into several lines. The guide lists them.', 'Les libellés des codes des tables d’exemple sont en anglais seulement, la fiche de porte de l’exemple entrance-door est écrite en anglais seulement (sa fiche française montre donc du texte anglais), un bon que seul un répartiteur ajoute demande une condition jamais vraie, et une unité n’est jamais coupée en plusieurs lignes. Le guide les énumère.'],
  src_note: ['These PDF files are made with the factory tool of this project (Chrome engine) from the examples of the specification repository.', 'Ces fichiers PDF sont générés avec l’outil usine de ce projet (moteur Chrome) à partir des exemples du dépôt de la spécification.'],
  next_h: ['Where to go next', 'Pour aller plus loin'],
};
const t = (k, L) => T[k][L.i];
const sizeKb = (b) => (b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const dims = (it) => (it.paper.orientation === 'landscape' ? [702, 496] : [496, 702]);

export function loadFactoryGallery() {
  const f = join(ctx.SITE, 'factory/gallery/gallery.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
}

export function buildFactory() {
  const { LANGS, GH } = ctx;
  const g = loadFactoryGallery();
  const problems = [];
  if (!g) problems.push('factory/gallery/gallery.json is missing: run scripts/make-factory-gallery.mjs');
  for (const L of Object.values(LANGS)) {
    const i = L.i, fr = L.code === 'fr';
    const what = (fr ? T.whatFr : T.what).map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('');
    // the chain, drawn in text so that it reads in any viewer
    const chain = fr
      ? 'commande + paquet + demande ──▶ plan ──▶ HTML ──▶ PDF à champs ──▶ contrôle\n                              └─ joint au PDF sous le nom oqf-plan.json'
      : 'order + package + request ──▶ plan ──▶ HTML ──▶ PDF with fields ──▶ check\n                             └─ attached to the PDF as oqf-plan.json';
    let gal = '';
    if (g) {
      const exs = [...new Set(g.items.map((x) => x.example))], kinds = [...new Set(g.items.map((x) => x.layout))];
      const opt = (v, lab) => `<option value="${esc(v)}">${esc(lab)}</option>`;
      const cards = g.items.map((it) => {
        const [w, h] = dims(it);
        const id = `${it.example}-${it.form}-${it.lang}`;
        const alt = t('alt_thumb', L).replace('{x}', `${it.product[i]}, ${it.label[i]}`);
        return `<li class="gcard" id="${id}" data-style="${it.layout}" data-lang="${it.lang}" data-example="${it.example}">
<a class="th" href="${it.pdf}" aria-label="${esc(t('pdf', L))}: ${esc(it.label[i])}"><img src="${it.thumb}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(alt)}"></a>
<div class="info"><h3>${esc(it.label[it.lang === 'fr' ? 1 : 0])}</h3><div class="sub2">${esc(it.product[i])} · ${esc(it.brand)}</div>
<div class="chips" style="margin:2px 0"><span class="pill">${esc(t(it.layout, L))}</span><span class="pill">${it.lang.toUpperCase()}</span></div>
<div class="facts">${it.pages} ${it.pages === 1 ? 'page' : 'pages'} · ${esc(it.paper.name)} ${fr ? (it.paper.orientation === 'landscape' ? 'paysage' : 'portrait') : it.paper.orientation}<br>${it.fields} ${esc(t('fields', L))} · ${it.todo} ${esc(t(it.todo === 1 ? 'todo_one' : 'todo', L))}</div>
<div class="dlrow"><a href="${it.pdf}" download>${esc(t('pdf', L))} · ${sizeKb(it.pdfBytes)}</a></div></div></li>`;
      }).join('\n');
      gal = `<h2 id="gallery">${esc(t('g_h', L))}</h2><p>${esc(t('g_lead', L).replace('{n}', g.items.length))}</p>
<div class="gfilters" role="group" aria-label="${esc(t('g_h', L))}">
<label>${esc(t('f_kind', L))} <select id="gf-style"><option value="">${esc(t('f_all', L))}</option>${kinds.map((k) => opt(k, t(k, L))).join('')}</select></label>
<label>${esc(t('f_lang', L))} <select id="gf-lang" data-default="${L.code}"><option value="">${esc(t('f_allf', L))}</option>${opt('en', 'English')}${opt('fr', 'Français')}</select></label>
<label>${esc(t('f_ex', L))} <select id="gf-ex"><option value="">${esc(t('f_all', L))}</option>${exs.map((e) => opt(e, g.items.find((x) => x.example === e).product[i])).join('')}</select></label>
<output id="gf-count" aria-live="polite" data-label="${esc(t('f_count', L))}" data-total="${g.items.length}"></output></div>
<ul class="ggrid" id="ggrid">${cards}</ul>
<p class="meta-line">${esc(t('src_note', L))}</p>`;
    }
    const ex = `../../spec/examples/entrance-door`;
    const main = `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>
<p class="notice"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>${esc(t('opt', L))}</span></p>
<div class="btnrow"><a class="btn btn-primary" href="#gallery">${esc(t('b_gallery', L))}</a><a class="btn" href="${L.base}/specification/0.3/part-4-factory/">${esc(t('b_part4', L))}</a><a class="btn" href="${L.base}/guides/order-forms/">${esc(t('b_guide', L))}</a></div>
<h2 id="what">${esc(t('what_h', L))}</h2><ul class="cards2">${what}</ul>
<h2 id="chain">${esc(t('chain_h', L))}</h2><p>${esc(t('chain_p', L))}</p>
<pre role="img" aria-label="${esc(t('chain_alt', L))}"><code>${esc(chain)}</code></pre>
<h2 id="try">${esc(t('try_h', L))}</h2><p>${esc(t('try_p', L))}</p>
<pre><code>node bin/oqf.js factory plan  ${ex} ${ex}/factory/examples/order-doors.json
node bin/oqf.js factory pdf   ${ex} ${ex}/factory/examples/order-doors.json --out /tmp/doors --locale ${L.code}
node bin/oqf.js factory check ${ex} ${ex}/factory/examples/order-doors.json --pdf /tmp/doors/all.pdf --locale ${L.code}</code></pre>
${gal}
<h2 id="limits">${esc(t('limits_h', L))}</h2><p>${esc(t('limits', L))} <a href="${L.base}/guides/order-forms/#${fr ? '7-limites-des-exemples-et-de-ce-brouillon' : '7-limits-of-the-examples-and-of-this-draft'}">${esc(t('b_guide', L))}</a></p>
<h2>${esc(t('next_h', L))}</h2><ul>
<li><a href="${L.base}/specification/0.3/part-4-factory/">${fr ? 'La partie 4 de la spécification (brouillon 0.3)' : 'Part 4 of the specification (0.3 working draft)'}</a></li>
<li><a href="${L.base}/guides/order-forms/">${esc(t('b_guide', L))}</a></li>
<li><a href="${GH}/tree/main/examples">${fr ? 'Les exemples, avec leurs dossiers factory' : 'The examples, with their factory folders'}</a></li>
<li><a href="${GH}/tree/main/conformance/0.3/factory">${fr ? 'La suite de conformité du module usine' : 'The conformance suite of the factory module'}</a></li></ul>`;
    emit(L, '/factory/', page({ L, route: '/factory/', nav: 'factory', title: t('h1', L), h1: t('h1', L), desc: t('desc', L), main, kind: 'website' }));
  }
  return { problems, count: g?.items.length ?? 0 };
}
