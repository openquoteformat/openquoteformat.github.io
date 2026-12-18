// Guides: the Markdown guides of the specification repository (spec/guides), English and French, as site pages.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, esc, page, emit, w } from './common.mjs';
import { loadMarkdownIt, renderMarkdown } from './markdown.mjs';
import { GUIDES, makeRoute } from './routes.mjs';

const T = {
  h1: ['Guides', 'Guides'],
  desc: ['Guides for OpenQuote Format: the format in brief, writing and converting tariffs, implementing a reader, printing a tariff, writing a print model, implementing a print renderer.', 'Guides pour OpenQuote Format : le format en bref, écrire et convertir des tarifs, écrire un lecteur, imprimer un tarif, écrire un modèle d’impression, écrire un moteur de rendu.'],
  lead: ['Not normative: routes through the specification for people who build with it.', 'Non normatifs : des chemins à travers la spécification pour celles et ceux qui construisent avec.'],
  g_print: ['Print (optional module, 0.2)', 'Impression (module facultatif, 0.2)'], g_factory: ['Factory (optional module, 0.3 working draft)', 'Usine (module facultatif, brouillon 0.3)'], g_core: ['The format and the readers', 'Le format et les lecteurs'],
  new: ['new in 0.2', 'nouveau en 0.2'], on_gh: ['Source on GitHub', 'Source sur GitHub'], all: ['All guides', 'Tous les guides'],
};
const t = (k, L) => T[k][L.i];
const SETS = [['g_print', ['print-your-tariff', 'write-a-print-model', 'implementing-a-print-renderer']], ['g_factory', ['order-forms']], ['g_core', ['overview', 'implementing-a-reader', 'converting-existing-tariffs', 'ai-assisted-authoring', 'ai-brief']]];
const lead = (html) => { const m = /<p>([\s\S]*?)<\/p>/.exec(html.replace(/<h1[\s\S]*?<\/h1>/, '').replace(/<blockquote>[\s\S]*?<\/blockquote>/g, '').replace(/<pre>[\s\S]*?<\/pre>/g, '')); const x = (m?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'); return x.length > 230 ? x.slice(0, 227) + '…' : x; };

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
    rendered[`${L.code}/${g}`] = { ...r, title: /<h1[^>]*>(.*?)<\/h1>/s.exec(r.html)?.[1].replace(/<[^>]+>/g, '') ?? g };
  }
  for (const L of Object.values(LANGS)) {
    const O = LANGS[L.code === 'en' ? 'fr' : 'en'];
    for (const g of GUIDES) {
      const r = rendered[`${L.code}/${g}`], o = rendered[`${O.code}/${g}`];
      if (!r || !o) continue;
      const altMap = r.toc.length === o.toc.length ? Object.fromEntries(r.toc.map((h, n) => [h.id, o.toc[n].id])) : {};
      const toc = `<nav class="parts"><a href="${L.base}/guides/">${esc(t('all', L))}</a></nav><ul>${r.toc.filter((h) => h.level === 2).map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ul>`;
      const main = r.html.replace('</h1>', `</h1>\n<p class="meta-line"><a href="${GH}/blob/main/guides/${g}${L.code === 'fr' ? '.fr' : ''}.md">${esc(t('on_gh', L))}</a></p>`);
      emit(L, `/guides/${g}/`, page({ L, route: `/guides/${g}/`, nav: 'guides', title: r.title, h1: r.title, desc: lead(r.html) || r.title, toc, main, altMap, crumbs: [[t('h1', L), `${L.base}/guides/`]] }));
    }
    const sets = SETS.map(([k, list]) => `<h2>${esc(t(k, L))}</h2><ul class="cards2">${list.map((g) => { const r = rendered[`${L.code}/${g}`]; return r ? `<li><h3><a href="${L.base}/guides/${g}/">${esc(r.title)}</a></h3><p>${esc(lead(r.html))}</p></li>` : ''; }).join('')}</ul>`).join('');
    emit(L, '/guides/', page({ L, route: '/guides/', nav: 'guides', title: t('h1', L), h1: t('h1', L), desc: t('desc', L), kind: 'website', main: `<h1>${esc(t('h1', L))}</h1><p class="lead2">${esc(t('lead', L))}</p>${sets}` }));
  }
  return { problems, guides: GUIDES.length };
}
