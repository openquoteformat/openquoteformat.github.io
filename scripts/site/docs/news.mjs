// The news page, its Atom feed and the "latest news" section of the home page, English and French. The words of the entries are
// in ../news-items.mjs. Nothing is loaded from the social networks: they are plain links. An entry appears once its date has come,
// on the day of the build (OQF_NEWS_DATE=YYYY-MM-DD simulates another day), so the site must be built again to show it.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ITEMS, { READY } from '../news-items.mjs';
import { ctx, esc, escText, page, emit, withSizes } from './common.mjs';
import { frenchTypography } from './typo.mjs';

export const ROUTE = '/news/';
const T = {
  title: ['News', 'Actualités'],
  desc: ['News of OpenQuote Format, the open format for price lists of made-to-measure products: drafts, pages, tools and examples.',
    'Les nouvelles d’OpenQuote Format, le format ouvert pour les tarifs de produits sur mesure : brouillons, pages, outils et exemples.'],
  lead: ['What is new in the project. Examples, suppliers and prices are fictitious, and the format may still change before 1.0.',
    'Ce qui est nouveau dans le projet. Les exemples, fournisseurs et prix sont fictifs, et le format peut encore changer avant la 1.0.'],
  follow: ['Follow the project:', 'Suivre le projet :'],
  feed: ['Atom feed', 'Flux Atom'],
  feedTitle: ['OpenQuote Format news', 'Actualités OpenQuote Format'],
  latest: ['Latest news', 'Les dernières nouvelles'],
  all: ['All news', 'Toutes les actualités'],
};
const SOCIAL = [['Mastodon', 'https://mastodon.social/@openquoteformat'], ['Bluesky', 'https://bsky.app/profile/openquoteformat.org'], ['X', 'https://x.com/openquoteformat']];

function published() {
  const today = process.env.OQF_NEWS_DATE || new Date().toLocaleDateString('en-CA'); // local date, YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error(`OQF_NEWS_DATE must be YYYY-MM-DD: ${today}`);
  return ITEMS.filter((e) => e.date <= today && (!e.waitFor || READY.includes(e.waitFor)))
    .sort((a, b) => b.date.localeCompare(a.date)); // same day: the order of the file
}

const day = (d, L) => new Intl.DateTimeFormat(L.code === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(`${d}T00:00:00Z`)).replace(/^1 /, L.code === 'fr' ? '1er ' : '1 ');
const image = (e, L) => (e.image ? e.image[L.i] : `/assets/news/${e.id}-${L.code}.webp`);
const img = (e, L, lazy) => `<img src="${image(e, L)}" alt="${esc(e.alt[L.i])}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
const paragraphs = (e, L) => e.text[L.i].map((p) => `<p>${escText(p).replace(/\n/g, '<br>')}</p>`).join('');
const feedPath = (L) => `${L.base}${ROUTE}feed.xml`;

/** The three latest entries, in the style of the home page. */
export function latestNews(L) {
  const list = published().slice(0, 3);
  if (!list.length) return '';
  const cards = list.map((e) => `      <article class="nw">${img(e, L, true)}<div class="txt"><time datetime="${e.date}">${esc(day(e.date, L))}</time><h3><a href="${L.base}${ROUTE}#${e.id}">${esc(e.title[L.i])}</a></h3></div></article>`).join('\n');
  return `<section id="latest">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">${esc(T.title[L.i])}</p>
      <h2>${esc(T.latest[L.i])}</h2>
    </div>
    <div class="latest">
${cards}
    </div>
    <div class="btns"><a class="btn" href="${L.base}${ROUTE}">${esc(T.all[L.i])}</a></div>
  </div>
</section>`;
}

function feed(L, list) {
  const { ORIGIN } = ctx, i = L.i, url = `${ORIGIN}${L.base}${ROUTE}`;
  const fr = (s) => (L.code === 'fr' ? frenchTypography(s) : s);
  const stamp = (d) => `${d}T00:00:00Z`;
  const entry = (e) => {
    const html = withSizes(`<p><img src="${image(e, L)}" alt="${esc(e.alt[i])}"></p>${paragraphs(e, L)}<p><a href="${esc(e.link[i])}">${esc(e.more[i])}</a></p>`)
      .replace(/(src|href)="\//g, `$1="${ORIGIN}/`);
    return `<entry><id>${url}#${e.id}</id><title>${escText(fr(e.title[i]))}</title><link rel="alternate" type="text/html" href="${url}#${e.id}"/><published>${stamp(e.date)}</published><updated>${stamp(e.date)}</updated><content type="html">${escText(fr(html))}</content></entry>`;
  };
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${L.code}">
<id>${url}</id>
<title>${escText(T.feedTitle[i])}</title>
<subtitle>${escText(fr(T.desc[i]))}</subtitle>
<link rel="self" type="application/atom+xml" href="${ORIGIN}${feedPath(L)}"/>
<link rel="alternate" type="text/html" href="${url}"/>
<updated>${stamp(list[0]?.date ?? ITEMS.map((e) => e.date).sort()[0])}</updated>
<author><name>OpenQuote Format</name><uri>${ORIGIN}/</uri></author>
<icon>${ORIGIN}/favicon-48.png</icon>
${list.map(entry).join('\n')}
</feed>
`;
}

export function buildNews() {
  const list = published();
  for (const L of Object.values(ctx.LANGS)) {
    const i = L.i, url = `${ctx.ORIGIN}${L.base}${ROUTE}`;
    const follow = [...SOCIAL.map(([n, u]) => `<a rel="me" href="${u}">${n}</a>`), `<a href="${feedPath(L)}">${esc(T.feed[i])}</a>`].join(' · ');
    const entry = (e, n) => `<li id="${e.id}"><div class="head"><time datetime="${e.date}">${esc(day(e.date, L))}</time><h2>${esc(e.title[i])}</h2></div>${img(e, L, n > 0)}<div class="txt">${paragraphs(e, L)}<p><a class="more" href="${esc(e.link[i])}">${esc(e.more[i])} →</a></p></div></li>`;
    const main = `<h1>${esc(T.title[i])}</h1><p class="lead2">${esc(T.lead[i])}</p>
<p class="meta-line">${esc(T.follow[i])} ${follow}</p>
<ol class="newslist">
${list.map(entry).join('\n')}
</ol>`;
    emit(L, ROUTE, page({ L, route: ROUTE, title: T.title[i], desc: T.desc[i], main, kind: 'website', crumbs: [],
      head: `<link rel="alternate" type="application/atom+xml" title="${esc(T.feedTitle[i])}" href="${feedPath(L)}">`,
      ldPage: { '@type': 'CollectionPage', mainEntity: { '@type': 'ItemList', itemListOrder: 'https://schema.org/ItemListOrderDescending', numberOfItems: list.length,
        itemListElement: list.map((e, n) => ({ '@type': 'ListItem', position: n + 1, url: `${url}#${e.id}`, name: e.title[i] })) } } }));
    writeFileSync(join(ctx.SITE, feedPath(L).slice(1)), feed(L, list));
  }
}
