// Builds the static pages from scripts/site/ (one template, the words in strings.mjs, excerpts in excerpts/):
//   node scripts/build-pages.mjs
// Writes index.html, 404.html (English) and fr/index.html, fr/404.html (French). The output is committed:
// the site stays plain static files. Run it again after editing anything in scripts/site/ or after make-gallery.mjs.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import S from './site/strings.mjs';

const SITE = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SRC = join(SITE, 'scripts', 'site');
const GH = 'https://github.com/openquoteformat/spec';
// Anonymous audience measurement (Cloudflare Web Analytics: no cookie, no cross-site tracking). Only on the hosted
// pages and the hosted viewer (viewer/index.html), never in the downloadable viewer (viewer/oqf-viewer.html).
const ANALYTICS = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "e2d030013ceb46c0819d800bfe6eec9f"}'></script><!-- End Cloudflare Web Analytics -->`;
const withAnalytics = html => html.includes('cloudflareinsights') ? html : html.replace('</head>', `${ANALYTICS}\n</head>`);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const LANGS = {
  en: { code: 'en', i: 0, base: '', og: 'en_US', ogAlt: 'fr_FR', ogSuffix: '', gs: '.md', shotSuffix: '', ex: 'showcase', vq: '' },
  fr: { code: 'fr', i: 1, base: '/fr', og: 'fr_FR', ogAlt: 'en_US', ogSuffix: '-fr', gs: '.md', shotSuffix: '-fr', ex: 'showcase', vq: '&amp;lang=fr' },
};
for (const l of Object.values(LANGS)) {
  l.switcher = l.code === 'en'
    ? '<span aria-current="true" lang="en">EN</span><a href="/fr/" hreflang="fr" lang="fr" data-lang="fr" title="Français">FR</a>'
    : '<a href="/" hreflang="en" lang="en" data-lang="en" title="English">EN</a><span aria-current="true" lang="fr">FR</span>';
}

const t = (key, L) => { const v = S[key]; if (!v) throw new Error(`missing string ${key}`); return v[L.i]; };
const excerpt = (name, L) => {
  for (const code of [L.code, 'en']) { const f = join(SRC, 'excerpts', `${name}.${code}.txt`); if (existsSync(f)) return esc(readFileSync(f, 'utf8').trimEnd()); }
  throw new Error(`missing excerpt ${name}`);
};

// ---------- data blocks ----------
// Live 3D carousel: slides from assets/carousel.json (scripts/make-carousel.mjs). The strip and the first slide are written
// in the page, so it works without JavaScript (links to the viewer); site.js loads the 3D plugin when the section shows.
const CAROUSEL = existsSync(join(SITE, 'assets/carousel.json')) ? JSON.parse(readFileSync(join(SITE, 'assets/carousel.json'), 'utf8')) : [];
// the viewer, opened on the configuration the slide shows
const slideHref = (s, L) => `/viewer/#example=${s.example}&amp;${(s.state ?? `product=${s.product}`).replace(/&/g, '&amp;')}${L.vq}`;
// the product page of a slide: /products/city-bike/, /fr/produits/velo-de-ville/
const PDIR = ['products', 'produits'];
const prodPath = (s, L) => `${L.base}/${PDIR[L.i]}/${s.slug[L.i]}/`;
const shareImg = (s, L) => `/assets/share/${s.slug[L.i]}-openquote-format.jpg`;
const money = (v, cur, L) => new Intl.NumberFormat(L.code === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: cur }).format(Number(v));
const kids = (s, L) => s.children.map(([n, lab]) => `${n}&nbsp;×&nbsp;${esc(lab[L.i])}`).join(', ');
const carousel = (L) => {
  if (!CAROUSEL.length) return '';
  const s0 = CAROUSEL[0];
  const strip = CAROUSEL.map((s, i) => `        <a class="cthumb" role="tab" href="${s.slug ? prodPath(s, L) : slideHref(s, L)}" title="${esc(s.name[L.i])}" data-i="${i}" aria-selected="${i ? 'false' : 'true'}">${s.image ? `<img src="${s.image}" width="160" height="120" loading="lazy" decoding="async" alt="${esc(t('prod_alt', L).replace('{name}', s.name[L.i]))}">` : ''}<span>${esc(s.name[L.i])}</span></a>`).join('\n');
  return `    <div class="carousel" id="carousel" data-i="${L.i}" data-vq="${L.vq}" data-contains="${esc(t('car_contains', L))}">
      <div class="cstage" id="cstage">
        <div class="c3d" id="c3d"></div>
        ${s0.image ? `<img class="cposter" id="cposter" src="${s0.image}" width="800" height="600" alt="" decoding="async">` : ''}
        <div class="ccap" id="ccap">
          <span class="ctrade" id="ctrade">${esc(s0.trade[L.i])}</span>
          <h3 id="cname">${esc(s0.name[L.i])}</h3>
          <p class="ckids" id="ckids">${s0.children.length ? `${esc(t('car_contains', L))} ${kids(s0, L)}` : ''}</p>
          <p class="cprice"><span id="cprice">${money(s0.total, s0.currency, L)}</span> <small>${esc(t('car_excl', L))}</small></p>
          <a class="btn btn-primary btn-sm" id="cgo" href="${slideHref(s0, L)}">${esc(t('car_go', L))} →</a>
        </div>
        <button type="button" class="cnav prev" id="cprev" aria-label="${esc(t('car_prev', L))}">‹</button>
        <button type="button" class="cnav next" id="cnext" aria-label="${esc(t('car_next', L))}">›</button>
        <div class="cbar"><i id="cbar"></i></div>
      </div>
      <div class="cstrip" role="tablist" aria-label="${esc(t('car_strip', L))}">
${strip}
      </div>
    </div>`;
};

const NEWS = [ // [icon, [title en, fr], [sub en, fr]]
  ['globe', ['Translations and country codes', 'Traductions et codes pays'], ['ISO language tags such as fr-BE, one catalogue per language', 'Étiquettes de langue ISO comme fr-BE, un catalogue par langue']],
  ['market', ['Markets: hide, block, warn', 'Marchés : masquer, bloquer, avertir'], ['A value or a product can depend on the country', 'Une valeur ou un produit peut dépendre du pays']],
  ['gauge', ['Performances and certifications', 'Performances et certifications'], ['Wind class, Uw, CE and other marks as structured data', 'Classe de vent, Uw, marquage CE et autres labels en données structurées']],
  ['leaf', ['Eco-contribution per scheme', 'Éco-contribution par éco-organisme'], ['Listed apart, outside the totals', 'Listée à part, hors des totaux']],
  ['tax', ['Prices always excl. tax', 'Prix toujours hors taxes'], ['Tax is left to the host software', 'La taxe est laissée au logiciel hôte']],
  ['scale', ['Measures', 'Mesures'], ['Weight in KGM, areas, counts, added up over components', 'Poids en KGM, surfaces, quantités, cumulés sur les composants']],
  ['text', ['Description variants', 'Variantes de description'], ['Simple, detailed, factory and supplier wordings', 'Textes simple, détaillé, atelier et fournisseur']],
  ['cube', ['3D visual descriptor and live 3D preview', 'Descripteur visuel 3D et aperçu 3D en direct'], ['A renderer draws the product as options change', 'Un moteur dessine le produit à chaque changement d’option']],
  ['bolt', ['Compiled fast reader', 'Lecteur compilé rapide'], ['Open once, evaluate in milliseconds', 'On ouvre une fois, on évalue en quelques millisecondes']],
  ['folder', ['Live-folder dev mode', 'Mode dossier en direct'], ['Edit files, the viewer re-reads and re-checks', 'On modifie les fichiers, le visualiseur relit et revérifie']],
  ['alert', ['Problems panel', 'Panneau des problèmes'], ['Every error and warning, with where it is', 'Chaque erreur et avertissement, avec son emplacement']],
  ['flask', ['Test-case runner', 'Exécuteur de cas de test'], ['Replay the package’s cases in the browser', 'Rejouer les cas du paquet dans le navigateur']],
  ['react', ['Embeddable React component', 'Composant React intégrable'], ['The viewer as a component for your own app', 'Le visualiseur comme composant pour votre application']],
  ['check', ['Conformance suite', 'Suite de conformité'], ['93 showcase cases, to the cent', '93 cas de démonstration, au centime']],
  ['doc', ['Orders checked against the tariff', 'Commandes vérifiées par rapport au tarif'], ['Items keep their input and the computed result', 'Chaque ligne garde sa saisie et le résultat calculé']],
  ['hash', ['Versioned and hashed packages', 'Paquets versionnés, avec empreintes'], ['SHA-256 of every file; a published version never changes', 'SHA-256 de chaque fichier\u00a0; une version publiée ne change jamais']],
];
const news = (L) => NEWS.map(([i, a, b]) => `      <li><svg class="ico" aria-hidden="true"><use href="#i-${i}"/></svg><div><b>${a[L.i]}</b><span>${b[L.i]}</span></div></li>`).join('\n');

const FEATURES = [ // [icon, ref, [title], [text]]
  ['grid', '§7, §9', ['Price grids and formulas', 'Grilles de prix et formules'], ['Dimensions, per m², percentages, minimums, rounding, on request, net lines.', 'Dimensions, prix au m², pourcentages, minimums, arrondis, sur demande, lignes nettes.']],
  ['opt', '§5, §10', ['Options and rules', 'Options et règles'], ['Incompatibilities, visibility, allowed values, messages that forbid, warn or inform.', 'Incompatibilités, visibilité, valeurs permises, messages qui interdisent, avertissent ou informent.']],
  ['nest', '§6', ['Products inside products', 'Produits dans des produits'], ['A screen on the left of a pergola, with its own options and prices.', 'Un store à gauche d’une pergola, avec ses propres options et prix.']],
  ['globe', '§2.7, §3.1', ['Translations and country codes', 'Traductions et codes pays'], ['ISO tags such as fr-BE, one catalogue per language, plural-aware messages.', 'Étiquettes ISO comme fr-BE, un catalogue par langue, messages avec accord du pluriel.']],
  ['market', '§3.1', ['Markets: hide, block, warn', 'Marchés : masquer, bloquer, avertir'], ['A choice, a product or an eco-contribution that applies to some countries only.', 'Un choix, un produit ou une éco-contribution propre à certains pays.']],
  ['gauge', '§4.5, §4.6', ['Performances and certifications', 'Performances et certifications'], ['Uw, acoustic insulation, wind class, CE and other marks, some depending on the size.', 'Uw, affaiblissement acoustique, classe de vent, CE et autres labels, certains selon la taille.']],
  ['leaf', '§9.7', ['Eco-contribution per scheme', 'Éco-contribution par éco-organisme'], ['Priced per kilogram or per piece, listed apart from the totals, passed on without discount.', 'Au kilo ou à la pièce, listée à part des totaux, répercutée sans remise.']],
  ['scale', '§4.4', ['Measures', 'Mesures'], ['Weight in KGM, areas and counts, added up over the components.', 'Poids en KGM, surfaces et quantités, cumulés sur les composants.']],
  ['cube', '§12.1', ['3D visual descriptor', 'Descripteur visuel 3D'], ['Typed members from product profiles, so a renderer can draw 2D and 3D previews.', 'Des membres typés issus des profils de produit, pour que le moteur dessine les aperçus 2D et 3D.']],
];
const features = (L) => FEATURES.map(([i, r, a, b]) => `      <div class="feat"><svg class="ico" aria-hidden="true"><use href="#i-${i}"/></svg><span class="ref">${r}</span><h3>${a[L.i]}</h3><p>${b[L.i]}</p></div>`).join('\n');

const EXAMPLES = [ // id in the viewer, folder on GitHub, tab label, title, bullets, numbers, excerpt
  { id: () => 'showcase', dir: 'showcase', tab: ['Showcase', 'Vitrine'], ex: 'ex-showcase', n: [24, 175, 93],
    h: ['The whole format on every product family', 'Tout le format, sur chaque famille de produits'],
    b: [['24 products: a simple and a complete one for each of the eleven families', 'quote'], ['Ranges two levels deep, shared blocks, RAL and fabric tables, grids with text axes and empty cells', ''], ['Every rule effect and combination, plural-aware messages, order stage, dealer and net lines', ''], ['Components, measures, eco lines per scheme and market, performances, certifications, visuals', ''], ['Three markets, texts inline in English and French (the viewer picks the language from the browser), catalogues for German and Belgian French', '']].map((x) => x[0]),
    fb: ['24 produits : un simple et un complet pour chacune des onze familles', 'Gammes sur deux niveaux, blocs partagés, tables RAL et toiles, grilles à axes textuels et cases vides', 'Tous les effets de règles et leurs combinaisons, messages avec pluriel, stade commande, lignes revendeur et nettes', 'Composants, mesures, éco-contribution par éco-organisme et par marché, performances, certifications, visuels', 'Trois marchés, textes en ligne en anglais et en français (le visualiseur choisit la langue d’après le navigateur), catalogues allemand et français de Belgique'] },
  { id: () => 'window', dir: 'window', tab: ['Window', 'Fenêtre'], ex: 'ex-window', n: [3, 14, 10],
    h: ['A window in three languages and two countries', 'Une fenêtre en trois langues et deux pays'],
    b: ['One or two sashes sharing one block; a roller shutter as a component of the window', 'Markets FR and BE: a French eco-contribution only in France, a Belgian one in Belgium', 'A value hidden in Belgium, another sold there with a warning', 'Catalogues fr-BE and nl-BE (“châssis” where French says “fenêtre”), a message with a plural', 'A visual aligned with the window profile; weight with the shutter added up'],
    fb: ['Une ou deux ouvrants partageant un bloc ; un volet roulant comme composant de la fenêtre', 'Marchés FR et BE : une éco-contribution française seulement en France, une belge en Belgique', 'Une valeur masquée en Belgique, une autre vendue avec un avertissement', 'Catalogues fr-BE et nl-BE (« châssis » là où le français dit « fenêtre »), un message avec pluriel', 'Un visuel aligné sur le profil de fenêtre ; le poids cumulé avec le volet'], vqFr: '&amp;lang=fr-BE&amp;market=BE' },
  { id: () => 'entrance-door', dir: 'entrance-door', tab: ['Entrance door', 'Porte d’entrée'], ex: 'ex-door', n: [1, 9, 4],
    h: ['An entrance door with a drawing the renderer understands', 'Une porte d’entrée avec un dessin que le moteur comprend'],
    b: ['A panel model (a style keyword read by renderers), hinge side and swing direction', 'Bi-colour finish; glazing shown only for glazed models', 'A motorised lock with its own eco scheme', 'A visual aligned with the entrance-door profile; CE marking with its standard'],
    fb: ['Un modèle de panneau (un mot-clé de style lu par les moteurs), sens de charnière et d’ouverture', 'Finition bicolore ; vitrage affiché seulement pour les modèles vitrés', 'Une serrure motorisée avec son propre éco-organisme', 'Un visuel aligné sur le profil de porte d’entrée ; marquage CE avec sa norme'] },
  { id: () => 'pergola', dir: 'pergola', tab: ['Pergola with screens', 'Pergola avec stores'], ex: 'ex-pergola', n: [2, 13, 9],
    h: ['Products inside a product, then an order', 'Des produits dans un produit, puis une commande'],
    b: ['Side screens placed by the user, a front screen brought by an option, size and colour passed down', 'The screen is also sold alone; a rule of the screen reads the pergola', 'Measures: the weight of the pergola and of the screens, added up', 'An eco-contribution per scheme, priced per kilogram, outside the totals', 'An order file (order.json) that keeps each item’s input and result'],
    fb: ['Stores latéraux placés par l’utilisateur, store frontal apporté par une option, taille et couleur transmises', 'Le store est aussi vendu seul ; une règle du store lit la pergola', 'Mesures : le poids de la pergola et des stores, cumulés', 'Une éco-contribution par éco-organisme, au kilo, hors des totaux', 'Un fichier de commande (order.json) qui garde la saisie et le résultat de chaque ligne'] },
  { id: () => 'roller-shutter', dir: 'roller-shutter', tab: ['Roller shutter', 'Volet roulant'], ex: 'ex-shutter', n: [2, 8, 10],
    h: ['A made-to-measure shutter, with its performances', 'Un volet sur mesure, avec ses performances'],
    b: ['One block shared by two products; priced options and conditional defaults', 'A colour list driven by a table; a price per square metre and a percentage', 'Options that exclude each other; an option needed only at order stage; a dealer charge', 'Performances: a wind class that depends on the width, a thermal resistance', 'Certifications: CE, and a coating label that applies only to some colours'],
    fb: ['Un bloc partagé par deux produits ; options chiffrées et défauts conditionnels', 'Une liste de couleurs pilotée par une table ; un prix au mètre carré et un pourcentage', 'Des options qui s’excluent ; une option demandée seulement à la commande ; un frais revendeur', 'Performances : une classe de vent qui dépend de la largeur, une résistance thermique', 'Certifications : CE, et un label de laquage qui ne vaut que pour certaines couleurs'] },
  { id: () => 'kitchen-cabinet', dir: 'kitchen-cabinet', tab: ['Furniture', 'Mobilier'], ex: 'ex-furniture', n: [6, 23, 5],
    h: ['Furniture made of products', 'Des meubles faits de produits'],
    b: ['A kitchen cabinet whose fronts, worktop and inserts are products of their own, sized by the cabinet', 'One component accepts three front products; the worktop is priced per metre, its sink cut-out set by the cabinet', 'A bathroom vanity with basin top, mirror cabinet and taps; its rules read the children', 'An office bench with one desktop per seat, screens and pedestals', 'A fitted wardrobe split into bays, each a product, behind sliding or hinged doors; all four drawn in 3D'],
    fb: ['Un meuble de cuisine dont façades, plan de travail et range-couverts sont des produits, dimensionnés par le meuble', 'Un composant accepte trois produits de façade ; le plan est au mètre, sa découpe d’évier fixée par le meuble', 'Un meuble de salle de bain avec plan vasque, armoire de toilette et mitigeurs ; ses règles lisent les enfants', 'Un bench de bureau avec un plateau par poste, écrans et caissons', 'Un dressing sur mesure partagé en travées, chacune un produit, derrière des portes coulissantes ou battantes ; les quatre dessinés en 3D'] },
  { id: () => 'bicycle', dir: 'bicycle', tab: ['Bicycle', 'Vélo'], ex: 'ex-bicycle', n: [4, 12, 5],
    h: ['Another trade: no width, no height', 'Un autre métier : ni largeur ni hauteur'],
    b: ['Three levels: bike, then wheel, then tyre', 'Several panniers in one component', 'A rule that reads two levels up', 'A component hidden by an option', 'Drawn in 3D: shows that nothing in the format is specific to joinery'],
    fb: ['Trois niveaux : vélo, roue, pneu', 'Plusieurs sacoches dans un même composant', 'Une règle qui lit deux niveaux au-dessus', 'Un composant masqué par une option', 'Dessiné en 3D : montre que rien dans le format n’est propre à la menuiserie'] },
];
const examples = (L) => EXAMPLES.map((e) => {
  let href;
  if (e.url) href = `/viewer/?url=${e.url}`;
  else { const id = e.id(L); href = `/viewer/#example=${id}${id.startsWith('showcase') ? L.vq : (L.code === 'fr' && e.vqFr ? e.vqFr : '')}`; }
  const items = (L.code === 'fr' ? e.fb : e.b);
  return `      <section class="tabpanel" data-tab="${e.tab[L.i]}" id="ex-${e.dir}">
        <div class="panelgrid">
          <div>
            <h3>${e.h[L.i]}</h3>
            <p class="cap" style="margin-top:14px">${t('ex_demonstrates', L)}</p>
            <ul class="f">${items.map((x) => `<li>${x}</li>`).join('')}</ul>
            <div class="nums"><div><b>${e.n[0]}</b><span>${t('ex_products', L)}</span></div><div><b>${e.n[1]}</b><span>${t('ex_props', L)}</span></div><div class="pass"><b>${e.n[2]}</b><span>${t('ex_cases', L)}</span></div></div>
            <div class="btns" style="margin-top:20px"><a class="btn btn-primary btn-sm" href="${href}">${t('ex_open', L)}</a><a class="btn btn-sm" href="${GH}/tree/main/examples/${e.dir}">${t('ex_files', L)}</a></div>
          </div>
          <div><p class="cap">${t('ex_excerpt', L)}</p><pre data-json class="tall">${excerpt(e.ex, L)}</pre></div>
        </div>
      </section>`;
}).join('\n');

// icons and app manifest, shared by every page
const HEAD_ICONS = `<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#0c1a33">`;

// ---------- structured data (schema.org, JSON-LD) ----------
// Facts only: no rating, no price for sale, no person. The organisation is the project itself.
const ORIGIN = 'https://openquoteformat.org';
function jsonld(L) {
  const page = `${ORIGIN}${L.base}/`, lang = L.code;
  const org = { '@type': 'Organization', '@id': `${ORIGIN}/#org`, name: 'OpenQuote Format', url: `${ORIGIN}/`, logo: `${ORIGIN}/favicon.svg`, sameAs: ['https://github.com/openquoteformat', 'https://mastodon.social/@openquoteformat', 'https://bsky.app/profile/openquoteformat.org'] };
  const graph = [
    org,
    { '@type': 'WebSite', '@id': `${ORIGIN}/#site`, name: 'OpenQuote Format', alternateName: 'OQF', url: `${ORIGIN}/`, description: t('ld_site', L), inLanguage: ['en', 'fr'], publisher: { '@id': org['@id'] } },
    { '@type': 'WebPage', '@id': page, url: page, name: t('meta_title', L), description: t('meta_desc', L), inLanguage: lang, isPartOf: { '@id': `${ORIGIN}/#site` },
      primaryImageOfPage: `${ORIGIN}/og${L.ogSuffix}.png`, about: { '@id': `${ORIGIN}/#spec` } },
    { '@type': 'SoftwareApplication', '@id': `${ORIGIN}/#viewer`, name: 'OpenQuote Format viewer', url: `${ORIGIN}/viewer/`, description: t('ld_viewer', L),
      applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@id': org['@id'] } },
    { '@type': 'TechArticle', '@id': `${ORIGIN}/#spec`, headline: t('ld_spec', L), name: t('ld_spec', L), description: t('ld_spec_desc', L), version: '0.1',
      url: `${GH}/blob/main/spec/0.1/en/oqf-0.1.md`, inLanguage: 'en', license: 'https://creativecommons.org/licenses/by/4.0/', author: { '@id': org['@id'] }, publisher: { '@id': org['@id'] } },
    { '@type': 'Dataset', '@id': `${ORIGIN}/#examples`, name: t('ld_data', L), description: t('ld_data_desc', L), url: `${GH}/tree/main/examples`,
      license: 'https://creativecommons.org/licenses/by/4.0/', isAccessibleForFree: true, creator: { '@id': org['@id'] }, inLanguage: ['en', 'fr', 'de'],
      keywords: ['price list', 'configurable products', 'CPQ', 'JSON', 'tarif', 'menuiserie'],
      distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${GH}/tree/main/examples` }] },
  ];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

// ---------- render ----------
const template = readFileSync(join(SRC, 'page.html'), 'utf8');
function render(L) {
  const blocks = { HEAD_ICONS, JSONLD: jsonld(L), CAROUSEL: carousel(L), NEWS: news(L), FEATURES: features(L), EXAMPLES: examples(L) };
  return template
    .replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => blocks[k] ?? (() => { throw new Error(`block ${k}`); })())
    .replace(/\{\{@([\w-]+)\}\}/g, (_, n) => excerpt(n, L))
    .replace(/\{\{L\.(\w+)\}\}/g, (_, k) => { if (!(k in L)) throw new Error(`L.${k}`); return L[k]; })
    .replace(/\{\{(\w+)\}\}/g, (_, k) => t(k, L));
}
function notFound(L) {
  return `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t('nf_title', L)}</title><meta name="robots" content="noindex">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head>
<body><main class="nf"><p class="eyebrow">404</p><h1>${t('nf_h1', L)}</h1>
<p>${t('nf_p', L)}</p>
<p><a class="btn btn-primary" href="${L.base}/">${t('nf_btn', L)}</a></p></main></body></html>
`;
}
// ---------- product pages (one per slide and language): share picture, breadcrumb, link to the configured product ----------
function productPage(s, L) {
  const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
  const url = `${ORIGIN}${prodPath(s, L)}`, name = s.name[L.i], price = money(s.total, s.currency, L);
  const k = s.children.length ? `${t('car_contains', L)} ${s.children.map(([n, lab]) => `${n} × ${lab[L.i]}`).join(', ')}.` : '';
  const title = `${name} · ${t('prod_title', L)} · OpenQuote Format`;
  const desc = `${t('prod_desc', L).replace('{name}', name).replace('{trade}', s.trade[L.i].toLowerCase())} ${k} ${price} ${t('car_excl', L)}.`.replace(/\s+/g, ' ').trim();
  const img = `${ORIGIN}${shareImg(s, L)}`, alt = t('prod_alt', L).replace('{name}', name);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: title, description: desc, inLanguage: L.code, isPartOf: { '@id': `${ORIGIN}/#site` }, about: { '@id': `${ORIGIN}/#examples` },
      primaryImageOfPage: { '@type': 'ImageObject', contentUrl: img, width: 1200, height: 630, caption: alt } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'OpenQuote Format', item: `${ORIGIN}${L.base}/` },
      { '@type': 'ListItem', position: 2, name: t('gal_eyebrow', L), item: `${ORIGIN}${L.base}/#gallery` },
      { '@type': 'ListItem', position: 3, name, item: url }] }] };
  const kidsList = s.children.length ? `<h2>${esc(t('prod_kids', L))}</h2><ul class="pkids">${s.children.map(([n, lab]) => `<li><b>${n}&nbsp;×</b> ${esc(lab[L.i])}</li>`).join('')}</ul>` : '';
  return `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${L.code}" href="${url}"><link rel="alternate" hreflang="${O.code}" href="${ORIGIN}${prodPath(s, O)}"><link rel="alternate" hreflang="x-default" href="${ORIGIN}${prodPath(s, LANGS.en)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="OpenQuote Format"><meta property="og:locale" content="${L.og}">
<meta property="og:title" content="${esc(name)} · OpenQuote Format"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${img}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(name)} · OpenQuote Format"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}"><meta name="twitter:image:alt" content="${esc(alt)}">
${HEAD_ICONS}
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="${L.base}/"><img src="/favicon.svg" alt="OpenQuote Format" width="28" height="28">OpenQuote Format</a><nav class="lang" aria-label="Language"><a href="${prodPath(s, LANGS.en)}"${L.code === 'en' ? ' aria-current="page"' : ''} lang="en" data-lang="en">EN</a><a href="${prodPath(s, LANGS.fr)}"${L.code === 'fr' ? ' aria-current="page"' : ''} lang="fr" data-lang="fr">FR</a></nav></div></header>
<main class="wrap prod" id="main">
  <nav class="crumbs" aria-label="${esc(t('prod_crumbs', L))}"><a href="${L.base}/">OpenQuote Format</a> › <a href="${L.base}/#gallery">${esc(t('gal_eyebrow', L))}</a> › <span>${esc(name)}</span></nav>
  <div class="pgrid">
    <figure><img src="${s.image ?? shareImg(s, L)}" width="800" height="600" alt="${esc(alt)}" title="${esc(alt)}" decoding="async"><figcaption>${esc(t('prod_fig', L))}</figcaption></figure>
    <div>
      <p class="eyebrow">${esc(s.trade[L.i])}</p>
      <h1>${esc(name)}</h1>
      <p class="plead">${esc(t('prod_lead', L))}</p>
      ${kidsList}
      <p class="cprice">${price} <small>${esc(t('car_excl', L))} · ${esc(t('prod_fict', L))}</small></p>
      <p class="btns"><a class="btn btn-primary" href="${slideHref(s, L)}">${esc(t('car_go', L))} →</a> <a class="btn" href="https://github.com/openquoteformat/spec/tree/main/examples/${s.example}">${esc(t('ex_files', L))}</a></p>
    </div>
  </div>
  <p class="pmore"><a href="${L.base}/#gallery">← ${esc(t('prod_back', L))}</a></p>
</main>
</body></html>
`;
}

mkdirSync(join(SITE, 'fr'), { recursive: true });
for (const L of [LANGS.en, LANGS.fr]) {
  rmSync(join(SITE, L.base.slice(1), PDIR[L.i]), { recursive: true, force: true }); // pages of removed products go away
  for (const s of CAROUSEL) {
    if (!s.slug) continue;
    const dir = join(SITE, prodPath(s, L));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), withAnalytics(productPage(s, L)));
  }
}
writeFileSync(join(SITE, 'index.html'), withAnalytics(render(LANGS.en)));
writeFileSync(join(SITE, 'fr', 'index.html'), withAnalytics(render(LANGS.fr)));
writeFileSync(join(SITE, '404.html'), withAnalytics(notFound(LANGS.en)));
writeFileSync(join(SITE, 'fr', '404.html'), withAnalytics(notFound(LANGS.fr)));
// the hosted viewer is a copy of tools/viewer-html/dist/oqf-viewer-3d.html: add the measurement again after each copy
const hosted = join(SITE, 'viewer', 'index.html');
// one address for the viewer in search results: both copies point to /viewer/
const canon = (h) => h.replace(/<link rel="canonical"[^>]*>\n?/, '').replace('</title>', `</title>\n<link rel="canonical" href="${ORIGIN}/viewer/">`);
if (existsSync(hosted)) writeFileSync(hosted, withAnalytics(canon(readFileSync(hosted, 'utf8'))));
const copy = join(SITE, 'viewer', 'oqf-viewer.html');
if (existsSync(copy)) writeFileSync(copy, canon(readFileSync(copy, 'utf8')));
// web app manifest (name and icons when the site is added to a home screen)
writeFileSync(join(SITE, 'site.webmanifest'), JSON.stringify({ name: 'OpenQuote Format', short_name: 'OQF', description: S.meta_desc[0], start_url: '/', scope: '/', display: 'browser',
  background_color: '#0c1a33', theme_color: '#0c1a33', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 2) + '\n');
// security.txt (RFC 9116): where to report a security problem; valid one year from the build
mkdirSync(join(SITE, '.well-known'), { recursive: true });
const expires = new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d+Z$/, 'Z');
writeFileSync(join(SITE, '.well-known', 'security.txt'), `Contact: https://github.com/openquoteformat/spec/security/advisories/new\nExpires: ${expires}\nPreferred-Languages: en, fr\nCanonical: ${ORIGIN}/.well-known/security.txt\n`);
// robots.txt and sitemap.xml (with the language versions of each page)
// AI assistants and their search crawlers are welcome: the format is meant to be read and reused. /llms.txt is their summary.
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'Applebot', 'Bingbot', 'DuckAssistBot', 'MistralAI-User', 'CCBot', 'meta-externalagent'];
writeFileSync(join(SITE, 'robots.txt'), `User-agent: *\nAllow: /\n\n${AI_BOTS.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\n\n# Summary for AI assistants: ${ORIGIN}/llms.txt\nSitemap: ${ORIGIN}/sitemap.xml\n`);
const day = new Date().toISOString().slice(0, 10);
const alt = `<xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/"/><xhtml:link rel="alternate" hreflang="fr" href="${ORIGIN}/fr/"/><xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/"/>`;
writeFileSync(join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${ORIGIN}/</loc><lastmod>${day}</lastmod>${alt}</url>
  <url><loc>${ORIGIN}/fr/</loc><lastmod>${day}</lastmod>${alt}</url>
  <url><loc>${ORIGIN}/viewer/</loc><lastmod>${day}</lastmod></url>
  <url><loc>${ORIGIN}/llms.txt</loc><lastmod>${day}</lastmod></url>
${CAROUSEL.filter((s) => s.slug).flatMap((s) => [LANGS.en, LANGS.fr].map((L) => {
  const a = [LANGS.en, LANGS.fr].map((M) => `<xhtml:link rel="alternate" hreflang="${M.code}" href="${ORIGIN}${prodPath(s, M)}"/>`).join('');
  return `  <url><loc>${ORIGIN}${prodPath(s, L)}</loc><lastmod>${day}</lastmod>${a}<image:image><image:loc>${ORIGIN}${shareImg(s, L)}</image:loc></image:image></url>`;
})).join('\n')}
</urlset>
`);
console.log('pages built: index.html, fr/index.html, 404.html, fr/404.html, robots.txt, sitemap.xml');
