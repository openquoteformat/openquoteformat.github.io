// Shared by the documentation page builders: the page shell (head, header with the main navigation, language switch,
// footer), the words of these pages (English | French) and the way a page is written to disk.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ctx = {}; // filled by init(): SITE, ROOT, ORIGIN, GH, HEAD_ICONS, withAnalytics, LANGS
export const init = (c) => Object.assign(ctx, c);
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** The plain text of a rendered HTML heading: no tag, no entity (the page shell escapes it again). */
export const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/** Gives every image of the site its width and height (read in the file), so that the page does not move while it loads. */
export const withSizes = (html, site = ctx.SITE) => html.replace(/<img\b[^>]*\ssrc="(\/[^"]+)"[^>]*>/g, (tag, src) => {
  if (/\swidth=/.test(tag) && /\sheight=/.test(tag)) return tag;
  const b = readFileSync(join(site, src));
  let w0, h0;
  if (src.endsWith('.svg')) [, w0, h0] = /<svg[^>]*\swidth="(\d+)"\sheight="(\d+)"/.exec(b.toString('utf8')) ?? [];
  else if (src.endsWith('.png')) [w0, h0] = [b.readUInt32BE(16), b.readUInt32BE(20)];
  else if (b.toString('latin1', 12, 16) === 'VP8 ') [w0, h0] = [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (!w0 || !h0) throw new Error(`no size found in ${src}`);
  return tag.replace(/\swidth="[^"]*"/, '').replace('<img', `<img width="${w0}" height="${h0}"`);
});

// ---------- words ----------
export const W = {
  nav_spec: ['Specification', 'Spécification'], nav_print: ['Print', 'Impression'], nav_factory: ['Factory', 'Usine'], nav_functions: ['Functions', 'Fonctions'],
  nav_guides: ['Guides', 'Guides'], nav_viewer: ['Viewer', 'Visualiseur'], nav_label: ['Main', 'Principale'], lang_label: ['Language', 'Langue'],
  skip: ['Skip to content', 'Aller au contenu'],
  crumb_home: ['Home', 'Accueil'],
  foot_status: ['Current version: 0.2. Newest draft: 0.4. Everything shown is an example: fictitious suppliers, fictitious prices.', 'Version courante : 0.2. Dernier brouillon : 0.4. Tout ce qui est montré est un exemple : fournisseurs et prix fictifs.'],
  foot_spec: ['Specification and examples under', 'Spécification et exemples sous licence'],
  foot_code: ['Reader, viewer and print tools: free software (AGPL-3.0), commercial licence available.', 'Lecteur, visualiseur et outils d’impression : logiciels libres (AGPL-3.0), licence commerciale possible.'],
  foot_contact: ['Contact', 'Contact'],
  foot_for: ['For:', 'Pour les :'], foot_manu: ['manufacturers', 'fabricants'], foot_deal: ['dealers', 'revendeurs'], foot_soft: ['software vendors', 'éditeurs de logiciels'],
  foot_news: ['News', 'Actualités'],
  toc: ['On this page', 'Sur cette page'], parts: ['Parts', 'Parties'],
  prev: ['Previous', 'Précédent'], next: ['Next', 'Suivant'],
  v_current: ['0.2 · current working draft', '0.2 · brouillon de travail courant'],
  v_prev: ['Previous version: 0.1 on GitHub', 'Version précédente : 0.1 sur GitHub'],
  v_changes: ['Changes from 0.1', 'Changements depuis la 0.1'],
  v_pdf: ['Download as PDF', 'Télécharger en PDF'],
  v_normative: ['The English text is normative; the French text is its mirror.', 'Le texte anglais fait foi ; le texte français en est le miroir.'],
  source_gh: ['Source on GitHub', 'Source sur GitHub'],
};
export const w = (k, L) => { const v = W[k]; if (!v) throw new Error(`missing docs word ${k}`); return v[L.i]; };

const NAV = [['spec', '/specification/'], ['print', '/print/'], ['factory', '/factory/'], ['functions', '/functions/'], ['guides', '/guides/'], ['viewer', '/viewer/']];

/** The links of the main navigation (the wide menu, and the second line shown on small screens). */
export const navLinks = (L, current, sep = '') => NAV.map(([k, r]) => `<a href="${k === 'viewer' ? '/viewer/' : L.base + r}"${current === k ? ' aria-current="page"' : ''}>${esc(w('nav_' + k, L))}</a>`).join(sep);

/** Structured data of one page of the specification. `date`: first publication of that version. */
export const techArticle = (L, { route, headline, desc, version, date }) => {
  const { ORIGIN } = ctx, url = `${ORIGIN}${L.base}${route}`;
  return { '@type': 'TechArticle', '@id': `${url}#article`, url, mainEntityOfPage: url, headline, description: desc, inLanguage: L.code, version, datePublished: date,
    image: `${ORIGIN}/og${L.ogSuffix}.png`, license: 'https://creativecommons.org/licenses/by/4.0/',
    author: { '@type': 'Organization', '@id': `${ORIGIN}/#org`, name: 'OpenQuote Format', url: `${ORIGIN}/` }, publisher: { '@id': `${ORIGIN}/#org` }, isPartOf: { '@id': `${ORIGIN}/#spec` } };
};

/** The two routes of a page: its English route, written once; the French one is /fr + route. */
export const urlOf = (L, route) => `${L.base}${route}`;

/**
 * A full page. `route` is the English route ('/specification/0.2/part-3/'); the French page lives at '/fr' + route.
 * @param {object} o  L, route, title, desc, nav ('spec'|'print'|…), main (HTML of the content), toc (HTML of the side column), banner (HTML),
 *                    wide (no side column), altMap (heading id of this page -> id on the other language page), ld (extra JSON-LD nodes),
 *                    head (extra tags), og (image path), scripts ([src]), kind ('article'|'website'), noindex,
 *                    canonical (address of the page this one repeats: no language versions are announced then)
 */
export function page(o) {
  const { L, route } = o, { ORIGIN } = ctx;
  const O = ctx.LANGS[L.code === 'en' ? 'fr' : 'en'];
  const url = `${ORIGIN}${urlOf(L, route)}`, urlEn = `${ORIGIN}${route}`, urlFr = `${ORIGIN}/fr${route}`;
  const og = o.og ?? `/og${L.ogSuffix}.png`;
  const t = o.title.includes('OpenQuote Format') ? o.title : `${o.title} · OpenQuote Format`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: t, description: o.desc, inLanguage: L.code, isPartOf: { '@id': `${ORIGIN}/#site` }, ...(o.ldPage ?? {}) },
    { '@type': 'BreadcrumbList', itemListElement: [{ name: 'OpenQuote Format', item: `${ORIGIN}${L.base}/` }, ...(o.crumbs ?? []).map((c) => ({ name: c[0], item: `${ORIGIN}${c[1]}` })), { name: o.h1 ?? o.title, item: url }]
      .map((x, n) => ({ '@type': 'ListItem', position: n + 1, ...x })) }, ...(o.ld ?? []) ] };
  const switcher = (code, label, title) => {
    const target = code === 'en' ? route : '/fr' + route;
    if (code === L.code) return `<span aria-current="true" lang="${code}">${label}</span>`;
    const alt = o.altMap ? ` data-altmap='${esc(JSON.stringify(o.altMap)).replace(/&quot;/g, '"').replace(/'/g, '&#39;')}'` : '';
    return `<a href="${target}" hreflang="${code}" lang="${code}" data-lang="${code}" title="${title}"${alt}>${label}</a>`;
  };
  const html = `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${o.canonical ?? url}">
${o.canonical ? '' : `<link rel="alternate" hreflang="${L.code}" href="${url}"><link rel="alternate" hreflang="${O.code}" href="${ORIGIN}${urlOf(O, route)}"><link rel="alternate" hreflang="x-default" href="${urlEn}">
`}<meta property="og:type" content="${o.kind ?? 'article'}"><meta property="og:site_name" content="OpenQuote Format"><meta property="og:locale" content="${L.og}">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${o.canonical ?? url}">
<meta property="og:image" content="${ORIGIN}${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="${o.noindex ? 'noindex' : 'index,follow,max-image-preview:large'}">
${ctx.HEAD_ICONS}${o.head ? `\n${o.head}` : ''}
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/docs.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">${esc(w('skip', L))}</a>
<header class="top docs-top"><div class="wrap">
  <a class="brand" href="${L.base}/"><img src="/favicon.svg" alt="OpenQuote Format" width="28" height="28">OpenQuote Format</a>
  <nav class="main" aria-label="${esc(w('nav_label', L))}">
      ${navLinks(L, o.nav, '\n      ')}
      <a class="gh" href="https://github.com/openquoteformat">GitHub</a>
      <span class="lang" role="group" aria-label="${esc(w('lang_label', L))}">${switcher('en', 'EN', 'English')}${switcher('fr', 'FR', 'Français')}</span>
  </nav>
</div><div class="mnav"><div class="wrap">${navLinks(L, o.nav)}</div></div></header>
${o.banner ?? ''}
<main class="wrap docs${o.toc ? '' : ' wide'}" id="main">
${o.toc ? `<aside class="toc" aria-label="${esc(w('toc', L))}"><details open><summary>${esc(w('toc', L))}</summary>${o.toc}</details></aside>` : ''}
<article class="doc">
${o.main}
</article>
</main>
<footer class="docs-foot"><div class="wrap">
  <div><b style="color:var(--ink)">OpenQuote Format</b><br>${esc(w('foot_status', L))}</div>
  <ul>
    <li>${esc(w('foot_spec', L))} <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></li>
    <li>${esc(w('foot_code', L))}</li>
    <li>${esc(w('foot_for', L))} <a href="${L.base}/for/manufacturers/">${esc(w('foot_manu', L))}</a> · <a href="${L.base}/for/dealers/">${esc(w('foot_deal', L))}</a> · <a href="${L.base}/for/software-vendors/">${esc(w('foot_soft', L))}</a></li>
    <li><a href="${L.base}/news/">${esc(w('foot_news', L))}</a></li>
    <li><a href="https://github.com/openquoteformat">GitHub</a></li>
    <li><a href="mailto:openquoteformat@gmail.com">${esc(w('foot_contact', L))}</a></li>
  </ul>
</div></footer>
${(o.scripts ?? []).concat(['/docs.js']).map((s) => `<script src="${s}" defer></script>`).join('\n')}
</body></html>
`;
  return html;
}

/** Writes a page at SITE/<base><route>index.html (with the audience measurement, like every hosted page). `listed`: in the sitemap. */
export function emit(L, route, html, listed = true) {
  const dir = join(ctx.SITE, L.base.slice(1), route);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), ctx.withAnalytics(withSizes(html)));
  ctx.pages.push({ route, lang: L.code, listed });
}
