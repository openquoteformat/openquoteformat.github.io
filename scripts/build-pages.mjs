// Builds the static pages from scripts/site/ (one template, the words in strings.mjs, excerpts in excerpts/):
//   node scripts/build-pages.mjs
// Writes index.html, 404.html (English) and fr/index.html, fr/404.html (French), the product, agreement and dealer-condition pages, and the
// documentation pages (scripts/site/docs/: specification 0.2, print, function reference, guides). The output is committed:
// the site stays plain static files. Run it again after editing anything in scripts/site/ or after make-gallery.mjs.
import { DC_CASES, DC_EXAMPLE } from './condition-cases.mjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import S from './site/strings.mjs';
import { productFacts } from './site/product-facts.mjs';
import { buildDocs } from './site/docs/index.mjs';
import { latestNews } from './site/docs/news.mjs';
import { frenchTypography } from './site/docs/typo.mjs';
import { readdirSync, statSync } from 'node:fs';
import { stripHtml, HOME_PICKS } from './site/docs/print.mjs';
import { navLinks, w, withSizes } from './site/docs/common.mjs';

const SITE = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SRC = join(SITE, 'scripts', 'site');
const GH = 'https://github.com/openquoteformat/spec';
// Anonymous audience measurement (Cloudflare Web Analytics: no cookie, no cross-site tracking). Only on the hosted
// pages and the hosted viewer (viewer/index.html), never in the downloadable viewer (viewer/oqf-viewer.html).
const ANALYTICS = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "e2d030013ceb46c0819d800bfe6eec9f"}'></script><!-- End Cloudflare Web Analytics -->`;
// the information icon of the notices on the agreements and dealer-conditions pages (these pages have no icon sprite: the shape is drawn in place)
const INFO_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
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
  ['doc', ['Documents of a dealer (draft 0.4)', 'Documents du revendeur (brouillon 0.4)'], ['Favourites, names, logo and sale prices, from one tariff', 'Favoris, noms, logo et prix de vente, depuis un seul tarif']],
  ['doc', ['Workshop order forms (draft 0.3)', 'Bons de commande d’atelier (brouillon 0.3)'], ['Filled from the order, as PDF forms', 'Remplis depuis la commande, en PDF à vrais champs']],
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
    fb: ['Un ou deux ouvrants partageant un bloc ; un volet roulant comme composant de la fenêtre', 'Marchés FR et BE : une éco-contribution française seulement en France, une belge en Belgique', 'Une valeur masquée en Belgique, une autre vendue avec un avertissement', 'Catalogues fr-BE et nl-BE (« châssis » là où le français dit « fenêtre »), un message avec pluriel', 'Un visuel aligné sur le profil de fenêtre ; le poids cumulé avec le volet'], vqFr: '&amp;lang=fr-BE&amp;market=BE' },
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
            <div class="nums"><div><b>${e.n[0]}</b><span>${e.n[0] === 1 ? t('ex_products', L).slice(0, -1) : t('ex_products', L)}</span></div><div><b>${e.n[1]}</b><span>${t('ex_props', L)}</span></div><div class="pass"><b>${e.n[2]}</b><span>${t('ex_cases', L)}</span></div></div>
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
  const org = { '@type': 'Organization', '@id': `${ORIGIN}/#org`, name: 'OpenQuote Format', url: `${ORIGIN}/`, logo: { '@type': 'ImageObject', url: `${ORIGIN}/icon-512.png`, width: 512, height: 512 }, sameAs: ['https://github.com/openquoteformat', 'https://mastodon.social/@openquoteformat', 'https://bsky.app/profile/openquoteformat.org', 'https://x.com/openquoteformat'] };
  const graph = [
    org,
    { '@type': 'WebSite', '@id': `${ORIGIN}/#site`, name: 'OpenQuote Format', alternateName: 'OQF', url: `${ORIGIN}/`, description: t('ld_site', L), inLanguage: ['en', 'fr'], publisher: { '@id': org['@id'] } },
    { '@type': 'WebPage', '@id': page, url: page, name: t('meta_title', L), description: t('meta_desc', L), inLanguage: lang, isPartOf: { '@id': `${ORIGIN}/#site` },
      primaryImageOfPage: { '@type': 'ImageObject', contentUrl: `${ORIGIN}/og${L.ogSuffix}.png`, width: 1200, height: 630 }, about: { '@id': `${ORIGIN}/#spec` } },
    { '@type': 'SoftwareApplication', '@id': `${ORIGIN}/#viewer`, name: 'OpenQuote Format viewer', url: `${ORIGIN}/viewer/`, description: t('ld_viewer', L),
      applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@id': org['@id'] } },
    { '@type': 'TechArticle', '@id': `${ORIGIN}/#spec`, headline: t('ld_spec', L), name: t('ld_spec', L), description: t('ld_spec_desc', L), version: '0.2',
      url: `${ORIGIN}/specification/0.2/`, inLanguage: ['en', 'fr'], datePublished: '2026-12-18', license: 'https://creativecommons.org/licenses/by/4.0/', author: { '@id': org['@id'] }, publisher: { '@id': org['@id'] } },
    { '@type': 'Dataset', '@id': `${ORIGIN}/#examples`, name: t('ld_data', L), description: t('ld_data_desc', L), url: `${GH}/tree/main/examples`,
      license: 'https://creativecommons.org/publicdomain/zero/1.0/', isAccessibleForFree: true, creator: { '@id': org['@id'] }, inLanguage: ['en', 'fr', 'de'],
      keywords: ['price list', 'configurable products', 'CPQ', 'JSON', 'tarif', 'menuiserie'],
      distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/zip', contentUrl: `${GH}/archive/refs/heads/main.zip` }] },
  ];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

// ---------- render ----------
const template = readFileSync(join(SRC, 'page.html'), 'utf8');
function render(L) {
  const blocks = { HEAD_ICONS, JSONLD: jsonld(L), CAROUSEL: carousel(L), NEWS: news(L), FEATURES: features(L), EXAMPLES: examples(L), PRINT_STRIP: stripHtml(L, HOME_PICKS), LATEST: latestNews(L), PR_SUB: esc(S.pr_sub[L.i].replace('{f}', DOCS.functions)) };
  return template
    .replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => blocks[k] ?? (() => { throw new Error(`block ${k}`); })())
    .replace(/\{\{@([\w-]+)\}\}/g, (_, n) => excerpt(n, L))
    .replace(/\{\{L\.(\w+)\}\}/g, (_, k) => { if (!(k in L)) throw new Error(`L.${k}`); return L[k]; })
    .replace(/\{\{(\w+)\}\}/g, (_, k) => t(k, L));
}
function notFound(L, also) { // GitHub Pages only serves /404.html, whatever the address: that one speaks both languages
  const words = (M) => `<h1>${t('nf_h1', M)}</h1>
<p>${t('nf_p', M)}</p>
<p><a class="btn btn-primary" href="${M.base}/">${t('nf_btn', M)}</a></p>`;
  return `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t('nf_title', L)}</title><meta name="robots" content="noindex">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css"></head>
<body><main class="nf"><p class="eyebrow">404</p>${words(L)}${also ? `\n<div lang="${also.code}" style="margin-top:48px">${words(also).replace(/h1>/g, 'h2>')}</div>` : ''}</main></body></html>
`;
}
/** The header of the pages that are not documentation: brand, main navigation, language switch (`pathOf` gives the page in a language). */
const siteHeader = (L, pathOf) => `<header class="top"><div class="wrap"><a class="brand" href="${L.base}/"><img src="/favicon.svg" alt="OpenQuote Format" width="28" height="28">OpenQuote Format</a><nav class="main" aria-label="${w('nav_label', L)}">${navLinks(L)}<a class="gh" href="https://github.com/openquoteformat">GitHub</a><span class="lang" role="group" aria-label="${w('lang_label', L)}">${[LANGS.en, LANGS.fr].map((M) => M === L ? `<span aria-current="true" lang="${M.code}">${M.code.toUpperCase()}</span>` : `<a href="${pathOf(M)}" hreflang="${M.code}" lang="${M.code}" data-lang="${M.code}">${M.code.toUpperCase()}</a>`).join('')}</span></nav></div><div class="mnav"><div class="wrap">${navLinks(L)}</div></div></header>`;
// ---------- product pages (one per slide and language): share picture, breadcrumb, link to the configured product ----------
function productPage(s, L, facts) {
  const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
  const url = `${ORIGIN}${prodPath(s, L)}`, name = s.name[L.i], price = money(s.total, s.currency, L);
  const title = `${t('prod_title', L).replace('{name}', name)} · OpenQuote Format`;
  const desc = t('prod_desc', L).replace('{name}', name).replace('{trade}', s.trade[L.i].toLowerCase()).replace('{price}', price);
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
${siteHeader(L, (M) => prodPath(s, M))}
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
${facts}
  <p class="pmore"><a href="${L.base}/#gallery">← ${esc(t('prod_back', L))}</a></p>
</main>
</body></html>
`;
}


// ---------- supplier agreements page (Part 1 section 13.1): what they are for, the fictitious examples, links that open the viewer ----------
const AGR_DIR = ['agreements', 'accords'];
const agrPath = (L) => `${L.base}/${AGR_DIR[L.i]}/`;
const AGR_BASE = 'example=supplier-agreements&product=screen_zip&market=BE';
const AGR = {
  title: ['Agreements: discounts and net prices · OpenQuote Format', 'Accords fournisseur, remises et prix nets · OpenQuote Format'],
  h1: ['Supplier agreements', 'Accords particuliers'],
  lead: ['Promotions, negotiated prices, a lower franco, offered fees, a code to type: what a supplier grants to some dealers, in a file of its own, without touching the price list.',
    'Promotions, prix négociés, franco abaissé, frais offerts, code à saisir : ce qu’un fournisseur accorde à certains revendeurs, dans un fichier à part, sans toucher au tarif.'],
  desc: ['Season discounts, net prices, offered fees, promo codes: describe a supplier agreement on the purchase price without touching the price list.',
    'Remises de saison, prix nets, frais offerts, codes promo : décrire un accord fournisseur sur le prix d’achat sans toucher au tarif. Exemples fictifs.'],
  forH: ['What it is for', 'À quoi ça sert'],
  forP: ['An agreement acts on the purchase price only: the price list stays the same for everyone, the dealer conditions (discount and coefficient) come first, then the advantages of the agreements apply. The sale price follows from the coefficient. The supplier always recalculates the order: the dealer’s program shows the advantages, the supplier’s answer decides.',
    'Un accord n’agit que sur le prix d’achat : le tarif reste le même pour tous, les conditions du revendeur (remise et coefficient) passent d’abord, puis les avantages des accords s’appliquent. Le prix de vente découle du coefficient. Le fournisseur recalcule toujours la commande : le programme du revendeur montre les avantages, la réponse du fournisseur fait foi.'],
  threeH: ['Three documents', 'Trois documents'],
  three: [['The price list', 'the products, options and list prices, the same for everyone.'], ['The dealer conditions', 'the discount and the coefficient of the dealer, by discount code.'], ['The supplier agreement', 'the advantages granted for a period, to some dealers, groups or markets, with its own code if needed.']],
  threeFr: [['Le tarif', 'les produits, options et prix catalogue, les mêmes pour tous.'], ['Les conditions du revendeur', 'la remise et le coefficient du revendeur, par code de remise.'], ['L’accord particulier', 'les avantages accordés pour une période, à certains revendeurs, groupes ou marchés, avec son propre code si besoin.']],
  exH: ['Fictitious examples', 'Exemples fictifs'],
  exP: ['Each link opens the viewer on the example price list with its five agreements loaded. The supplier, the prices and the codes are invented.',
    'Chaque lien ouvre le visualiseur sur le tarif d’exemple avec ses cinq accords chargés. Le fournisseur, les prix et les codes sont inventés.'],
  open: ['Open in the viewer', 'Ouvrir dans le visualiseur'],
  codes: ['The code to try: AUTOMNE26. Type it in the “Add a code” field of the Supplier agreements panel; the viewer says why a code is refused (unknown, expired, another product).',
    'Le code à essayer : AUTOMNE26. Saisissez-le dans le champ « Ajouter un code » du panneau Accords particuliers ; le visualiseur dit pourquoi un code est refusé (inconnu, expiré, autre produit).'],
  dateH: ['The date that counts', 'La date qui compte'],
  dateP: ['The advantages are priced for the day the order is launched at the supplier, not for today. The viewer plans that day (today plus 30 days by default, adjustable) and warns when a promotion ends before it.',
    'Les avantages sont chiffrés pour le jour où la commande est lancée chez le fournisseur, pas pour aujourd’hui. Le visualiseur prévoit ce jour (aujourd’hui plus 30 jours par défaut, réglable) et prévient quand une promotion se termine avant.'],
  views: ['Dealer view: the purchase price, the discount and the name of each advantage. Customer view: the sale price, and only the advantages the supplier marked as visible.',
    'Vue revendeur : le prix d’achat, la remise et le nom de chaque avantage. Vue client : le prix de vente, et seulement les avantages que le fournisseur a marqués comme visibles.'],
  spec: ['Read the specification (§13.1, §13.2)', 'Lire la spécification (§13.1, §13.2)'],
  files: ['Example files on GitHub', 'Fichiers d’exemple sur GitHub'],
  back: ['Back to the home page', 'Retour à l’accueil'],
  dc: ['Discounts between two dates and products the dealer may not quote are in the dealer conditions:', 'Les remises entre deux dates et les produits que le revendeur ne peut pas chiffrer sont dans les conditions du revendeur :'],
  list: [
    [['A season discount, and a better one in the same group', 'Une remise de saison, et une meilleure dans le même groupe'], ['5 % on the range screens until 31 October, 8 % loyalty bonus in the same group: only the better one applies. 584.25 becomes 537.51.', '5 % sur la gamme stores-écrans jusqu’au 31 octobre, 8 % de fidélité dans le même groupe : seule la meilleure s’applique. 584,25 devient 537,51.'], '&odate=2026-10-02'],
    [['A discount on a colour', 'Une remise sur une couleur'], ['The RAL 7016 supplement at half price, for the awning.', 'Le supplément RAL 7016 à moitié prix, pour le store banne.'], '&odate=2026-10-02&product=awning'],
    [['The net price of a model for one client', 'Le prix net d’un modèle pour un client'], ['Dealer D-0042 buys the zip screen at 740.00 net: an exclusive advantage, the other discounts are refused and say so.', 'Le revendeur D-0042 achète le store zip à 740,00 net : un avantage exclusif, les autres remises sont refusées et le disent.'], '&odate=2026-10-02&dealer=D-0042'],
    [['A lower franco for a country', 'Un franco abaissé pour un pays'], ['Carriage free in Belgium from 300 instead of 500.', 'Port gratuit en Belgique dès 300 au lieu de 500.'], '&odate=2026-10-02'],
    [['Lacquering fees offered for a period', 'Frais de laquage offerts pendant une période'], ['The set-up fee is offered in November, and shown to the customer. Change the order date to see it start and stop.', 'Les frais de mise en route sont offerts en novembre, et montrés au client. Changez la date de commande pour les voir commencer et s’arrêter.'], '&odate=2026-11-10'],
    [['A promo code to type', 'Un code promo à saisir'], ['3 % on everything, only with the code AUTOMNE26: without it the advantage waits, with it the price drops.', '3 % sur tout, seulement avec le code AUTOMNE26 : sans lui l’avantage attend, avec lui le prix baisse.'], '&odate=2026-10-02&code=AUTOMNE26'],
    [['A refused combination', 'Un cumul refusé'], ['With the exclusive net price, the trade-show code is refused: the viewer shows which advantage and why.', 'Avec le prix net exclusif, le code du salon est refusé : le visualiseur montre quel avantage et pourquoi.'], '&odate=2026-10-02&dealer=D-0042&code=AUTOMNE26'],
  ],
};
function agreementsPage(L) {
  const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
  const url = `${ORIGIN}${agrPath(L)}`, i = L.i, a = AGR;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: a.title[i], description: a.desc[i], inLanguage: L.code, isPartOf: { '@id': `${ORIGIN}/#site` }, about: { '@id': `${ORIGIN}/#spec` } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'OpenQuote Format', item: `${ORIGIN}${L.base}/` },
      { '@type': 'ListItem', position: 2, name: a.h1[i], item: url }] }] };
  const three = (L.code === 'fr' ? a.threeFr : a.three).map(([h, p]) => `<li><b>${esc(h)}</b> : ${esc(p)}</li>`).join('');
  const cards = a.list.map(([h, p, q]) => `<li class="agrcard"><h3>${esc(h[i])}</h3><p>${esc(p[i])}</p><p><a class="btn btn-sm" href="/viewer/#${AGR_BASE}${q.replace(/&/g, '&amp;')}${L.vq}">${esc(a.open[i])} →</a></p></li>`).join('\n');
  return `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(a.title[i])}</title>
<meta name="description" content="${esc(a.desc[i])}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${L.code}" href="${url}"><link rel="alternate" hreflang="${O.code}" href="${ORIGIN}${agrPath(O)}"><link rel="alternate" hreflang="x-default" href="${ORIGIN}${agrPath(LANGS.en)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="OpenQuote Format"><meta property="og:locale" content="${L.og}">
<meta property="og:title" content="${esc(a.h1[i])} · OpenQuote Format"><meta property="og:description" content="${esc(a.desc[i])}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}/og${L.ogSuffix}.png"><meta name="twitter:card" content="summary_large_image">
${HEAD_ICONS}
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${siteHeader(L, (M) => agrPath(M))}
<main class="wrap prod agr" id="main">
  <nav class="crumbs" aria-label="breadcrumb"><a href="${L.base}/">OpenQuote Format</a> › <span>${esc(a.h1[i])}</span></nav>
  <p class="eyebrow">${L.code === 'fr' ? 'Depuis la version 0.1' : 'Since version 0.1'}</p>
  <h1>${esc(a.h1[i])}</h1>
  <p class="plead">${esc(a.lead[i])}</p>
  <h2>${esc(a.forH[i])}</h2>
  <p>${esc(a.forP[i])}</p>
  <h2>${esc(a.threeH[i])}</h2>
  <ul class="pkids">${three}</ul>
  <h2>${esc(a.exH[i])}</h2>
  <p>${esc(a.exP[i])}</p>
  <ul class="agrcards">
${cards}
  </ul>
  <p class="notice">${INFO_ICON}<span>${esc(a.codes[i])}</span></p>
  <h2>${esc(a.dateH[i])}</h2>
  <p>${esc(a.dateP[i])}</p>
  <p>${esc(a.views[i])}</p>
  <p>${esc(a.dc[i])} <a href="${dcPath(L)}">${esc(DCS.h1[i])}</a>.</p>
  <p class="btns"><a class="btn btn-primary" href="${GH}/blob/main/spec/0.1/${L.code}/oqf-0.1${L.code === 'fr' ? '.fr' : ''}.md">${esc(a.spec[i])}</a> <a class="btn" href="${GH}/tree/main/examples/supplier-agreements">${esc(a.files[i])}</a></p>
  <p class="pmore"><a href="${L.base}/">← ${esc(a.back[i])}</a></p>
</main>
</body></html>
`;
}

// ---------- dealer conditions page (Part 1 sections 13, 13.1, 13.3): dated discounts and restrictions ----------
// Every number and result fragment on this page is computed here, at build time, by the reference reader (tools/reader) on the
// conformance fixture spec/conformance/0.1/valid/dealer-restrictions (same cases as the conformance suite). Nothing is typed by hand.
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const READER = await import(pathToFileURL(join(ROOT, 'tools/reader/src/index.js')).href);
const FIX = join(ROOT, 'spec/conformance/0.1/valid/dealer-restrictions');
const DC_DIR = ['dealer-conditions', 'conditions'];
const dcPath = (L) => `${L.base}/${DC_DIR[L.i]}/`;
// a JSON value on one line, with spaces: { "a": 1, "b": [ 2, 3 ] }
const oneline = (v) => Array.isArray(v) ? (v.length ? `[ ${v.map(oneline).join(', ')} ]` : '[]')
  : v && typeof v === 'object' ? (Object.keys(v).length ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${oneline(x)}`).join(', ')} }` : '{}') : JSON.stringify(v);
// JSON indented, with the short objects and arrays kept on one line (an excerpt stays readable)
const pretty = (v, ind = '') => {
  const one = oneline(v);
  if (one.length + ind.length <= 72 || v === null || typeof v !== 'object') return one;
  const pad = ind + '  ';
  if (Array.isArray(v)) return `[\n${v.map((x) => pad + pretty(x, pad)).join(',\n')}\n${ind}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${pad}${JSON.stringify(k)}: ${pretty(x, pad)}`).join(',\n')}\n${ind}}`;
};
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

/** the layers of conditions (section 13.4), from the fixture spec/conformance/0.1/valid/conditions-layers: the reader computes it all */
function layerFacts(L) {
  const { loadTariff, evaluate, applyConditions } = READER;
  const dir = join(ROOT, 'spec/conformance/0.1/valid/conditions-layers');
  const tariff = loadTariff(join(dir, 'tariff.json'));
  const cases = JSON.parse(readFileSync(join(dir, 'cases.json'), 'utf8')).cases;
  const cas = (id) => { const c = cases.find((x) => x.id === id); if (!c) throw new Error(`conformance case ${id} not found`); return c; };
  const language = L.code;
  const run = (c) => {
    const input = { ...c.input, language };
    const ev = evaluate(tariff, input, { conditions: c.conditions, date: c.context.date });
    return applyConditions(tariff, ev, c.conditions, { ...c.context, agreements: c.agreements ?? [] });
  };
  const three = cas('three-layers');
  const r = run(three);
  const two = run(cas('supplier-and-dealer'));
  const conflicts = run(cas('restriction-conflicts'));
  let refusal = '';
  try { run(cas('dealer-layer-out-of-period')); } catch (e) { refusal = e.message; }
  if (!refusal) throw new Error('a layer out of its period was not refused by the reader');
  // the documents as they are shown: prices only (their restrictions are shown with the conflicts)
  const docs = three.conditions.map((d) => pick(d, ['oqf', 'id', 'layer', 'supplier', 'validFrom', 'validTo', 'codes']));
  const restrictions = three.conditions.flatMap((d) => (d.restrictions ?? []).filter((x) => x.target.property === 'color').map((x) => ({ layer: d.layer, ...pick(x, ['id', 'target', 'mode']) })));
  return {
    docs, date: three.context.date, refusalDate: cas('dealer-layer-out-of-period').context.date, refusal, restrictions,
    lines: r.lines.map((l) => ({ id: l.id, label: l.label, amount: l.amount, net: l.net === true, after: l.layers.map((e) => e.purchase), coefficient: [...l.layers].reverse().find((e) => e.coefficient)?.coefficient ?? '1', from: [...l.layers].reverse().find((e) => e.coefficient)?.layer ?? null, sale: l.sale })),
    byLayer: r.purchaseByLayer.map((e) => e.purchaseTotal), unitTotal: r.unitTotal, saleTotal: r.saleTotal,
    two: { purchaseTotal: two.purchaseTotal, saleTotal: two.saleTotal },
    color: pick(conflicts.properties.find((x) => x.id === 'color'), ['id', 'value', 'allowed', 'restrictions']),
  };
}

/**
 * The cases of the example spec/examples/dealer-conditions (scripts/condition-cases.mjs), as the page shows them: the JSON excerpt of the
 * files, and the numbers of the reference reader (purchase after each layer, purchase, sale; or its refusal), for one language.
 */
function exampleCases(L) {
  const { loadTariff, evaluate, applyConditions } = READER;
  const dir = join(ROOT, 'spec/examples', DC_EXAMPLE);
  const read = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const tariff = loadTariff(join(dir, 'tariff.json'));
  const files = ['conditions/1-supplier.json', 'conditions/2-program.json', 'conditions/3-dealer.json'];
  const layers = files.map(read);
  const agreement = read('agreements/spring-2027.json');
  const price = (p, date = p.date) => {
    const input = { ...p.input, language: L.code };
    try {
      const ev = evaluate(tariff, input, { conditions: layers, date });
      const r = applyConditions(tariff, ev, layers, { date, ...(p.agreement ? { agreements: [agreement] } : {}) });
      return { date, market: ev.market, status: ev.status, unitTotal: r.unitTotal, byLayer: r.purchaseByLayer.map((e) => [e.layer, e.purchaseTotal]), purchaseTotal: r.purchaseTotal, saleTotal: r.saleTotal, agreement: p.agreement ? r.agreements[0].status : undefined };
    } catch (e) { return { date, refused: e.message }; }
  };
  return DC_CASES.map((k) => {
    const ex = [];
    if (k.excerpt.layers) layers.forEach((d, n) => ex.push({ file: files[n], json: pick(d, k.excerpt.layers) }));
    for (const id of [k.excerpt.restriction].flat().filter(Boolean)) {
      const n = layers.findIndex((d) => (d.restrictions ?? []).some((r) => r.id === id));
      if (n < 0) throw new Error(`restriction ${id} not in the example`);
      ex.push({ file: files[n], json: layers[n].restrictions.find((r) => r.id === id) });
    }
    if (k.excerpt.agreement) ex.push({ file: 'agreements/spring-2027.json', json: { agreement: agreement.agreement, advantages: agreement.advantages } });
    const out = { ...k, ex };
    if (k.price) {
      out.result = price(k.price);
      if (k.price.refused && !out.result.refused) throw new Error(`case ${k.id}: the reader did not refuse`);
      if (k.out) out.result2 = price(k.price, k.out.date);
    }
    return out;
  });
}

/** everything the page shows that comes from the reader, for one language */
function dcFacts(L) {
  const { loadTariff, evaluate, applyConditions, listForMarket } = READER;
  const tariff = loadTariff(join(FIX, 'tariff.json'));
  const tdoc = JSON.parse(readFileSync(join(FIX, 'tariff.json'), 'utf8'));
  const cases = JSON.parse(readFileSync(join(FIX, 'cases.json'), 'utf8')).cases;
  const cas = (id) => { const c = cases.find((x) => x.id === id); if (!c) throw new Error(`conformance case ${id} not found`); return c; };
  const language = L.code;
  // the way the conformance runner does it (tools/reader/src/conformance.js): evaluate with the restrictions, then price with the conditions
  const run = (c, over = {}) => {
    const input = { ...c.input, language, ...over };
    const ev = evaluate(tariff, input, { conditions: c.conditions, date: c.context.date });
    return applyConditions(tariff, ev, c.conditions, { ...c.context, agreements: c.agreements ?? [] });
  };
  const base = cas('restrictions-listed');
  const conds = base.conditions;
  const restr = (id) => conds.restrictions.find((r) => r.id === id);
  const prop = (res, id) => res.properties.find((p) => p.id === id);
  const listed = run(base);
  const entry = (id) => pick(prop(listed, id), ['id', 'visible', 'value', 'allowed', 'restrictions']);
  const msg = (res) => res.messages;
  const list = (market, date) => listForMarket(tariff, market, { conditions: conds, date, language });
  const rangeEntry = (lst, id) => { const r = lst.ranges.find((x) => x.id === id); return pick(r, ['id', 'available', 'restriction']); };
  // dated conditions: accepted on one date, refused after validTo (the reader's own message)
  const inForce = base.context.date, after = '2028-01-10';
  let refusal = '';
  try { applyConditions(tariff, evaluate(tariff, base.input, { conditions: conds, date: after }), conds, { date: after }); } catch (e) { refusal = e.message; }
  if (!refusal) throw new Error('conditions out of their period were not refused by the reader');
  // dated advantage: two dates
  const inP = cas('discount-in-period'), outP = cas('discount-out-of-period');
  const dated = [inP, outP].map((c) => { const r = run(c); return { date: c.context.date, unitTotal: r.unitTotal, purchaseTotal: r.purchaseTotal, saleTotal: r.saleTotal, agreement: pick(r.agreements[0], ['status', 'appliedOn', 'applied', 'inactive']) }; });
  const hidden = run(cas('product-hidden'));
  const forced = run(cas('value-blocked-forced')), forcedHide = run(cas('value-hidden-forced')), forcedOpt = run(cas('option-hidden-forced'));
  const dflt = run(cas('default-restricted'));
  const warned = run(cas('value-warned'));
  const winter = run(cas('product-blocked-in-period')), summer = run(cas('product-other-market'));
  const shown = (c) => c.conditions.codes;
  const listFR = list('FR', base.context.date), listBE = list('BE', base.context.date);
  return {
    cases: exampleCases(L),
    layers: layerFacts(L),
    tdoc, conds, restr, shown,
    condHeader: pick(conds, ['oqf', 'supplier', 'validFrom', 'validTo', 'codes']), inForce, after, refusal,
    agreement: inP.agreements[0], dated, codeStd: conds.codes.std,
    cards: {
      'no-xl': { listing: { 'awnings.products': listFR.ranges.find((r) => r.id === 'awnings').products.map((p) => p.id) },
        item: { status: hidden.status, hidden: hidden.hidden, messages: msg(hidden) } },
      'screens-be': { be: rangeEntry(listBE, 'screens'), fr: rangeEntry(listFR, 'screens') },
      'no-heater': entry('heater'),
      'no-led': entry('led'),
      'radio-gone': entry('operation'),
      'no-wood': { id: 'color', allowed: prop(listed, 'color').allowed },
      'anthracite-delay': { status: warned.status, purchaseTotal: warned.purchaseTotal, messages: msg(warned) },
      'screens-winter': { [winter.date ?? cas('product-blocked-in-period').context.date]: { status: winter.status, messages: msg(winter) },
        [base.context.date]: { status: summer.status } },
    },
    forced: { input: cas('value-blocked-forced').input, out: { status: forced.status, rejected: forced.rejected, operation: pick(prop(forced, 'operation'), ['value', 'origin']), messages: msg(forced) } },
    forcedHide: { input: cas('value-hidden-forced').input, out: { status: forcedHide.status, rejected: forcedHide.rejected, messages: msg(forcedHide) } },
    forcedOpt: { input: cas('option-hidden-forced').input, out: { status: forcedOpt.status, rejected: forcedOpt.rejected, messages: msg(forcedOpt) } },
    dflt: { rule: tdoc.products.awning.properties.find((p) => p.id === 'color').default, out: pick(prop(dflt, 'color'), ['value', 'origin']) },
    listed,
  };
}
const DCS = {
  title: ['Dealer conditions and discounts · OpenQuote Format', 'Conditions du revendeur et remises · OpenQuote Format'],
  h1: ['Dealer conditions', 'Conditions du revendeur'],
  lead: ['A discount between two dates, a product the dealer may not quote, a value being withdrawn, the conditions of the supplier and of the dealer added up: concrete examples of what the dealer conditions can say, with the numbers the reference reader gives.',
    'Une remise entre deux dates, un produit que le revendeur ne peut pas chiffrer, une valeur en cours de retrait, les conditions du fournisseur et du revendeur cumulées : des exemples concrets de ce que disent les conditions du revendeur, avec les chiffres que donne le lecteur de référence.'],
  desc: ['Dealer discount and coefficient, dated discounts, products or options hidden or flagged: how OpenQuote Format describes dealer conditions.',
    'Remise et coefficient du revendeur, remises datées, produits ou options masqués ou signalés : comment OpenQuote Format décrit les conditions.'],
  note: ['Everything below uses a fictitious supplier (Veltra Shading) and fictitious price lists. The results are produced by the reference reader when this page is built, on the example and the conformance fixtures linked on this page; the screenshots are the viewer on the same files.',
    'Tout ce qui suit utilise un fournisseur fictif (Veltra Shading) et des tarifs fictifs. Les résultats sont produits par le lecteur de référence à la construction de cette page, sur l’exemple et les jeux de conformité indiqués sur cette page ; les captures sont celles du visualiseur sur les mêmes fichiers. Les messages des jeux de conformité sont en anglais.'],
  hx: ['Every case, in the viewer', 'Chaque cas, dans le visualiseur'],
  px: ['One fictitious example holds them all: a price list, three conditions files (supplier, buying group, dealer) and a supplier agreement. For each case: the part of the files that says it, what the viewer shows, the numbers of the reference reader, and a link that opens the viewer on it.',
    'Un seul exemple fictif les réunit tous : un tarif, trois fichiers de conditions (fournisseur, centrale d’achat, revendeur) et un accord du fournisseur. Pour chaque cas : la partie des fichiers qui le dit, ce que montre le visualiseur, les chiffres du lecteur de référence, et un lien qui ouvre le visualiseur dessus.'],
  inFile: ['In the files', 'Dans les fichiers'], seen: ['In the viewer', 'Dans le visualiseur'], nums: ['The reader gives', 'Le lecteur donne'],
  openV: ['Open in the viewer', 'Ouvrir dans le visualiseur'], exFiles: ['The example on GitHub', 'L’exemple sur GitHub'],
  numL: { market: ['market', 'marché'], date: ['order date', 'date de commande'], status: ['status', 'statut'], list: ['list', 'catalogue'], after: ['after the', 'après le'], purchase: ['purchase', 'achat'], sale: ['sale', 'vente'], refused: ['refused', 'refusé'], agreement: ['agreement', 'accord'] },
  layerWord: { supplier: ['supplier', 'fournisseur'], program: ['program', 'logiciel'], dealer: ['dealer', 'revendeur'] },
  h1a: ['A discount between two dates', 'Une remise entre deux dates'],
  p1a: ['Two ways, depending on what changes. When the conditions change as a whole (a new price list of the dealer every year), the conditions carry the dates. When a discount covers part of the year or part of the tariff (an autumn promotion on a range), it is an advantage of a supplier agreement with a period.',
    'Deux façons, selon ce qui change. Quand les conditions changent en bloc (un nouveau tarif du revendeur chaque année), ce sont les conditions qui portent les dates. Quand une remise couvre une partie de l’année ou du tarif (une promotion d’automne sur une gamme), c’est un avantage d’un accord particulier, avec une période.'],
  ha: ['The conditions have dates', 'Les conditions ont des dates'],
  pa1: ['Conditions with `validFrom` and `validTo`. The program gives the reader the date of the order at the supplier; out of the period the reader refuses the conditions instead of applying them quietly.',
    'Des conditions avec `validFrom` et `validTo`. Le programme donne au lecteur la date de la commande chez le fournisseur ; hors de la période, le lecteur refuse les conditions au lieu de les appliquer en silence.'],
  pa2: ['On {inForce} the reader applies them. On {after} it refuses:', 'Le {inForce}, le lecteur les applique. Le {after}, il les refuse :'],
  hb: ['An advantage with a period', 'Un avantage avec une période'],
  pb1: ['An agreement (§13.1) holds an advantage of {pct} % on the range awnings, between {from} and {to}. It acts on the purchase price, after the {cpct} % of the conditions, and the coefficient of {coef} follows.',
    'Un accord (§13.1) porte un avantage de {pct} % sur la gamme awnings, du {from} au {to}. Il agit sur le prix d’achat, après les {cpct} % des conditions, et le coefficient de {coef} suit.'],
  pb2: ['The same awning with the wired motor (list amount {list}), priced by the reader on two dates:', 'Le même store avec le moteur filaire (montant catalogue {list}), chiffré par le lecteur à deux dates :'],
  th: [['Order date', 'List', 'Purchase', 'Sale', 'The advantage'], ['Date de commande', 'Catalogue', 'Achat', 'Vente', 'L’avantage']],
  pb3: ['In October the advantage is applied. In November it is inactive with the reason `out-of-period`: only the discount of the conditions remains, and the trace says so.',
    'En octobre l’avantage est appliqué. En novembre il est inactif, avec la raison `out-of-period` : il ne reste que la remise des conditions, et la trace le dit.'],
  h2: ['Restricting products, ranges, options and values', 'Restreindre produits, gammes, options et valeurs'],
  p2: ['The conditions file may carry a `restrictions` array: what the dealer may not quote. Each restriction has a `target` (a product, a range, an option, or one value of an option), a `mode`, who decided it (`by`: `supplier`, `program` or `dealer`), a `reason` key and a `message` shown to the user; `markets`, `exceptMarkets` and `period` limit where and when it applies.',
    'Le fichier de conditions peut porter un tableau `restrictions` : ce que le revendeur ne peut pas chiffrer. Chaque restriction a une `target` (un produit, une gamme, une option ou une valeur d’une option), un `mode`, qui l’a décidée (`by` : `supplier`, `program` ou `dealer`), une clé `reason` et un `message` montré à l’utilisateur ; `markets`, `exceptMarkets` et `period` limitent où et quand elle s’applique.'],
  modes: [['`block` (the default): visible but greyed out, with the reason.', '`hide`: removed.', '`warn`: allowed, with a warning.'],
    ['`block` (par défaut) : visible mais grisé, avec la raison.', '`hide` : retiré.', '`warn` : autorisé, avec un avertissement.']],
  p2b: ['One example for each case, taken from the fixture: the restriction, then what the reader returns.', 'Un exemple pour chaque cas, tiré du jeu de conformité : la restriction, puis ce que renvoie le lecteur.'],
  rest: ['The restriction', 'La restriction'], ret: ['The reader returns', 'Le lecteur renvoie'],
  cards: {
    'no-xl': [['A product hidden', 'Un produit masqué'], ['The XL awning is not offered: it is left out of the listing, and an item of it is blocked and flagged hidden.', 'Le store XL n’est pas proposé : il disparaît de la liste, et un article de ce produit est bloqué et marqué masqué.']],
    'screens-be': [['A range blocked in one country', 'Une gamme bloquée dans un pays'], ['The screens are blocked in Belgium only (`markets`): listed greyed out there, available elsewhere.', 'Les screens sont bloqués en Belgique seulement (`markets`) : listés grisés là-bas, disponibles ailleurs.']],
    'no-heater': [['An option blocked', 'Une option bloquée'], ['The heater stays visible with its default (off), cannot be changed, and says why.', 'Le chauffage reste visible avec sa valeur par défaut (éteint), ne peut pas être changé, et dit pourquoi.']],
    'no-led': [['An option hidden by the dealer itself', 'Une option masquée par le revendeur lui-même'], ['`by: dealer`: the dealer decides not to quote LED strips. The option is not visible and gives no line.', '`by: dealer` : le revendeur décide de ne pas chiffrer les rubans LED. L’option n’est pas visible et ne donne aucune ligne.']],
    'radio-gone': [['A value blocked, with a reason', 'Une valeur bloquée, avec une raison'], ['The radio motor is discontinued: it is not in `allowed`, and it is listed in `restrictions` with its text, so a program can show it greyed out.', 'Le moteur radio est abandonné : il n’est plus dans `allowed`, et il est listé dans `restrictions` avec son texte, un programme peut donc l’afficher grisé.']],
    'no-wood': [['A value hidden', 'Une valeur masquée'], ['The wood effect is hidden: it is not in `allowed`, so it is never chosen, and a program leaves it out of the list.', 'L’effet bois est masqué : il n’est pas dans `allowed`, il n’est donc jamais choisi, et un programme l’omet de la liste.']],
    'anthracite-delay': [['A value with a warning, set by the program', 'Une valeur avec avertissement, posée par le programme'], ['Anthracite is still allowed and priced; choosing it adds a warning.', 'L’anthracite reste autorisé et chiffré ; le choisir ajoute un avertissement.']],
    'screens-winter': [['A restriction with a period', 'Une restriction avec une période'], ['The screens cannot be ordered in January and February 2027 (the date is the order date given by the program).', 'Les screens ne peuvent pas être commandés en janvier et février 2027 (la date est celle de la commande, donnée par le programme).']],
  },
  h3: ['Two ways to show it', 'Deux façons de le montrer'],
  p3: ['The reader gives the data; the program draws it. A value in `allowed` is offered (flagged when its mode is `warn`); a value that is not allowed is greyed out with its text when its mode is `block`, and left out when it is `hide`. This static mock is built from the result of the reader on the awning.',
    'Le lecteur donne les données ; le programme les dessine. Une valeur de `allowed` est proposée (signalée si son mode est `warn`) ; une valeur non autorisée est grisée avec son texte si son mode est `block`, et omise s’il est `hide`. Cette maquette statique est construite à partir du résultat du lecteur sur le store.'],
  mockA: ['block: greyed out, with the reason', 'block : grisé, avec la raison'], mockB: ['warn and hide: flagged, or not shown', 'warn et hide : signalé, ou absent'],
  gone: ['Not shown:', 'Absent de la liste :'],
  h4: ['When an input forces a restricted value', 'Quand une entrée force une valeur restreinte'],
  p4: ['A restricted value is never used, and never dropped in silence. Here the input asks for the discontinued radio motor: it is listed in `rejected`, the option keeps its default, the item gets the message `restricted` (an error, with the reason) and its status is `blocked`.',
    'Une valeur restreinte n’est jamais utilisée, ni écartée en silence. Ici l’entrée demande le moteur radio abandonné : il est listé dans `rejected`, l’option garde sa valeur par défaut, l’article reçoit le message `restricted` (une erreur, avec la raison) et son statut est `blocked`.'],
  p4b: ['The same goes for a hidden option: the LED strip turned on by the input is refused, and the dealer’s own text comes back.', 'Il en va de même pour une option masquée : le ruban LED activé par l’entrée est refusé, et le texte du revendeur revient.'],
  p4c: ['The default rule: a restricted value is never a default. The colour of the awning lists the wood effect first, and the wood effect is hidden: the reader skips it and takes the next candidate.', 'La règle du défaut : une valeur restreinte n’est jamais un défaut. La couleur du store liste l’effet bois en premier, et l’effet bois est masqué : le lecteur le saute et prend le candidat suivant.'],
  h6: ['Supplier, program and dealer: conditions in layers', 'Fournisseur, programme et revendeur : des conditions en couches'],
  p6: ['The same kind of file can come from several hands: the supplier grants its discounts, a buying group (a program) adds its own, and the dealer adds a discount of its own and sets its sale coefficient. Each file names its `layer`. Given together, they are applied supplier, then program, then dealer, whatever the order: the discounts follow each other in cascade, and the line is rounded once.',
    'Le même type de fichier peut venir de plusieurs mains : le fournisseur accorde ses remises, une centrale d’achat (un programme) ajoute les siennes, et le revendeur ajoute une remise à lui et fixe son coefficient de vente. Chaque fichier nomme sa couche (`layer`). Donnés ensemble, ils s’appliquent fournisseur, puis programme, puis revendeur, quel que soit l’ordre : les remises s’enchaînent en cascade, et la ligne est arrondie une seule fois.'],
  p6b: ['On {date}, a pergola with LED lighting, list price {list}. Each column is the purchase after a layer, as the reader traces it on every line (`layers`) and on the item (`purchaseByLayer`):',
    'Le {date}, une pergola avec éclairage LED, prix catalogue {list}. Chaque colonne est l’achat après une couche, tel que le lecteur le trace sur chaque ligne (`layers`) et sur l’article (`purchaseByLayer`) :'],
  th6: [['Line', 'List', 'After the supplier', 'After the program', 'After the dealer', 'Coefficient', 'Sale'], ['Ligne', 'Catalogue', 'Après le fournisseur', 'Après le programme', 'Après le revendeur', 'Coefficient', 'Vente']],
  tot: ['Total', 'Total'],
  layerName: { supplier: ['supplier', 'fournisseur'], program: ['program', 'programme'], dealer: ['dealer', 'revendeur'] },
  p6c: ['The coefficient is the one of the last layer that gives one for the code: 2.2 of the dealer on the pergola lines, 2 of the supplier on the lighting, for which the dealer wrote nothing. The net installation kit takes no discount from any layer. Without the buying group, the same pergola is bought {p2} and sold {s2}.',
    'Le coefficient est celui de la dernière couche qui en donne un pour le code : 2,2 du revendeur sur les lignes de pergola, 2 du fournisseur sur l’éclairage, pour lequel le revendeur n’a rien écrit. Le kit de pose net ne prend aucune remise d’aucune couche. Sans la centrale, la même pergola est achetée {p2} et vendue {s2}.'],
  p6d: ['Restrictions add up the same way, and the strictest wins. The supplier warns about bronze and the dealer blocks it: blocked, by the dealer. The supplier blocks anthracite and the dealer only warns about it: a layer never lifts a restriction of another, so it stays blocked by the supplier.',
    'Les restrictions s’additionnent de la même façon, et la plus stricte l’emporte. Le fournisseur signale le bronze et le revendeur le bloque : bloqué, par le revendeur. Le fournisseur bloque l’anthracite et le revendeur ne fait que le signaler : une couche ne lève jamais la restriction d’une autre, il reste donc bloqué par le fournisseur.'],
  p6e: ['Each layer has its own dates. On {date} the dealer’s own conditions have ended: the reader refuses the whole, it never prices with only some of the layers.',
    'Chaque couche a ses propres dates. Le {date}, les conditions propres du revendeur ont pris fin : le lecteur refuse l’ensemble, il ne chiffre jamais avec une partie des couches seulement.'],
  s134: ['§13.4 Layers of conditions', '§13.4 Couches de conditions'],
  fixture2: ['Fixture of the layers on GitHub', 'Jeu des couches sur GitHub'],
  h5: ['Read more', 'Pour aller plus loin'],
  s13: ['§13 Dealer conditions', '§13 Conditions du revendeur'], s131: ['§13.1 Supplier agreements', '§13.1 Accords particuliers'], s133: ['§13.3 Restrictions', '§13.3 Restrictions'],
  fixture: ['Conformance fixture on GitHub', 'Jeu de conformité sur GitHub'],
  agr: ['Supplier agreements', 'Accords particuliers'],
  back: ['Back to the home page', 'Retour à l’accueil'],
};
const dcSub = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const dcMd = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>'); // `code` in the strings
function dcMock(F, L) {
  const awning = F.tdoc.products.awning.properties;
  const lab = (pid) => awning.find((p) => p.id === pid);
  const props = Object.fromEntries(F.listed.properties.map((p) => [p.id, p]));
  // the labels and messages come from the conformance fixture, which has no French: kept as they are, marked as English
  const en = (x) => (L.code === 'fr' ? `<span lang="en">${esc(x)}</span>` : esc(x));
  const row = (cls, ctrl, text, why) => `<div class="opt ${cls}">${ctrl}<span class="lab">${en(text)}</span>${why ? `<span class="why">${en(why)}</span>` : ''}</div>`;
  const choice = (pid) => {
    const def = lab(pid), p = props[pid];
    const rs = new Map((p.restrictions ?? []).filter((r) => r.value).map((r) => [r.value, r]));
    const rows = def.values.map((v) => {
      const r = rs.get(v.id), ok = p.allowed.includes(v.id);
      if (!ok && r?.mode !== 'block') return null; // not allowed and not greyed out: left out (mode hide)
      const ctrl = `<input type="radio" name="m-${pid}"${p.value === v.id ? ' checked' : ''}${ok ? '' : ' disabled'} aria-label="${esc(v.label)}">`;
      return row(!ok ? 'off' : r?.mode === 'warn' ? 'warn' : '', ctrl, v.label, r ? (r.mode === 'warn' ? `⚠ ${r.text}` : r.text) : '');
    }).filter(Boolean).join('');
    return `<fieldset><legend>${en(def.label)}</legend>${rows}</fieldset>`;
  };
  const flag = (pid) => {
    const def = lab(pid), p = props[pid];
    if (p.visible === false) return null;
    const r = (p.restrictions ?? []).find((x) => !x.value);
    return `<fieldset>${row(r ? 'off' : '', `<input type="checkbox"${r ? ' disabled' : ''} aria-label="${esc(def.label)}">`, def.label, r?.text)}</fieldset>`;
  };
  const notShown = [];
  for (const def of awning) {
    const p = props[def.id];
    if (p.visible === false) notShown.push(def.label);
    else for (const v of def.values ?? []) if (!p.allowed?.includes(v.id) && !(p.restrictions ?? []).some((r) => r.value === v.id && r.mode === 'block')) notShown.push(v.label);
  }
  const d = DCS;
  return `<div class="dcmodes">
  <div class="mock" aria-label="${esc(d.mockA[L.i])}"><h3>${esc(d.mockA[L.i])}</h3>${choice('operation')}${flag('heater')}</div>
  <div class="mock" aria-label="${esc(d.mockB[L.i])}"><h3>${esc(d.mockB[L.i])}</h3>${choice('color')}<p class="gone">${esc(d.gone[L.i])} ${en(notShown.join(', '))}</p></div>
</div>`;
}
/** one case of the example: text, JSON excerpt, the viewer's screenshot, the reader's numbers, a link to the viewer */
function dcCase(k, L) {
  const i = L.i, d = DCS, n = d.numL;
  const href = `/viewer/#example=${DC_EXAMPLE}&${k.link ?? k.hash}${L.code === 'fr' ? '&ui=fr&lang=fr' : ''}`.replace(/&/g, '&amp;');
  const nums = (r) => {
    if (!r) return '';
    if (r.refused) return `<p class="dcnum"><b>${esc(n.date[i])} ${r.date}</b> · ${esc(n.refused[i])}</p><pre>${esc(r.refused)}</pre>`;
    const parts = [`<b>${esc(n.date[i])} ${r.date}</b>`, ...(k.id === 'by-country' ? [`${esc(n.market[i])} ${r.market}`] : []), `${esc(n.status[i])} <code>${r.status}</code>`, `${esc(n.list[i])} ${r.unitTotal}`,
      ...r.byLayer.map(([l, v]) => `${esc(n.after[i])} ${esc(d.layerWord[l][i])} ${v}`),
      ...(r.agreement ? [`${esc(n.agreement[i])} <code>${r.agreement}</code>`] : []),
      `<b>${esc(n.purchase[i])} ${r.purchaseTotal}</b>`, `<b>${esc(n.sale[i])} ${r.saleTotal}</b>`];
    return `<p class="dcnum">${parts.join(' · ')}</p>`;
  };
  const img = `/assets/screens/conditions/${k.id}-${L.code}.webp`;
  return `<li class="dccase" id="case-${k.id}">
  <h3>${esc(k.t[i])}</h3>
  <p>${dcMd(k.p[i])}</p>
  <div class="dccase__body">
    <div><p class="dclabel">${esc(d.inFile[i])}</p>${k.ex.map((e) => `<p class="dcfile"><code>${esc(e.file)}</code></p><pre>${esc(pretty(e.json))}</pre>`).join('')}</div>
    <figure><p class="dclabel">${esc(d.seen[i])}</p><a href="${href}"><img src="${img}" alt="${esc(k.t[i])}" loading="lazy"></a></figure>
  </div>
  ${k.result ? `<p class="dclabel">${esc(d.nums[i])}</p>${nums(k.result)}${nums(k.result2)}` : ''}
  <p><a class="btn btn-sm" href="${href}">${esc(d.openV[i])} →</a></p>
</li>`;
}

function dealerConditionsPage(L) {
  const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
  const url = `${ORIGIN}${dcPath(L)}`, i = L.i, d = DCS, F = dcFacts(L);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: d.title[i], description: d.desc[i], inLanguage: L.code, isPartOf: { '@id': `${ORIGIN}/#site` }, about: { '@id': `${ORIGIN}/#spec` } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'OpenQuote Format', item: `${ORIGIN}${L.base}/` },
      { '@type': 'ListItem', position: 2, name: d.h1[i], item: url }] }] };
  const json = (v) => `<pre data-json>${esc(JSON.stringify(v, null, 2))}</pre>`;
  const line = (v) => `<pre>${esc(oneline(v))}</pre>`;
  const ag = F.agreement.advantages[0], pct = ag.effect.discount[0], coef = F.codeStd.coefficient;
  const sub = { inForce: F.inForce, after: F.after, pct, from: ag.period.from, to: ag.period.to, cpct: F.codeStd.discounts[0], coef, list: F.dated[0].unitTotal };
  const rows = F.dated.map((r) => `<tr><td>${r.date}</td><td>${r.unitTotal}</td><td>${r.purchaseTotal}</td><td>${r.saleTotal}</td><td><code>${esc(oneline(r.agreement))}</code></td></tr>`).join('');
  const cards = Object.keys(d.cards).map((id) => {
    const [h, p] = d.cards[id];
    return `<li class="agrcard"><h3>${esc(h[i])}</h3><p>${dcMd(p[i])}</p><p><b>${esc(d.rest[i])}</b></p>${line(F.restr(id))}<p><b>${esc(d.ret[i])}</b></p>${line(F.cards[id])}</li>`;
  }).join('\n');
  const specBase = `${GH}/blob/main/spec/0.1/${L.code}/oqf-0.1${L.code === 'fr' ? '.fr' : ''}.md`;
  const anchors = L.code === 'fr' ? { s13: '#13-conditions-du-revendeur', s131: '#131-accords-particuliers-des-fournisseurs' } : { s13: '#13-dealer-conditions', s131: '#131-supplier-agreements' };
  return `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.title[i])}</title>
<meta name="description" content="${esc(d.desc[i])}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${L.code}" href="${url}"><link rel="alternate" hreflang="${O.code}" href="${ORIGIN}${dcPath(O)}"><link rel="alternate" hreflang="x-default" href="${ORIGIN}${dcPath(LANGS.en)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="OpenQuote Format"><meta property="og:locale" content="${L.og}">
<meta property="og:title" content="${esc(d.h1[i])} · OpenQuote Format"><meta property="og:description" content="${esc(d.desc[i])}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}/og${L.ogSuffix}.png"><meta name="twitter:card" content="summary_large_image">
${HEAD_ICONS}
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${siteHeader(L, (M) => dcPath(M))}
<main class="wrap prod agr dc" id="main">
  <nav class="crumbs" aria-label="breadcrumb"><a href="${L.base}/">OpenQuote Format</a> › <span>${esc(d.h1[i])}</span></nav>
  <p class="eyebrow">${L.code === 'fr' ? 'Depuis la version 0.1' : 'Since version 0.1'}</p>
  <h1>${esc(d.h1[i])}</h1>
  <p class="plead">${esc(d.lead[i])}</p>
  <p class="notice">${INFO_ICON}<span>${esc(d.note[i])}</span></p>

  <h2 id="cases">${esc(d.hx[i])}</h2>
  <p>${esc(d.px[i])}</p>
  <ul class="dccases">
${F.cases.map((k) => dcCase(k, L)).join('\n')}
  </ul>
  <p class="btns"><a class="btn" href="${GH}/tree/main/examples/${DC_EXAMPLE}">${esc(d.exFiles[i])}</a></p>

  <h2>${esc(d.h1a[i])}</h2>
  <p>${esc(d.p1a[i])}</p>
  <h3>(a) ${esc(d.ha[i])}</h3>
  <p>${dcMd(d.pa1[i])}</p>
  ${json(F.condHeader)}
  <p>${esc(dcSub(d.pa2[i], sub))}</p>
  <pre>${esc(F.refusal)}</pre>
  <h3>(b) ${esc(d.hb[i])}</h3>
  <p>${esc(dcSub(d.pb1[i], sub))}</p>
  ${json(F.agreement)}
  <p>${esc(dcSub(d.pb2[i], sub))}</p>
  <table><thead><tr>${d.th[i].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
  <p>${dcMd(d.pb3[i])}</p>

  <h2>${esc(d.h2[i])}</h2>
  <p>${dcMd(d.p2[i])}</p>
  <ul class="pkids">${d.modes[i].map((m) => `<li>${dcMd(m)}</li>`).join('')}</ul>
  <p>${esc(d.p2b[i])}</p>
  <ul class="agrcards">
${cards}
  </ul>

  <h2>${esc(d.h3[i])}</h2>
  <p>${dcMd(d.p3[i])}</p>
  ${dcMock(F, L)}

  <h2>${esc(d.h4[i])}</h2>
  <p>${dcMd(d.p4[i])}</p>
  ${line(F.forced.input)}${line(F.forced.out)}
  <p>${esc(d.p4b[i])}</p>
  ${line(F.forcedOpt.input)}${line(F.forcedOpt.out)}
  <p>${dcMd(d.p4c[i])}</p>
  ${line({ default: F.dflt.rule })}${line(F.dflt.out)}

  <h2>${esc(d.h6[i])}</h2>
  <p>${dcMd(d.p6[i])}</p>
  ${F.layers.docs.map((x) => line(x)).join('')}
  <p>${dcMd(dcSub(d.p6b[i], { date: F.layers.date, list: F.layers.unitTotal }))}</p>
  <table><thead><tr>${d.th6[i].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${F.layers.lines.map((l) => `<tr><td>${esc(l.label ?? l.id)}</td><td>${l.amount}</td>${l.after.map((x) => `<td>${x}</td>`).join('')}<td>${l.coefficient}${l.from ? ` (${esc(d.layerName[l.from][i])})` : ''}</td><td>${l.sale}</td></tr>`).join('')}<tr><th>${esc(d.tot[i])}</th><th>${F.layers.unitTotal}</th>${F.layers.byLayer.map((x) => `<th>${x}</th>`).join('')}<th></th><th>${F.layers.saleTotal}</th></tr></tbody></table>
  <p>${esc(dcSub(d.p6c[i], { p2: F.layers.two.purchaseTotal, s2: F.layers.two.saleTotal }))}</p>
  <p>${esc(d.p6d[i])}</p>
  ${F.layers.restrictions.map((x) => line(x)).join('')}${line(F.layers.color)}
  <p>${esc(dcSub(d.p6e[i], { date: F.layers.refusalDate }))}</p>
  <pre>${esc(F.layers.refusal)}</pre>

  <h2>${esc(d.h5[i])}</h2>
  <p class="btns"><a class="btn btn-primary" href="${specBase}${anchors.s13}">${esc(d.s13[i])}</a> <a class="btn" href="${specBase}${anchors.s131}">${esc(d.s131[i])}</a> <a class="btn" href="${specBase}#133-restrictions">${esc(d.s133[i])}</a> <a class="btn" href="${specBase}#134-${L.code === 'fr' ? 'couches-de-conditions' : 'layers-of-conditions'}">${esc(d.s134[i])}</a> <a class="btn" href="${GH}/tree/main/conformance/0.1/valid/dealer-restrictions">${esc(d.fixture[i])}</a> <a class="btn" href="${GH}/tree/main/conformance/0.1/valid/conditions-layers">${esc(d.fixture2[i])}</a></p>
  <p><a href="${agrPath(L)}">${esc(d.agr[i])}</a></p>
  <p class="pmore"><a href="${L.base}/">← ${esc(d.back[i])}</a></p>
</main>
</body></html>
`;
}

// sitemap dates: a page keeps its date until its content changes (a rebuild must not move it), so the pages are read before they are written again
const fileOf = (route) => join(SITE, route, 'index.html');
const readPage = (route) => (existsSync(fileOf(route)) ? readFileSync(fileOf(route), 'utf8') : null);
const oldMap = existsSync(join(SITE, 'sitemap.xml')) ? readFileSync(join(SITE, 'sitemap.xml'), 'utf8') : '';
const BEFORE = new Map([...oldMap.matchAll(/<loc>https:\/\/[^/]+([^<]*\/)<\/loc><lastmod>([^<]+)/g)].map(([, route, date]) => [route, { date, html: readPage(route) }]));
mkdirSync(join(SITE, 'fr'), { recursive: true });
for (const L of [LANGS.en, LANGS.fr]) {
  rmSync(join(SITE, L.base.slice(1), PDIR[L.i]), { recursive: true, force: true }); // pages of removed products go away
  for (const s of CAROUSEL) {
    if (!s.slug) continue;
    const dir = join(SITE, prodPath(s, L));
    mkdirSync(dir, { recursive: true });
    const facts = await productFacts({ slide: s, L, ROOT, READER, t: (key) => t(key, L), esc, money, pretty });
    writeFileSync(join(dir, 'index.html'), withAnalytics(productPage(s, L, facts)));
  }
}
for (const L of [LANGS.en, LANGS.fr]) {
  const dir = join(SITE, agrPath(L));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), withAnalytics(agreementsPage(L)));
}
for (const L of [LANGS.en, LANGS.fr]) {
  const dir = join(SITE, dcPath(L));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), withAnalytics(withSizes(dealerConditionsPage(L), SITE)));
}
// documentation pages: specification 0.2, print (overview, gallery), function reference, guides (scripts/site/docs/)
const DOCS = await buildDocs({ SITE, ROOT, ORIGIN, GH, HEAD_ICONS, withAnalytics, LANGS });
writeFileSync(join(SITE, 'index.html'), withAnalytics(render(LANGS.en)));
writeFileSync(join(SITE, 'fr', 'index.html'), withAnalytics(render(LANGS.fr)));
writeFileSync(join(SITE, '404.html'), withAnalytics(notFound(LANGS.en, LANGS.fr)));
writeFileSync(join(SITE, 'fr', '404.html'), withAnalytics(notFound(LANGS.fr)));
// the hosted viewer is a copy of tools/viewer-html/dist/oqf-viewer-3d.html: add the measurement again after each copy
const hosted = join(SITE, 'viewer', 'index.html');
// one address for the viewer in search results: both copies point to /viewer/
const canon = (h) => h.replace(/<link rel="canonical"[^>]*>\n?/, '').replace('</title>', `</title>\n<link rel="canonical" href="${ORIGIN}/viewer/">`);
// the hosted copy is also a page people find and share: a telling title, a description, the sharing tags
const VIEWER_TITLE = 'Free price list viewer and configurator · OpenQuote Format';
const VIEWER_DESC = 'Open an OpenQuote Format price list in the browser, configure a product, see the price lines and a 3D preview. Free, no account, works offline.';
const share = (h) => {
  const out = h.replace(/<title>[^<]*<\/title>/, `<title>${VIEWER_TITLE}</title>`).replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${VIEWER_DESC}">`);
  // the tags of an earlier run go away first, so a change of the words above reaches them
  return out.replace(/<meta property="og:type"[\s\S]*?summary_large_image">\n/, '').replace(/<link rel="canonical"[^>]*>\n/, (link) => `${link}<meta property="og:type" content="website"><meta property="og:site_name" content="OpenQuote Format">
<meta property="og:title" content="${VIEWER_TITLE}"><meta property="og:description" content="${VIEWER_DESC}"><meta property="og:url" content="${ORIGIN}/viewer/">
<meta property="og:image" content="${ORIGIN}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
`);
};
if (existsSync(hosted)) writeFileSync(hosted, withAnalytics(share(canon(readFileSync(hosted, 'utf8')))));
const copy = join(SITE, 'viewer', 'oqf-viewer.html');
if (existsSync(copy)) writeFileSync(copy, canon(readFileSync(copy, 'utf8')));
// web app manifest (name and icons when the site is added to a home screen)
writeFileSync(join(SITE, 'site.webmanifest'), JSON.stringify({ name: 'OpenQuote Format', short_name: 'OQF', description: S.meta_desc[0], start_url: '/', scope: '/', display: 'browser',
  background_color: '#0c1a33', theme_color: '#0c1a33', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 2) + '\n');
// security.txt (RFC 9116): where to report a security problem; valid one year from the last renewal
mkdirSync(join(SITE, '.well-known'), { recursive: true });
// the date is renewed only when less than 180 days remain: a rebuild must not change the file every time
const secPath = join(SITE, '.well-known', 'security.txt');
const kept = existsSync(secPath) ? /^Expires: (.+)$/m.exec(readFileSync(secPath, 'utf8'))?.[1] : null;
const expires = kept && Date.parse(kept) - Date.now() > 180 * 864e5 ? kept : new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d+Z$/, 'Z');
writeFileSync(join(SITE, '.well-known', 'security.txt'), `Contact: https://github.com/openquoteformat/spec/security/advisories/new\nExpires: ${expires}\nPreferred-Languages: en, fr\nCanonical: ${ORIGIN}/.well-known/security.txt\n`);
// robots.txt and sitemap.xml (with the language versions of each page)
// AI assistants and their search crawlers are welcome: the format is meant to be read and reused. /llms.txt is their summary.
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'Applebot', 'Bingbot', 'DuckAssistBot', 'MistralAI-User', 'CCBot', 'meta-externalagent'];
writeFileSync(join(SITE, 'robots.txt'), `User-agent: *\nAllow: /\n\n${AI_BOTS.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\n\n# Summary for AI assistants: ${ORIGIN}/llms.txt\nSitemap: ${ORIGIN}/sitemap.xml\n`);
// French typography on every French page (no-break space before : ; ! ? and inside « »)
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { if (!/^(pdf|thumb|fn-media|assets)$/.test(n)) walk(p); continue; }
    if (!n.endsWith('.html')) continue;
    const src = readFileSync(p, 'utf8'), out = frenchTypography(src);
    if (out !== src) writeFileSync(p, out);
  }
})(join(SITE, 'fr'));
const today = new Date().toISOString().slice(0, 10);
const day = (route) => { const old = BEFORE.get(route); return old && old.html === readPage(route) ? old.date : today; };
const alt = `<xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/"/><xhtml:link rel="alternate" hreflang="fr" href="${ORIGIN}/fr/"/><xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/"/>`;
writeFileSync(join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${ORIGIN}/</loc><lastmod>${day('/')}</lastmod>${alt}</url>
  <url><loc>${ORIGIN}/fr/</loc><lastmod>${day('/fr/')}</lastmod>${alt}</url>
  ${[agrPath, dcPath].flatMap((pathOf) => [LANGS.en, LANGS.fr].map((L) => `<url><loc>${ORIGIN}${pathOf(L)}</loc><lastmod>${day(pathOf(L))}</lastmod>${[LANGS.en, LANGS.fr].map((M) => `<xhtml:link rel="alternate" hreflang="${M.code}" href="${ORIGIN}${pathOf(M)}"/>`).join('')}</url>`)).join('\n  ')}
  ${DOCS.pages.filter((p) => p.lang === 'en' && p.listed).map((p) => `<url><loc>${ORIGIN}${p.route}</loc><lastmod>${day(p.route)}</lastmod>${[LANGS.en, LANGS.fr].map((M) => `<xhtml:link rel="alternate" hreflang="${M.code}" href="${ORIGIN}${M.base}${p.route}"/>`).join('')}</url>\n  <url><loc>${ORIGIN}/fr${p.route}</loc><lastmod>${day('/fr' + p.route)}</lastmod>${[LANGS.en, LANGS.fr].map((M) => `<xhtml:link rel="alternate" hreflang="${M.code}" href="${ORIGIN}${M.base}${p.route}"/>`).join('')}</url>`).join('\n  ')}
  <url><loc>${ORIGIN}/viewer/</loc><lastmod>${day('/viewer/')}</lastmod></url>
${CAROUSEL.filter((s) => s.slug).flatMap((s) => [LANGS.en, LANGS.fr].map((L) => {
  const a = [LANGS.en, LANGS.fr].map((M) => `<xhtml:link rel="alternate" hreflang="${M.code}" href="${ORIGIN}${prodPath(s, M)}"/>`).join('');
  return `  <url><loc>${ORIGIN}${prodPath(s, L)}</loc><lastmod>${day(prodPath(s, L))}</lastmod>${a}<image:image><image:loc>${ORIGIN}${shareImg(s, L)}</image:loc></image:image></url>`;
})).join('\n')}
</urlset>
`);
console.log(`pages built: index.html, fr/index.html, 404.html, fr/404.html, robots.txt, sitemap.xml; docs: ${DOCS.pages.length} pages (${DOCS.functions} functions, ${DOCS.examples} examples, ${DOCS.guides} guides, ${DOCS.gallery} gallery PDFs, ${DOCS.factory} factory PDFs)`);
