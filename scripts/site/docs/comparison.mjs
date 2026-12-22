// The comparison page: OpenQuote Format and the existing formats for products and prices, English and French.
// Every statement about another format was read in the document listed under that format on the date below; what was not found is
// written "not found", never "does not exist". Read the sources again and change CHECKED when a statement changes.
import { ctx, esc, page, emit, w } from './common.mjs';

const CHECKED = ['22 December 2026', '22 décembre 2026'];
const T = {
  title: ['OFML, BMEcat, ETIM, FAB-DIS compared', 'Comparatif FAB-DIS, OFML, ETIM, BMEcat'],
  h1: ['OpenQuote Format and the existing formats', 'OpenQuote Format face aux formats existants'],
  desc: ['Which format for a supplier price list? FAB-DIS, OFML/OCD, IDM, BMEcat, ETIM xChange and OpenQuote Format compared, with the sources.',
    'Quel format pour un tarif fournisseur ? FAB-DIS, OFML/OCD, IDM, BMEcat, ETIM xChange et OpenQuote Format comparés, sources à l’appui.'],
  lead: ['Several formats already exchange products and their prices. This page says what each one is for, what it can price, and when another format than OpenQuote Format will suit you better.',
    'Plusieurs formats échangent déjà des produits et leurs prix. Cette page dit à quoi sert chacun, ce qu’il sait chiffrer, et quand un autre format qu’OpenQuote Format vous conviendra mieux.'],
  checked: ['Facts checked on {d}, in the documents listed under each format.', 'Faits vérifiés le {d}, dans les documents cités sous chaque format.'],
  short_h: ['Which format for which need', 'Quel format pour quel besoin'],
  table_h: ['The formats side by side', 'Les formats côte à côte'],
  table_p: ['Four of these formats besides OpenQuote Format can price a configured product, each in its own way.', 'Quatre de ces formats, en plus d’OpenQuote Format, savent donner le prix d’un produit configuré, chacun à sa manière.'],
  plus_h: ['What OpenQuote Format brings', 'Ce qu’OpenQuote Format apporte'],
  minus_h: ['What it does not bring', 'Ce qu’il n’apporte pas'],
  both_h: ['Using them together', 'Les utiliser ensemble'],
  each_h: ['Format by format', 'Format par format'],
  how_h: ['How this page was made', 'Comment cette page a été faite'],
  source: ['Source', 'Source'], sources: ['Sources', 'Sources'],
  crumb: ['Guides', 'Guides'],
  back: ['All guides', 'Tous les guides'],
};
const HEAD = [['Format', 'Format'], ['Made for', 'Pensé pour'], ['Files', 'Fichiers'], ['Price of a configured product', 'Prix d’un produit configuré'], ['Terms of use', 'Conditions d’utilisation'], ['Version', 'Version']];

// need -> format, one line each
const NEEDS = [
  ['You sell fixed references to building trade distributors in France: <b>FAB-DIS</b>.', 'Vous vendez des articles à référence fixe aux distributeurs du bâtiment en France : <b>FAB-DIS</b>.'],
  ['You exchange technical and commercial product data, ETIM-classified in particular: <b>ETIM xChange</b>.', 'Vous échangez des données techniques et commerciales de produits, notamment classées ETIM : <b>ETIM xChange</b>.'],
  ['You feed purchasing software with XML catalogues: <b>BMEcat</b>.', 'Vous alimentez des logiciels d’achat avec des catalogues XML : <b>BMEcat</b>.'],
  ['You sell office furniture: <b>OFML</b>, with its commercial part, OCD.', 'Vous vendez du mobilier de bureau : <b>OFML</b>, avec sa partie commerciale, OCD.'],
  ['You sell kitchens, bathroom furniture or upholstery: <b>IDM</b>.', 'Vous vendez des cuisines, des meubles de salle de bain ou des meubles rembourrés : <b>IDM</b>.'],
  ['You make building modules off site: <b>Configurator File Type</b> (.cto), still a draft.', 'Vous fabriquez des modules de bâtiment hors site : <b>Configurator File Type</b> (.cto), encore à l’état de brouillon.'],
  ['You sell made-to-measure products (windows, shutters, awnings, pergolas, doors), their price depends on the size and the options, and several programs must find the same price: <b>OpenQuote Format</b>, also a draft.',
    'Vous vendez des produits sur mesure (fenêtres, volets, stores, pergolas, portes), leur prix dépend des dimensions et des options, et plusieurs logiciels doivent trouver le même prix : <b>OpenQuote Format</b>, lui aussi à l’état de brouillon.'],
];

// [name, made for, files, price of a configured product, terms, version]
const ROWS = [
  ['OpenQuote Format', ['Made-to-measure and configurable products', 'Produits sur mesure et configurables'], ['JSON', 'JSON'],
    ['Computed: price grids, prices per m² or per metre, options, rules, products inside products, eco-contribution kept out of the total. Test cases can travel with the price list.', 'Calculé : grilles de prix, prix au m² ou au mètre, options, règles, produits dans des produits, éco-contribution tenue hors du total. Des cas de test peuvent accompagner le tarif.'],
    ['Text CC BY 4.0; schemas and examples CC0', 'Texte CC BY 4.0 ; schémas et exemples CC0'], ['0.2, working draft, December 2026', '0.2, brouillon de travail, décembre 2026']],
  ['FAB-DIS', ['Building products, between manufacturers and distributors, France', 'Produits du bâtiment, entre fabricants et distributeurs, France'], ['Excel workbook; XLS or JSON download on its platform', 'Classeur Excel ; téléchargement XLS ou JSON sur sa plateforme'],
    ['One price per reference, eco-contribution kept apart, in the 2.3 manual. The full 3.0 manual is sold: not read.', 'Un tarif par référence, éco-contribution à part, dans la notice 2.3. La notice 3.0 complète est payante : non lue.'],
    ['Subscription; property of the FAB-DIS company', 'Abonnement ; propriété de la société FAB-DIS'], ['3.0, 2023', '3.0, 2023']],
  ['ETIM xChange', ['Product and trade item data, with or without ETIM classification', 'Données de produits et d’articles, avec ou sans classification ETIM'], ['JSON', 'JSON'],
    ['Prices per item. A flag marks a customisable product.', 'Prix par article. Un indicateur signale un produit personnalisable.'],
    ['Apache 2.0 licence', 'Licence Apache 2.0'], ['2.0, November 2025', '2.0, novembre 2025']],
  ['BMEcat', ['Electronic product catalogues for purchasing', 'Catalogues électroniques de produits pour les achats'], ['XML', 'XML'],
    ['Computed since the 2005 version: configuration steps, surcharges, price formulas, rules.', 'Calculé depuis la version 2005 : étapes de configuration, suppléments, formules de prix, règles.'],
    ['Free right of use granted by BME', 'Droit d’usage gratuit accordé par le BME'], ['2005.2, 2022', '2005.2, 2022']],
  ['OFML / OCD', ['Office furniture', 'Mobilier de bureau'], ['CSV tables for OCD', 'Tables CSV pour OCD'],
    ['Computed: base price, conditional surcharges, discounts, relations between properties.', 'Calculé : prix de base, suppléments sous condition, remises, relations entre caractéristiques.'],
    ['Free download; no open licence found', 'Téléchargement libre ; pas de licence ouverte trouvée'], ['OCD 4.3, June 2020', 'OCD 4.3, juin 2020']],
  ['IDM', ['Kitchens, bathrooms, living room furniture, upholstery', 'Cuisines, salles de bain, meubles de séjour, meubles rembourrés'], ['XML', 'XML'],
    ['Computed: price groups, surcharges as an amount or a percentage, prices that depend on dimensions, permitted or excluded combinations.', 'Calculé : groupes de prix, suppléments en montant ou en pourcentage, prix qui dépendent des dimensions, combinaisons permises ou exclues.'],
    ['Free download; licence not found', 'Téléchargement libre ; licence non trouvée'], ['Kitchen and bath 3.1.0, Living 4.1.1', 'Cuisine et bain 3.1.0, Living 4.1.1']],
  ['Configurator File Type (.cto)', ['Off-site building construction', 'Construction de bâtiments hors site'], ['JSON', 'JSON'],
    ['List price of the product, plus the price of the options. No price by dimension found.', 'Prix catalogue du produit, plus celui des options. Pas de prix selon les dimensions trouvé.'],
    ['Community Specification License 1.0', 'Community Specification License 1.0'], ['0.2.0, draft, April 2026', '0.2.0, brouillon, avril 2026']],
];

const PLUS = [
  [['The proof travels with the price', 'La preuve voyage avec le prix'], ['A package can hold test cases: a configuration and the price it must give. A program can replay them and check that it finds the right price for those configurations. We found no equivalent in the documents of the other formats that we read.', 'Un paquet peut contenir des cas de test : une configuration et le prix qu’elle doit donner. Un logiciel peut les rejouer et vérifier qu’il trouve le bon prix pour ces configurations. Nous n’avons pas trouvé d’équivalent dans les documents des autres formats que nous avons lus.']],
  [['Grids are part of the format', 'La grille fait partie du format'], ['A price grid has one to eight axes: width, height, but also a choice such as the operation. The width × height table of a paper price list is copied straight into it.', 'Une grille de prix a de un à huit axes : la largeur, la hauteur, mais aussi un choix comme la manœuvre. Le tableau largeur × hauteur d’un tarif papier s’y recopie directement.']],
  [['A computation spelled out', 'Un calcul écrit en détail'], ['Exact decimals, rounding line by line, order of evaluation: the text sets each step, so that two programs reach the same cent. OCD also sets an order and a rounding rule.', 'Décimaux exacts, arrondi ligne par ligne, ordre de calcul : le texte fixe chaque étape, pour que deux logiciels tombent sur le même centime. OCD fixe lui aussi un ordre et une règle d’arrondi.']],
];
const MINUS = [
  ['<b>Stability.</b> Version 0.2 is a working draft and can still change. The first versions of BMEcat (1999), IDM (2002) and FAB-DIS (2014) are much older.', '<b>La stabilité.</b> La version 0.2 est un brouillon de travail et peut encore changer. BMEcat (1999), IDM (2002) et FAB-DIS (2014) existent depuis bien plus longtemps.'],
  ['<b>An installed base.</b> The programs that read it today are those of the project.', '<b>Un parc de logiciels.</b> Les programmes qui le lisent aujourd’hui sont ceux du projet.'],
  ['<b>Catalogue data.</b> There is no field for a barcode (GTIN), an ETIM class or packaging.', '<b>Les données de catalogue.</b> Il n’a pas de champ pour un code-barres (GTIN), une classe ETIM ou le conditionnement.'],
  ['<b>Ready-made converters.</b> The project offers none from or to the formats of this page.', '<b>Des convertisseurs tout prêts.</b> Le projet n’en propose pas depuis ou vers les formats de cette page.'],
];

const S = { // sources: key -> [label en, label fr, url]
  fab_h: ['history of FAB-DIS', 'histoire de FAB-DIS', 'https://fabdis.fr/fr/lhistoire-de-fab-dis/'],
  fab_t: ['FAB-DIS offers', 'offres FAB-DIS', 'https://fabdis.fr/fr/nos-tarifs/'],
  fab_c: ['FAB-DIS terms, November 2026 (PDF)', 'conditions générales FAB-DIS, novembre 2026 (PDF)', 'https://fabdis.fr/wp-content/uploads/2026/11/FABDIS-CONNECT-CGF-CGU-novembre-2026.pdf'],
  xch: ['ETIM xChange 2.0 guideline (PDF)', 'guide ETIM xChange 2.0 (PDF)', 'https://etim.org.pl/wp-content/uploads/2026/05/ETIM-xChange_Guideline_V2.0-2025-11-27.pdf'],
  bme_d: ['BMEcat downloads', 'téléchargements BMEcat', 'https://www.bme.de/initiativen/bmecat/download/'],
  bme_c: ['BMEcat 2005, Product Configuration (PDF)', 'BMEcat 2005, Product Configuration (PDF)', 'https://a.storyblok.com/f/104752/x/b47ef07a8b/bmecat_2005_conf_en.pdf'],
  ofml: ['OFML specifications, IBA', 'spécifications OFML, IBA', 'https://iba.online/en/knowledge/space-planning/ofml/specifications/'],
  dcc: ['IDM downloads, DCC', 'téléchargements IDM, DCC', 'https://www.dcc-moebel.org/download.html'],
  dcc_u: ['about the DCC', 'présentation du DCC', 'https://www.dcc-moebel.org/ueber-uns.html'],
  cto: ['.cto specification on GitHub', 'spécification .cto sur GitHub', 'https://github.com/configurator-file-type/cto-specification'],
  lf: ['announcement of 19 November 2026', 'annonce du 19 novembre 2026', 'https://www.linuxfoundation.org/press/linux-foundation-launches-configurator-file-type-project-to-bring-interoperability-to-manufactured-construction'],
};
const EACH = [
  ['FAB-DIS', 'fab-dis', ['The French data model for exchanges between manufacturers and distributors of building products. It is driven by two federations, IGNES and COEDIS, and published by the FAB-DIS company. Version 1.0 dates from 2014, version 3.0 from 2023. In the 2.3 manual of 28 August 2018, the latest one we could read in full, each reference carries a public price excluding tax; we found no size grid, priced option or price formula in it. The full 3.0 manual is part of a paid kit and we did not read it: ask FAB-DIS if made-to-measure products matter to you.',
    'Le modèle de données français pour les échanges entre fabricants et distributeurs du bâtiment. Il est porté par deux fédérations, IGNES et COEDIS, et édité par la société FAB-DIS. La version 1.0 date de 2014, la 3.0 de 2023. Dans la notice 2.3 du 28 août 2018, la plus récente que nous ayons pu lire en entier, chaque référence porte un tarif public hors taxes ; nous n’y avons trouvé ni grille de dimensions, ni option chiffrée, ni formule de prix. La notice 3.0 complète fait partie d’un kit payant et nous ne l’avons pas lue : interrogez FAB-DIS si le sur-mesure compte pour vous.'], ['fab_h', 'fab_t', 'fab_c']],
  ['ETIM xChange', 'etim-xchange', ['The JSON format of ETIM International for product data; the ETIM classification is encouraged but optional in it. Version 2.0 dates from 27 November 2025. It carries prices per item: list price, net price, recommended retail price, discounts and surcharges. A flag marks a customisable product; the guideline adds that ordering one always requires an exchange with the supplier.',
    'Le format JSON d’ETIM International pour les données de produits ; la classification ETIM y est encouragée mais facultative. La version 2.0 date du 27 novembre 2025. Il porte des prix par article : prix catalogue, prix net, prix conseillé, remises et majorations. Un indicateur signale un produit personnalisable ; le guide précise que sa commande demande toujours un échange avec le fournisseur.'], ['xch']],
  ['BMEcat', 'bmecat', ['An XML standard for electronic catalogues, published by the German association BME since 1999. It is not limited to fixed prices: the 2005 version also describes configurable products: configuration steps, rules, and a price that comes from added surcharges, from a formula or from a predefined configuration. These elements are still in version 2005.2, of 2022. We did not measure how many programs use them: check with your partners.',
    'Un standard XML de catalogue électronique, publié par l’association allemande BME depuis 1999. Il ne se limite pas aux prix fixes : la version 2005 décrit aussi des produits configurables : étapes de configuration, règles, et un prix qui vient de suppléments additionnés, d’une formule ou d’une configuration prédéfinie. Ces éléments sont toujours dans la version 2005.2, de 2022. Nous n’avons pas mesuré combien de logiciels s’en servent : vérifiez auprès de vos partenaires.'], ['bme_c', 'bme_d']],
  ['OFML / OCD', 'ofml', ['The standard of the office furniture trade, published by the German association IBA. Its commercial part, OCD 4.3 (25 June 2020), is a set of CSV tables. A whole chapter describes the price of a configured article: base price, conditional surcharges, discounts. OFML also covers 2D and 3D geometry and the exchange of orders.',
    'Le standard du mobilier de bureau, publié par l’association allemande IBA. Sa partie commerciale, OCD 4.3 (25 juin 2020), est un ensemble de tables CSV. Un chapitre entier décrit le prix d’un article configuré : prix de base, suppléments sous condition, remises. OFML couvre aussi la géométrie 2D et 3D et l’échange de commandes.'], ['ofml']],
  ['IDM', 'idm', ['The data model of the German association DCC, started in 2002 for kitchens and bathrooms and extended since to living room furniture and upholstery. It is XML, with public schemas. A price can depend on a price group, on dimensions and on surcharges, as an amount or a percentage; restrictions say which combinations are permitted.',
    'Le modèle de données de l’association allemande DCC, lancé en 2002 pour les cuisines et les salles de bain, étendu depuis aux meubles de séjour et aux meubles rembourrés. C’est du XML, avec des schémas publics. Un prix peut dépendre d’un groupe de prix, des dimensions et de suppléments, en montant ou en pourcentage ; des restrictions disent quelles combinaisons sont permises.'], ['dcc', 'dcc_u']],
  ['Configurator File Type (.cto)', 'cto', ['A JSON format for buildings made off site, announced by the Linux Foundation on 19 November 2026. Its draft 0.2.0 gives every product a list price, to which the price of the options is added. It mainly describes how the elements of a building fit together, perform and are delivered.',
    'Un format JSON pour les bâtiments fabriqués hors site, annoncé par la Linux Foundation le 19 novembre 2026. Son brouillon 0.2.0 donne à chaque produit un prix catalogue, auquel s’ajoute celui des options. Il décrit surtout l’assemblage, les performances et la livraison des éléments d’un bâtiment.'], ['cto', 'lf']],
];
const BOTH = [
  ['Nothing forces you to pick one. A manufacturer can publish its standard items in FAB-DIS or ETIM xChange, and its made-to-measure products in OpenQuote Format.', 'Rien n’oblige à n’en choisir qu’un. Un fabricant peut diffuser ses articles standard en FAB-DIS ou en ETIM xChange, et ses produits sur mesure en OpenQuote Format.'],
  ['The two complement each other well for a customisable product: the catalogue says that it exists, the OpenQuote Format price list says what can be chosen and what it costs.', 'Les deux se complètent bien pour un produit personnalisable : le catalogue dit qu’il existe, le tarif OpenQuote Format dit ce qu’on peut choisir et combien cela coûte.'],
];
const HOW = [
  ['We read the documents linked under each format, some of them in part. “Not found” means that we did not see it, not that it does not exist. We found no official address for the FAB-DIS 2.3 manual, so it is not linked.', 'Nous avons lu les documents cités sous chaque format, certains en partie. « Non trouvé » veut dire que nous ne l’avons pas vu, pas que cela n’existe pas. Nous n’avons pas trouvé d’adresse officielle pour la notice FAB-DIS 2.3 : elle n’est donc pas liée.'],
  ['The names of the formats belong to their owners, who neither reviewed nor approved this page.', 'Les noms des formats appartiennent à leurs propriétaires, qui n’ont ni relu ni approuvé cette page.'],
  ['Something wrong or out of date? <a href="mailto:openquoteformat@gmail.com?subject=Comparison">Write to us</a>, we will correct it.', 'Une erreur, une information dépassée ? <a href="mailto:openquoteformat@gmail.com?subject=Comparatif">Écrivez-nous</a>, nous corrigerons.'],
];

export const COMPARISON = { route: '/guides/comparison/', title: T.h1, desc: T.desc };

export function buildComparison() {
  for (const L of Object.values(ctx.LANGS)) {
    const i = L.i, t = (k) => T[k][i];
    const own = (path) => `${L.base}${path}`;
    const row = ([name, ...cells]) => `<tr><th scope="row" style="white-space:normal">${esc(name)}</th>${cells.map((c) => `<td>${esc(c[i])}</td>`).join('')}</tr>`;
    const link = (k) => `<a href="${S[k][2]}">${esc(S[k][i])}</a>`;
    const main = `<p class="meta-line"><a href="${own('/guides/')}">← ${esc(t('back'))}</a></p><h1>${esc(t('h1'))}</h1><p class="lead2">${esc(t('lead'))}</p>
<p class="meta-line">${esc(t('checked').replace('{d}', CHECKED[i]))}</p>
<h2 id="which">${esc(t('short_h'))}</h2><ul>${NEEDS.map((n) => `<li>${n[i]}</li>`).join('\n')}</ul>
<h2 id="table">${esc(t('table_h'))}</h2><p>${esc(t('table_p'))}</p>
<div class="tbl" tabindex="0" role="region" aria-label="${esc(t('table_h'))}"><table><thead><tr>${HEAD.map((h) => `<th scope="col">${esc(h[i])}</th>`).join('')}</tr></thead><tbody>${ROWS.map(row).join('\n')}</tbody></table></div>
<h2 id="brings">${esc(t('plus_h'))}</h2><ul class="cards2">${PLUS.map(([h, p]) => `<li><h3>${esc(h[i])}</h3><p>${esc(p[i])}</p></li>`).join('')}</ul>
<h2 id="limits">${esc(t('minus_h'))}</h2><ul>${MINUS.map((n) => `<li>${n[i]}</li>`).join('\n')}</ul>
<h2 id="together">${esc(t('both_h'))}</h2>${BOTH.map((p) => `<p>${esc(p[i])}</p>`).join('\n')}
<p><a href="${own('/guides/converting-existing-tariffs/')}">${i ? 'Convertir un tarif existant' : 'Converting an existing price list'}</a> · <a href="${own('/guides/overview/')}">${i ? 'Le format en bref' : 'The format in brief'}</a> · <a href="${own('/specification/0.2/part-1/')}">${i ? 'Spécification, partie 1' : 'Specification, part 1'}</a></p>
<h2 id="formats">${esc(t('each_h'))}</h2>${EACH.map(([name, id, p, src]) => `<h3 id="${id}">${esc(name)}</h3><p>${esc(p[i])}</p><p class="meta-line">${esc(t(src.length > 1 ? 'sources' : 'source'))}${i ? '\u00a0' : ''}: ${src.map(link).join(', ')}.</p>`).join('\n')}
<h2 id="method">${esc(t('how_h'))}</h2><ul>${HOW.map((n) => `<li>${n[i]}</li>`).join('\n')}</ul>`;
    emit(L, COMPARISON.route, page({ L, route: COMPARISON.route, nav: 'guides', title: t('title'), h1: t('h1'), desc: t('desc'), main, crumbs: [[t('crumb'), own('/guides/')]] }));
  }
}
