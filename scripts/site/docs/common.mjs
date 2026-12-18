// Shared by the documentation page builders: the page shell (head, header with the main navigation, language switch,
// footer), the words of these pages (English | French) and the way a page is written to disk.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ctx = {}; // filled by init(): SITE, ROOT, ORIGIN, GH, HEAD_ICONS, withAnalytics, LANGS
export const init = (c) => Object.assign(ctx, c);
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- words ----------
export const W = {
  nav_spec: ['Specification', 'Spécification'], nav_print: ['Print', 'Impression'], nav_factory: ['Factory', 'Usine'], nav_functions: ['Functions', 'Fonctions'],
  nav_guides: ['Guides', 'Guides'], nav_viewer: ['Viewer', 'Visualiseur'], nav_label: ['Main', 'Principale'], lang_label: ['Language', 'Langue'],
  skip: ['Skip to content', 'Aller au contenu'],
  crumb_home: ['Home', 'Accueil'],
  foot_status: ['Working draft 0.2. Everything shown is an example: fictitious suppliers, fictitious prices.', 'Brouillon de travail 0.2. Tout ce qui est montré est un exemple : fournisseurs et prix fictifs.'],
  foot_spec: ['Specification and examples under', 'Spécification et exemples sous licence'],
  foot_code: ['Reader, viewer and print tools: free software (AGPL-3.0), commercial licence available.', 'Lecteur, visualiseur et outils d’impression : logiciels libres (AGPL-3.0), licence commerciale possible.'],
  foot_contact: ['Contact', 'Contact'],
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

/** The two routes of a page: its English route, written once; the French one is /fr + route. */
export const urlOf = (L, route) => `${L.base}${route}`;

/**
 * A full page. `route` is the English route ('/specification/0.2/part-3/'); the French page lives at '/fr' + route.
 * @param {object} o  L, route, title, desc, nav ('spec'|'print'|…), main (HTML of the content), toc (HTML of the side column), banner (HTML),
 *                    wide (no side column), altMap (heading id of this page -> id on the other language page), ld (extra JSON-LD nodes),
 *                    og (image path), scripts ([src]), kind ('article'|'website'), noindex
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
  const navLinks = NAV.map(([k, r]) => {
    const href = k === 'viewer' ? '/viewer/' : `${L.base}${r}`;
    return `<a href="${href}"${o.nav === k ? ' aria-current="page"' : ''}>${esc(w('nav_' + k, L))}</a>`;
  }).join('\n      ');
  const mnav = NAV.map(([k, r]) => `<a href="${k === 'viewer' ? '/viewer/' : L.base + r}"${o.nav === k ? ' aria-current="page"' : ''}>${esc(w('nav_' + k, L))}</a>`).join('');
  const html = `<!doctype html>
<html lang="${L.code}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="${L.code}" href="${url}"><link rel="alternate" hreflang="${O.code}" href="${ORIGIN}${urlOf(O, route)}"><link rel="alternate" hreflang="x-default" href="${urlEn}">
<meta property="og:type" content="${o.kind ?? 'article'}"><meta property="og:site_name" content="OpenQuote Format"><meta property="og:locale" content="${L.og}">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="${o.noindex ? 'noindex' : 'index,follow,max-image-preview:large'}">
${ctx.HEAD_ICONS}
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/docs.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">${esc(w('skip', L))}</a>
<header class="top docs-top"><div class="wrap">
  <a class="brand" href="${L.base}/"><img src="/favicon.svg" alt="OpenQuote Format" width="28" height="28">OpenQuote Format</a>
  <nav class="main" aria-label="${esc(w('nav_label', L))}">
      ${navLinks}
      <a class="gh" href="https://github.com/openquoteformat">GitHub</a>
      <span class="lang" role="group" aria-label="${esc(w('lang_label', L))}">${switcher('en', 'EN', 'English')}${switcher('fr', 'FR', 'Français')}</span>
  </nav>
</div><div class="mnav"><div class="wrap">${mnav}</div></div></header>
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
    <li><a href="https://github.com/openquoteformat">GitHub</a></li>
    <li><a href="mailto:openquoteformat@gmail.com">${esc(w('foot_contact', L))}</a></li>
  </ul>
</div></footer>
${(o.scripts ?? []).concat(['/docs.js']).map((s) => `<script src="${s}" defer></script>`).join('\n')}
</body></html>
`;
  return html;
}

/** Writes a page at SITE/<base><route>index.html (with the audience measurement, like every hosted page). */
export function emit(L, route, html) {
  const dir = join(ctx.SITE, L.base.slice(1), route);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), ctx.withAnalytics(html));
  ctx.pages.push({ route, lang: L.code });
}
