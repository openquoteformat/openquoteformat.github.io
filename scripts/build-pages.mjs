// Builds the static pages from scripts/site/ (one template, the words in strings.mjs, excerpts in excerpts/):
//   node scripts/build-pages.mjs
// Writes index.html, 404.html (English) and fr/index.html, fr/404.html (French). The output is committed:
// the site stays plain static files. Run it again after editing anything in scripts/site/ or after make-gallery.mjs.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import S from './site/strings.mjs';

const SITE = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SRC = join(SITE, 'scripts', 'site');
const GH = 'https://github.com/openquoteformat/spec';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const LANGS = {
  en: { code: 'en', i: 0, base: '', og: 'en_US', ogAlt: 'fr_FR', ogSuffix: '', gs: '.md', shotSuffix: '', ex: 'showcase-en', exlang: 'en', vq: '' },
  fr: { code: 'fr', i: 1, base: '/fr', og: 'fr_FR', ogAlt: 'en_US', ogSuffix: '-fr', gs: '.md', shotSuffix: '-fr', ex: 'showcase-fr', exlang: 'fr', vq: '&amp;lang=fr' },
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
const FAMILIES = [ // [file, product id, string key]
  ['window', 'win_comfort', 'p_window'], ['entrance-door', 'door_premium', 'p_door'], ['garage-door', 'gd_comfort', 'p_garage'], ['roller-shutter', 'rs_comfort', 'p_shutter'],
  ['swing-shutter', 'sw_comfort', 'p_swing'], ['venetian-blind', 'vb_comfort', 'p_blind'], ['awning', 'aw_comfort', 'p_awning'], ['zip-screen', 'zs_comfort', 'p_zip'],
  ['insect-screen', 'is_comfort', 'p_insect'], ['pergola', 'pg_bio', 'p_pergola'], ['gate', 'gt_complete', 'p_gate'],
];
const gallery = (L) => FAMILIES.map(([f, id, k]) => {
  const ext = existsSync(join(SITE, 'assets/gallery', `${f}.png`)) ? 'png' : 'svg';
  const name = t(k, L);
  return `      <a class="pcard" href="/viewer/#example=${L.ex}&amp;product=${id}${L.vq}"><div class="pimg"><img src="/assets/gallery/${f}.${ext}" width="800" height="600" loading="lazy" decoding="async" alt=""></div><div class="meta"><h3>${name}</h3><code>${id}</code></div></a>`;
}).join('\n') + `\n      <a class="pcard" href="/viewer/#example=${L.ex}${L.vq}" style="background:var(--ink);color:var(--paper)"><div class="pimg" style="background:none;border-color:var(--paper);padding:20px;text-align:center"><span style="font:600 13px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--c-key)">${t('gal_all_k', L)}</span><b style="display:block;font-size:2.6rem;line-height:1;margin-top:8px">24</b></div><div class="meta"><h3>${t('gal_all', L)}</h3><code style="color:inherit;opacity:.8">showcase_${L.exlang}</code></div></a>`;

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
  { id: () => 'showcase-en', dir: 'showcase-en', tab: ['Showcase (EN)', 'Vitrine (EN)'], ex: 'ex-showcase', n: [24, 175, 93],
    h: ['The whole format on every product family', 'Tout le format, sur chaque famille de produits'],
    b: [['24 products: a simple and a complete one for each of the eleven families', 'quote'], ['Ranges two levels deep, shared blocks, RAL and fabric tables, grids with text axes and empty cells', ''], ['Every rule effect and combination, plural-aware messages, order stage, dealer and net lines', ''], ['Components, measures, eco lines per scheme and market, performances, certifications, visuals', ''], ['Three markets, texts inline in English and French, catalogues for German and Belgian French', '']].map((x) => x[0]),
    fb: ['24 produits : un simple et un complet pour chacune des onze familles', 'Gammes sur deux niveaux, blocs partagés, tables RAL et toiles, grilles à axes textuels et cases vides', 'Tous les effets de règles et leurs combinaisons, messages avec pluriel, stade commande, lignes revendeur et nettes', 'Composants, mesures, éco-contribution par éco-organisme et par marché, performances, certifications, visuels', 'Trois marchés, textes en ligne en anglais et en français, catalogues allemand et français de Belgique'] },
  { id: () => 'showcase-fr', dir: 'showcase-fr', tab: ['Showcase (FR)', 'Vitrine (FR)'], ex: 'ex-showcasefr', n: [24, 175, 93],
    h: ['The same tariff, written in French first', 'Le même tarif, écrit d’abord en français'],
    b: ['The same package with French as the primary language (defaultLanguage fr), as a French manufacturer would write it', 'English becomes the second inline language; catalogues for fr-BE and German stay', 'Shows that the format has no preferred language: labels, messages and descriptions are written once per language', 'Same 93 cases, same prices to the cent'],
    fb: ['Le même paquet avec le français pour langue principale (defaultLanguage fr), comme l’écrirait un fabricant français', 'L’anglais devient la seconde langue en ligne ; les catalogues fr-BE et allemand restent', 'Le format n’a pas de langue privilégiée : libellés, messages et descriptions s’écrivent une fois par langue', 'Les mêmes 93 cas, les mêmes prix au centime'] },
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
  { id: () => null, dir: 'bicycle', tab: ['Bicycle', 'Vélo'], ex: 'ex-bicycle', n: [4, 12, 4],
    h: ['Another trade: no width, no height', 'Un autre métier : ni largeur ni hauteur'],
    b: ['Three levels: bike, then wheel, then tyre', 'Several panniers in one component', 'A rule that reads two levels up', 'A component hidden by an option', 'Shows that nothing in the format is specific to joinery'],
    fb: ['Trois niveaux : vélo, roue, pneu', 'Plusieurs sacoches dans un même composant', 'Une règle qui lit deux niveaux au-dessus', 'Un composant masqué par une option', 'Montre que rien dans le format n’est propre à la menuiserie'],
    url: 'https://raw.githubusercontent.com/openquoteformat/spec/main/examples/bicycle/tariff.json' },
];
const examples = (L) => (L.code === 'fr' ? [EXAMPLES[1], EXAMPLES[0], ...EXAMPLES.slice(2)] : EXAMPLES).map((e) => {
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

// ---------- render ----------
const template = readFileSync(join(SRC, 'page.html'), 'utf8');
function render(L) {
  const blocks = { GALLERY: gallery(L), NEWS: news(L), FEATURES: features(L), EXAMPLES: examples(L) };
  return template
    .replace(/\{\{([A-Z]+)\}\}/g, (_, k) => blocks[k] ?? (() => { throw new Error(`block ${k}`); })())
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
mkdirSync(join(SITE, 'fr'), { recursive: true });
writeFileSync(join(SITE, 'index.html'), render(LANGS.en));
writeFileSync(join(SITE, 'fr', 'index.html'), render(LANGS.fr));
writeFileSync(join(SITE, '404.html'), notFound(LANGS.en));
writeFileSync(join(SITE, 'fr', '404.html'), notFound(LANGS.fr));
console.log('pages built: index.html, fr/index.html, 404.html, fr/404.html');
