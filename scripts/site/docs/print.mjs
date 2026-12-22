// The Print section: the overview (what print/ is, the chain, the styles, the engines) and the gallery of every example
// in every model and language. The gallery comes from print/gallery/gallery.json (scripts/make-print-gallery.mjs).
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit } from './common.mjs';
import { OUT_OF_SCOPE, engineHtml } from './print-extra.mjs';

const T = {
  h1: ['Print', 'Impression'],
  desc: ['Price lists, product sheets and catalogues as PDF from the price list, in several styles and languages. A check asks the reader again for every amount the document marks.', 'Listes de prix, fiches produit et catalogues PDF tirés du tarif, en plusieurs styles et langues. Un contrôle redemande au lecteur chaque montant marqué dans le document.'],
  title: ['Print price lists and catalogues', 'Imprimer listes de prix et catalogues'],
  lead: ['A package can carry a folder print/ with print models. From the tariff and a model, a renderer writes a document where every price is asked of the reader, makes the PDF, then checks the marked amounts against the reader.', 'Un paquet peut porter un dossier print/ avec des modèles d’impression. À partir du tarif et d’un modèle, un moteur de rendu écrit un document où chaque prix est demandé au lecteur, fabrique le PDF, puis compare les montants marqués à ceux du lecteur.'],
  opt: ['An optional module: a reader that ignores print/ stays conformant. Nothing for printing is ever written in the tariff itself.', 'Un module facultatif : un lecteur qui ignore print/ reste conforme. Rien pour l’impression n’est jamais écrit dans le tarif lui-même.'],
  b_gallery: ['Open the gallery', 'Ouvrir la galerie'], b_funcs: ['Function reference', 'Référence des fonctions'], b_part3: ['Read Part 3', 'Lire la partie 3'], b_guide: ['Print your tariff', 'Imprimer votre tarif'], b_starters: ['Starter models', 'Modèles de départ'], b_engines: ['Engine capabilities', 'Capacités des moteurs'], eng_full: ['The full table, as tested', 'Le tableau complet, tel que testé'],
  what_h: ['What print/ is', 'Ce qu’est print/'],
  what: [['Models', 'a model is a template, or a set of Markdown pages, with a style sheet: a price list, a product sheet, a catalogue. A package carries several, in several languages.'], ['Price tags', 'a tag such as {% grid %} or {% price %} does not hold a number: it asks the reader and marks what it writes, so the amount can be asked again.'], ['A check', 'for the input written on it, each marked amount (grid cell, option supplement, “Included”, “from” price) is asked of the reader again, to the cent, and looked for in the text of the PDF. An amount without a mark is refused, so is broken text. It does not prove that a “from” price is the smallest one, nor read the sentences of the model.'], ['Files of the package', 'templates, styles, fonts and images are listed with their hash in the package manifest: no address from outside, no surprise.']],
  whatFr: [['Les modèles', 'un modèle est un gabarit, ou un ensemble de pages Markdown, avec une feuille de style : une liste de prix, une fiche produit, un catalogue. Un paquet en porte plusieurs, en plusieurs langues.'], ['Les balises de prix', 'une balise comme {% grid %} ou {% price %} ne contient pas de nombre : elle interroge le lecteur et marque ce qu’elle écrit, pour qu’on puisse redemander le montant.'], ['Un contrôle', 'pour la saisie écrite sur lui, chaque montant marqué (case de grille, supplément d’option, « Inclus », prix « à partir de ») est redemandé au lecteur, au centime, et cherché dans le texte du PDF. Un montant sans marque est refusé, un texte cassé aussi. Il ne prouve pas qu’un prix « à partir de » est le plus petit, et ne relit pas les phrases du modèle.'], ['Des fichiers du paquet', 'gabarits, styles, polices et images sont listés avec leur empreinte dans le manifeste du paquet : aucune adresse extérieure, aucune surprise.']],
  chain_h: ['The chain, from the tariff to the checked PDF', 'La chaîne, du tarif au PDF contrôlé'],
  chain_p: ['The same HTML goes through any engine that implements CSS Paged Media. The check closes the loop.', 'Le même HTML passe par tout moteur qui met en œuvre CSS Paged Media. Le contrôle boucle la chaîne.'],
  chain_alt: ['Diagram: tariff and print folder, the reader, templates, HTML with marked amounts, PDF engine, PDF, check', 'Schéma : tarif et dossier print, le lecteur, les gabarits, HTML avec montants marqués, moteur PDF, PDF, contrôle'],
  made_h: ['How a model is made', 'Comment un modèle est fait'],
  made_p: ['A folder print/ in the package, a layout that holds the page, blocks the model fills, and renders for repeated parts.', 'Un dossier print/ dans le paquet, une mise en page qui tient la page, des blocs que le modèle remplit, et des rendus pour les parties répétées.'],
  tree_alt: ['The print folder inside a package: manifest, models, shared layouts, locales, data, images, fonts', 'Le dossier print dans un paquet : manifeste, modèles, mises en page partagées, variantes de langue, données, images, polices'],
  lbr_alt: ['Layout, block and render: how a template is assembled', 'Mise en page, bloc et rendu : comment un gabarit est assemblé'],
  named_alt: ['Named pages: different paper formats in one document', 'Pages nommées : plusieurs formats de papier dans un document'],
  styles_h: ['Styles: the same tariff, many looks', 'Styles : le même tarif, plusieurs allures'],
  styles_p: ['A style is a settings file and a style sheet; the tags stay the same. The examples of this project show five families, spread over eleven fictitious tariffs, with A4 and A3, portrait and landscape.', 'Un style est un fichier de réglages et une feuille de style ; les balises restent les mêmes. Les exemples de ce projet montrent cinq familles, réparties sur onze tarifs fictifs, en A4 et en A3, portrait et paysage.'],
  eng_h: ['PDF engines, and what was tested', 'Moteurs PDF, et ce qui a été testé'],
  eng_p: ['The specification does not name an engine. The reference implementation prints one document that uses every capability with each of three free engines, and checks the PDF capability by capability. Chrome is the default.', 'La spécification ne nomme pas de moteur. L’implémentation de référence imprime un document qui emploie chaque capacité avec chacun de trois moteurs libres, et vérifie le PDF capacité par capacité. Chrome est le moteur par défaut.'],
  try_h: ['Try it', 'Essayez'],
  try_p: ['With the repositories side by side (spec and tools), from tools/reader:', 'Avec les dépôts côte à côte (spec et tools), depuis tools/reader :'],
  next_h: ['Where to go next', 'Pour aller plus loin'],
  g_h1: ['Print gallery', 'Galerie d’impression'],
  g_desc: ['Example price lists, product sheets and catalogues as PDF files to download: classic, modern, inventive, catalogue and dense list styles.', 'Exemples de listes de prix, fiches produit et catalogues en PDF à télécharger : styles classique, moderne, inventif, catalogue et liste dense.'],
  g_title: ['Price list examples in PDF', 'Exemples de listes de prix en PDF'],
  g_lead: ['{n} PDF files: {e} fictitious tariffs, each printed with several models in English and French. Every marked amount in them was asked of the reader and replayed by the check; the numbers below say how many. Suppliers, brands and prices are invented.', '{n} fichiers PDF : {e} tarifs fictifs, chacun imprimé avec plusieurs modèles en français et en anglais. Chaque montant marqué a été demandé au lecteur et rejoué par le contrôle ; les nombres ci-dessous disent combien. Fournisseurs, marques et prix sont inventés.'],
  f_style: ['Style', 'Style'], f_lang: ['Language', 'Langue'], f_ex: ['Example', 'Exemple'], f_all: ['All', 'Tous'], f_allf: ['All', 'Toutes'], f_count: ['shown', 'affichés'],
  pdf: ['PDF', 'PDF'], amounts: ['amounts checked', 'montants contrôlés'], page1: ['page', 'page'],
  alt_thumb: ['First page of the PDF: {x}', 'Première page du PDF : {x}'],
  l_h: ['The styles', 'Les styles'],
  src_note: ['These PDF files are made with the print tool of this project (Chrome engine) from the examples of the specification repository.', 'Ces fichiers PDF sont fabriqués avec l’outil d’impression de ce projet (moteur Chrome) à partir des exemples du dépôt de la spécification.'],
};
const t = (k, L) => T[k][L.i];
export const STYLES = {
  classic: ['Classic', 'Classique', 'A paper price list: serif type, thin rules, close tables.', 'Une liste de prix papier : empattements, filets fins, tableaux serrés.'],
  modern: ['Modern', 'Moderne', 'Airy: sans-serif type, frank colours, generous margins.', 'Aéré : sans empattement, couleurs franches, grandes marges.'],
  inventive: ['Inventive', 'Inventif', 'A magazine: visual grids, large pictures, brand colours.', 'Un magazine : grilles visuelles, grandes images, couleurs de marque.'],
  catalogue: ['Catalogue', 'Catalogue', 'Commercial: coloured title bands, large images, prices under thumbnails.', 'Commercial : bandeaux de titre colorés, grandes images, prix sous les vignettes.'],
  'dense-list': ['Dense list', 'Liste dense', 'A long price list in small type: no pictures, tight tables.', 'Une longue liste de prix en petits caractères : sans images, tableaux serrés.'],
  tour: ['Function tour', 'Visite des fonctions', 'One page per family of functions, each called once.', 'Une page par famille de fonctions, chacune appelée une fois.'],
  form: ['PDF form', 'Formulaire PDF', 'An order form with fields and calculated totals.', 'Un bon de commande avec champs et totaux calculés.'],
};
const sizeKb = (b) => (b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const dims = (it) => (it.paper.orientation === 'landscape' ? [702, 496] : [496, 702]);

export function loadGallery() {
  const f = join(ctx.SITE, 'print/gallery/gallery.json');
  if (!existsSync(f)) return null;
  return JSON.parse(readFileSync(f, 'utf8'));
}

const alt = (it, L) => t('alt_thumb', L).replace('{x}', `${it.product[L.i]}, ${it.label[L.i]}`);
const paperLabel = (it, L) => `${it.paper.name} ${L.code === 'en' ? it.paper.orientation : it.paper.orientation === 'landscape' ? 'paysage' : 'portrait'}`;

/** A strip of thumbnails of contrasting styles (the home page and the overview): [example, model, style] picks in the language of L. */
export function stripHtml(L, picks, { withStyle = true, lazy = true } = {}) {
  const g = loadGallery();
  if (!g) return '';
  const cards = picks.map(([example, model]) => {
    const it = g.items.find((x) => x.example === example && x.model === model && x.lang === L.code);
    if (!it) throw new Error(`gallery entry ${example}/${model}/${L.code} not found`);
    const [w, h] = dims(it);
    return `<a href="${L.base}/print/gallery/#${it.example}-${it.model}-${it.lang}"><img src="${it.thumb}" width="${w}" height="${h}" style="--r:${(w / h).toFixed(4)}"${lazy ? ' loading="lazy"' : ''} decoding="async" alt="${esc(alt(it, L))}"><span>${esc(it.product[L.i])}</span><small>${withStyle ? esc(STYLES[it.style][L.i]) + ' · ' : ''}${esc(paperLabel(it, L))}</small></a>`;
  });
  return `<div class="gstrip">${cards.join('')}</div>`;
}
export const HOME_PICKS = [['entrance-door', 'price-list'], ['window', 'price-list'], ['pergola', 'price-list'], ['office-bench', 'price-list']];
export const OVERVIEW_PICKS = [['entrance-door', 'price-list'], ['window', 'price-list'], ['bicycle', 'product-sheet'], ['entrance-door', 'catalogue'], ['office-bench', 'price-list']];

export function buildPrint() {
  const { LANGS, GH } = ctx;
  const g = loadGallery();
  const problems = [];
  if (!g) problems.push('print/gallery/gallery.json is missing: run scripts/make-print-gallery.mjs');
  for (const L of Object.values(LANGS)) {
    const i = L.i;
    const A = (n) => `/specification/0.2/assets/${n}${i ? '-fr' : ''}.svg`;
    const what = (i ? T.whatFr : T.what).map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('');
    const strip = g ? stripHtml(L, OVERVIEW_PICKS, { lazy: false }) : '';
    const legend = Object.entries(STYLES).slice(0, 5).map(([k, v]) => `<li><span class="pill s-${k}">${esc(v[i])}</span> ${esc(v[2 + i])}</li>`).join('');
    const main = `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>
<p class="notice"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>${esc(t('opt', L))}</span></p>
<div class="btnrow"><a class="btn btn-primary" href="${L.base}/print/gallery/">${esc(t('b_gallery', L))}</a><a class="btn" href="${L.base}/functions/">${esc(t('b_funcs', L))}</a><a class="btn" href="${L.base}/specification/0.2/part-3/">${esc(t('b_part3', L))}</a><a class="btn" href="${L.base}/guides/print-your-tariff/">${esc(t('b_guide', L))}</a><a class="btn" href="${L.base}/print/starters/">${esc(t('b_starters', L))}</a><a class="btn" href="${L.base}/print/engines/">${esc(t('b_engines', L))}</a></div>
${strip}
<h2 id="what">${esc(t('what_h', L))}</h2><ul class="cards2">${what}</ul>
<h2 id="chain">${esc(t('chain_h', L))}</h2><p>${esc(t('chain_p', L))}</p>
<figure class="docfig chain"><img src="${A('build-chain')}" alt="${esc(t('chain_alt', L))}" width="980" loading="lazy"></figure>
<h2 id="made">${esc(t('made_h', L))}</h2><p>${esc(t('made_p', L))}</p>
<figure class="docfig"><img src="${A('package-tree')}" alt="${esc(t('tree_alt', L))}" loading="lazy"></figure>
<figure class="docfig"><img src="${A('layout-block-render')}" alt="${esc(t('lbr_alt', L))}" loading="lazy"></figure>
<figure class="docfig"><img src="${A('named-pages')}" alt="${esc(t('named_alt', L))}" loading="lazy"></figure>
<h2 id="styles">${esc(t('styles_h', L))}</h2><p>${esc(t('styles_p', L))}</p><ul>${legend}</ul>
<p><a class="btn btn-sm" href="${L.base}/print/gallery/">${esc(t('b_gallery', L))} →</a></p>
<h2 id="engines">${esc(t('eng_h', L))}</h2><p>${esc(t('eng_p', L))}</p>
${engineHtml(L, problems)}
<p><a href="${L.base}/print/engines/">${esc(t('eng_full', L))} →</a></p>
${OUT_OF_SCOPE(L)}
<h2 id="try">${esc(t('try_h', L))}</h2><p>${esc(t('try_p', L))}</p>
<pre><code>node bin/oqf.js print build ../../spec/examples/roller-shutter price-list --language ${L.code} --out /tmp/out
node bin/oqf.js print pdf   /tmp/out --out /tmp/out/price-list.pdf
node bin/oqf.js print check ../../spec/examples/roller-shutter /tmp/out --pdf /tmp/out/price-list.pdf</code></pre>
<h2>${esc(t('next_h', L))}</h2><ul>
<li><a href="${L.base}/guides/print-your-tariff/">${L.code === 'en' ? 'Print your tariff' : 'Imprimer votre tarif'}</a></li>
<li><a href="${L.base}/guides/write-a-print-model/">${L.code === 'en' ? 'Write a print model' : 'Écrire un modèle d’impression'}</a></li>
<li><a href="${L.base}/guides/implementing-a-print-renderer/">${L.code === 'en' ? 'Implementing a print renderer' : 'Écrire un moteur de rendu d’impression'}</a></li>
<li><a href="${GH}/tree/main/examples">${L.code === 'en' ? 'The examples, with their print folders' : 'Les exemples, avec leurs dossiers print'}</a></li></ul>`;
    emit(L, '/print/', page({ L, route: '/print/', nav: 'print', title: t('title', L), h1: t('h1', L), desc: t('desc', L), main, kind: 'website', og: '/og-print' + L.ogSuffix + '.png' }));

    // gallery
    if (g) {
      const exs = [...new Set(g.items.map((x) => x.example))];
      const styles = [...new Set(g.items.map((x) => x.style))];
      const opt = (v, lab) => `<option value="${esc(v)}">${esc(lab)}</option>`;
      const cards = g.items.map((it) => {
        const [w, h] = dims(it);
        const id = `${it.example}-${it.model}-${it.lang}`;
        return `<li class="gcard" id="${id}" data-style="${it.style}" data-lang="${it.lang}" data-example="${it.example}"${it.lang === L.code ? '' : ' hidden'}>
<a class="th" href="${it.pdf}" aria-label="${esc(t('pdf', L))}: ${esc(it.product[i])}, ${esc(it.label[i])}"><img src="${it.thumb}" width="${w}" height="${h}" decoding="async" alt="${esc(alt(it, L))}"></a>
<div class="info"><h2>${esc(it.product[i])}</h2><div class="sub2">${esc(it.label[i])} · ${esc(it.brand)}</div>
<div class="chips" style="margin:2px 0"><span class="pill s-${it.style}">${esc(STYLES[it.style][i])}</span><span class="pill">${it.lang.toUpperCase()}</span></div>
<div class="facts">${it.pages} ${it.pages === 1 ? 'page' : 'pages'} · ${esc(paperLabel(it, L))}<br>${it.amounts} ${esc(t('amounts', L))}</div>
<div class="dlrow"><a href="${it.pdf}" download>${esc(t('pdf', L))} · ${sizeKb(it.pdfBytes)}</a></div></div></li>`;
      }).join('\n');
      const gmain = `<h1>${esc(t('g_h1', L))}</h1><p class="lead2">${esc(t('g_lead', L).replace('{n}', g.items.length).replace('{e}', exs.length))}</p>
<div class="gfilters" role="group" aria-label="${esc(t('g_h1', L))}">
<label>${esc(t('f_style', L))} <select id="gf-style"><option value="">${esc(t('f_all', L))}</option>${styles.map((s) => opt(s, STYLES[s][i])).join('')}</select></label>
<label>${esc(t('f_lang', L))} <select id="gf-lang" data-default="${L.code}"><option value="">${esc(t('f_allf', L))}</option>${opt('en', 'English')}${opt('fr', 'Français')}</select></label>
<label>${esc(t('f_ex', L))} <select id="gf-ex"><option value="">${esc(t('f_all', L))}</option>${exs.map((e) => opt(e, g.items.find((x) => x.example === e).product[i])).join('')}</select></label>
<output id="gf-count" aria-live="polite" data-label="${esc(t('f_count', L))}" data-total="${g.items.length}"></output></div>
<ul class="ggrid" id="ggrid">${cards}</ul>
<h2>${esc(t('l_h', L))}</h2><ul>${Object.entries(STYLES).map(([k, v]) => `<li><span class="pill s-${k}">${esc(v[i])}</span> ${esc(v[2 + i])}</li>`).join('')}</ul>
<p class="meta-line">${esc(t('src_note', L))} <a href="${L.base}/print/">${esc(t('h1', L))}</a></p>`;
      emit(L, '/print/gallery/', page({ L, route: '/print/gallery/', nav: 'print', title: t('g_title', L), h1: t('g_h1', L), desc: t('g_desc', L), main: gmain, kind: 'website', og: '/og-print' + L.ogSuffix + '.png',
        crumbs: [[t('h1', L), `${L.base}/print/`]] }));
    }
  }
  return { problems, count: g?.items.length ?? 0 };
}
