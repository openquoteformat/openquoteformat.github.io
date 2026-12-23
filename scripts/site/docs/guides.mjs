// Guides: the Markdown guides of the specification repository (spec/guides), English and French, as site pages.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit, w, plain } from './common.mjs';
import { loadMarkdownIt, renderMarkdown } from './markdown.mjs';
import { GUIDES, makeRoute } from './routes.mjs';
import { COMPARISON } from './comparison.mjs';
import { TARIFF_GUIDES } from './tariff-guides.mjs';

const T = {
  h1: ['Guides', 'Guides'],
  title: ['Guides: write and convert a price list', 'Guides : écrire et convertir un tarif'],
  desc: ['Write a price list, convert a paper price list or a spreadsheet, reader program, PDF printing, order forms: all the OpenQuote Format guides.', 'Écrire un tarif, convertir un tarif papier ou un tableur, programme lecteur, impression PDF, bons de commande : tous les guides OpenQuote Format.'],
  lead: ['Not normative: routes through the specification for people who build with it.', 'Non normatifs : des chemins à travers la spécification pour celles et ceux qui construisent avec.'],
  g_print: ['Print (optional module, 0.2)', 'Impression (module facultatif, 0.2)'], g_factory: ['Factory (optional module, 0.3 working draft)', 'Usine (module facultatif, brouillon 0.3)'], g_edition: ['Dealer edition (optional module, 0.4 working draft)', 'Édition du revendeur (module facultatif, brouillon 0.4)'], g_core: ['The format and the readers', 'Le format et les lecteurs'],
  new: ['new in 0.2', 'nouveau en 0.2'], on_gh: ['Source on GitHub', 'Source sur GitHub'], all: ['All guides', 'Tous les guides'],
};
const t = (k, L) => T[k][L.i];
const card = (L, route, title, desc) => `<li><h3><a href="${L.base}${route}">${esc(title)}</a></h3><p>${esc(desc)}</p></li>`;
const SETS = [['g_print', ['print-your-tariff', 'write-a-print-model', 'implementing-a-print-renderer']], ['g_factory', ['order-forms']], ['g_edition', ['make-your-own-documents']], ['g_core', ['overview', 'implementing-a-reader', 'converting-existing-tariffs', 'ai-assisted-authoring', 'ai-brief']]];
// what search results show for each guide (also the text of its card): written here, because the first paragraph of a guide is too long for that.
// `title` only when it differs from the heading of the guide.
const META = {
  'overview': { title: ['The format in brief', 'Le format en bref'],
    desc: ['What an OpenQuote Format price list holds: ranges, products, options, price grids, components, rules, and how the price is computed.', 'Ce que contient un tarif OpenQuote Format : gammes, produits, options, grilles de prix, composants, règles, et comment le prix se calcule.'] },
  'implementing-a-reader': { title: ['Writing a reader for JSON price lists', 'Écrire un lecteur de tarifs JSON'],
    desc: ['For software publishers: make a quoting tool, a configurator or a web shop read OpenQuote Format, step by step, with the test suite.', 'Pour les éditeurs : faire lire OpenQuote Format par un outil de devis, un configurateur ou un site marchand, étape par étape, avec la suite de tests.'] },
  'converting-existing-tariffs': {
    desc: ['Three ways to convert an existing price list to JSON: by hand, with an AI assistant or by program. And how to prove that the prices are the same.', 'Trois façons de convertir un tarif existant en JSON : à la main, avec un assistant IA ou par programme. Et comment prouver que les prix sont identiques.'] },
  'ai-assisted-authoring': { title: ['Paper price list to JSON with AI', 'Tarif papier en JSON avec un assistant IA'],
    desc: ['Have an AI assistant read a paper or computer price list, write an OpenQuote Format package from it, and check the prices before using it.', 'Faire lire un tarif papier ou informatique par un assistant IA, en tirer un paquet OpenQuote Format, et vérifier les prix avant de s’en servir.'] },
  'ai-brief': { title: ['OpenQuote Format in one read: the brief for an AI', 'OpenQuote Format en une lecture : résumé pour une IA'],
    desc: ['The summary of OpenQuote Format to give to an AI model so that it writes a correct price list: structure, expressions, rules, checked JSON examples.', 'Le résumé d’OpenQuote Format à donner à un modèle d’IA pour qu’il écrive un tarif juste : structure, expressions, règles, exemples JSON vérifiés.'] },
  'print-your-tariff': { title: ['Print a price list as PDF', 'Imprimer un tarif en PDF'],
    desc: ['Print a price list, a product sheet or a PDF catalogue from an OpenQuote Format price list, in several languages, with checked prices.', 'Imprimer une liste de prix, une fiche produit ou un catalogue PDF depuis un tarif OpenQuote Format, en plusieurs langues, avec des prix contrôlés.'] },
  'write-a-print-model': {
    desc: ['Build a price list or catalogue model for OpenQuote Format step by step, with the fictitious roller shutter example.', 'Construire pas à pas un modèle de liste de prix ou de catalogue pour OpenQuote Format, avec l’exemple fictif des volets roulants.'] },
  'implementing-a-print-renderer': {
    desc: ['For software publishers: print OpenQuote Format price lists from a quoting tool, a configurator or a web shop.', 'Pour les éditeurs : imprimer des tarifs OpenQuote Format depuis un outil de devis, un configurateur ou une boutique en ligne.'] },
  'make-your-own-documents': { title: ['Print a supplier price list as a dealer', 'Imprimer le tarif d’un fournisseur'],
    desc: ['For dealers: print the price list of a supplier with your favourites, your product names, your logo and your sale prices, from one settings file.', 'Pour les revendeurs : imprimer le tarif d’un fournisseur avec vos favoris, vos noms de produits, votre logo et vos prix de vente, depuis un seul fichier.'] },
  'order-forms': {
    desc: ['Fill the order forms of a workshop from an order: write the form, link the fields, check, produce the PDF.', 'Remplir automatiquement les bons de commande d’un atelier à partir d’une commande : écrire le bon, relier les champs, contrôler, produire le PDF.'] },
};

export function buildGuides() {
  const { ROOT, GH, LANGS } = ctx;
  const specRoot = join(ROOT, 'spec');
  const MarkdownIt = loadMarkdownIt(ROOT), route = makeRoute(specRoot);
  const problems = [], rendered = {};
  for (const L of Object.values(LANGS)) for (const g of GUIDES) {
    const file = join(specRoot, 'guides', `${g}${L.code === 'fr' ? '.fr' : ''}.md`);
    if (!existsSync(file)) { problems.push(`guide missing: ${file}`); continue; }
    const r = renderMarkdown(readFileSync(file, 'utf8'), { MarkdownIt, file, repoRoot: specRoot, route, ghBase: GH, tocLevels: [2, 3],
      // some guides point to the conversion kit, which lives in its own repository (agent-kit), not in spec
      fallback: (x) => { const m = /^(?:\.\.\/)+agent(?:-kit)?\/(.*)$/.exec(x); return m ? `https://github.com/openquoteformat/agent-kit${m[1] ? '/blob/main/' + m[1] : ''}` : null; } });
    for (const m of r.missing) problems.push(`${file}: link target not found: ${m}`);
    rendered[`${L.code}/${g}`] = { ...r, title: plain(/<h1[^>]*>(.*?)<\/h1>/s.exec(r.html)?.[1] ?? g) };
  }
  for (const L of Object.values(LANGS)) {
    const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
    for (const g of GUIDES) {
      const r = rendered[`${L.code}/${g}`], o = rendered[`${O.code}/${g}`];
      if (!r || !o) continue;
      const altMap = r.toc.length === o.toc.length ? Object.fromEntries(r.toc.map((h, n) => [h.id, o.toc[n].id])) : {};
      const toc = `<nav class="parts"><a href="${L.base}/guides/">${esc(t('all', L))}</a></nav><ul>${r.toc.filter((h) => h.level === 2).map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ul>`;
      const main = r.html.replace('</h1>', `</h1>\n<p class="meta-line"><a href="${GH}/blob/main/guides/${g}${L.code === 'fr' ? '.fr' : ''}.md">${esc(t('on_gh', L))}</a></p>`);
      emit(L, `/guides/${g}/`, page({ L, route: `/guides/${g}/`, nav: 'guides', title: META[g].title?.[L.i] ?? r.title, h1: r.title, desc: META[g].desc[L.i], toc, main, altMap, crumbs: [[t('h1', L), `${L.base}/guides/`]] }));
    }
    const sets = SETS.map(([k, list]) => `<h2>${esc(t(k, L))}</h2><ul class="cards2">${list.map((g) => { const r = rendered[`${L.code}/${g}`]; return r ? `<li><h3><a href="${L.base}/guides/${g}/">${esc(r.title)}</a></h3><p>${esc(META[g].desc[L.i])}</p></li>` : ''; }).join('')}${k === 'g_core' ? card(L, COMPARISON.route, COMPARISON.title[L.i], COMPARISON.desc[L.i]) + TARIFF_GUIDES.map((g) => card(L, g.route, g.h1[L.i], g.desc[L.i])).join('') : ''}</ul>`).join('');
    emit(L, '/guides/', page({ L, route: '/guides/', nav: 'guides', title: t('title', L), h1: t('h1', L), desc: t('desc', L), kind: 'website', main: `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>${sets}` }));
  }
  return { problems, guides: GUIDES.length };
}
