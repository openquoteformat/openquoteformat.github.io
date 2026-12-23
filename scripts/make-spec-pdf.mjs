// The specification as a PDF, English and French, made with the print tool of this project (`oqf print pdf`, Chrome engine):
//   node scripts/make-spec-pdf.mjs [en|fr ...]
// The Markdown parts of spec/spec/0.4 are rendered to ONE HTML document (cover, contents with page numbers, the parts, the annex),
// styled with scripts/site/spec-pdf.css (running footer "page n / N", fonts embedded from the examples of the spec repository),
// then printed by `oqf print pdf`, which makes two passes to write the page numbers of the contents.
// Output (published): specification/0.4/pdf/openquote-format-0.4-<lang>.pdf
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { loadMarkdownIt, renderMarkdown } from './site/docs/markdown.mjs';
import { SPEC_PARTS_04 as SPEC_PARTS, makeRoute } from './site/docs/routes.mjs';
import { setPdfMeta } from './site/pdf-meta.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(process.env.OQF_ROOT ?? join(SITE, '..'));
const specRoot = join(ROOT, 'spec'), v04 = join(specRoot, 'spec', '0.4');
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['en', 'fr'];
const MarkdownIt = loadMarkdownIt(ROOT);
const siteRoute = makeRoute(specRoot);
// heading texts from the Markdown renderer are already HTML-escaped: decode before escaping again
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const W = {
  en: { title: 'OpenQuote Format 0.4', sub: 'Specification', status: 'Working draft', lang: 'English text, normative', contents: 'Contents', foot: 'OpenQuote Format 0.4 · working draft', page: 'Page', date: 'Built', lic: 'Specification under CC BY 4.0. Suppliers, brands and prices in the examples are fictitious.', made: 'This PDF was made from the Markdown sources of the specification with the print tool of the project (oqf print pdf).', site: 'openquoteformat.org', locale: 'en-GB' },
  fr: { title: 'OpenQuote Format 0.4', sub: 'Spécification', status: 'Brouillon de travail', lang: 'Texte français, miroir du texte anglais normatif', contents: 'Sommaire', foot: 'OpenQuote Format 0.4 · brouillon de travail', page: 'Page', date: 'Fabriqué le', lic: 'Spécification sous licence CC BY 4.0. Les fournisseurs, marques et prix des exemples sont fictifs.', made: 'Ce PDF a été fabriqué à partir des sources Markdown de la spécification avec l’outil d’impression du projet (oqf print pdf).', site: 'openquoteformat.org', locale: 'fr-FR' },
};

for (const lang of langs) {
  const w = W[lang];
  const work = join(tmpdir(), `oqf-spec-pdf-${lang}`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(join(work, 'fonts'), { recursive: true });
  mkdirSync(join(work, 'assets'), { recursive: true });
  const fontDir = join(specRoot, 'examples/showcase/print/fonts');
  for (const f of ['inter-latin-400-normal.woff2', 'inter-latin-600-normal.woff2', 'inter-latin-700-normal.woff2', 'Lora-Regular.woff2', 'Lora-Bold.woff2', 'Lora-Italic.woff2', 'DMMono-Regular.woff2']) copyFileSync(join(fontDir, f), join(work, 'fonts', f));
  const used = new Set();
  const parts = SPEC_PARTS.map((p) => {
    const file = join(v04, lang, lang === 'en' ? p.en : p.fr);
    const r = renderMarkdown(readFileSync(file, 'utf8'), { MarkdownIt, file, repoRoot: specRoot, route: siteRoute, ghBase: 'https://github.com/openquoteformat/spec', tocLevels: [2] });
    // ids are unique in the whole document: prefix them with the part, and point the links of every part at the right one
    let html = r.html
      .replace(/\bid="([^"]+)"/g, (m, id) => `id="${p.key}-${id}"`)
      .replace(/<a class="anchor"[^>]*>#<\/a>/g, '')
      .replace(/href="#([^"]+)"/g, (m, id) => `href="#${p.key}-${id}"`);
    html = html.replace(/<h1 id="[^"]*">/, `<h1 id="${p.key}">`);
    const toc = r.toc.map((h) => ({ ...h, id: `${p.key}-${h.id}` }));
    const title = /<h1[^>]*>(.*?)<\/h1>/s.exec(html)[1].replace(/<[^>]+>/g, '');
    return { p, html, toc, title };
  });
  const keys = new Set(SPEC_PARTS.map((p) => p.key));
  const prefix = lang === 'fr' ? '/fr' : '';
  const link = (html) => html
    // links to another part of the specification: inside the document
    .replace(/href="(?:\/fr)?\/specification\/0\.4\/([\w-]+)\/(?:#([^"]*))?"/g, (m, key, id) => (keys.has(key) ? `href="#${key}${id ? '-' + id : ''}"` : m))
    // figures: copied next to the HTML
    .replace(/src="\/specification\/0\.4\/assets\/([^"]+)"/g, (m, f) => {
      const src = join(v04, 'assets', f.replace(/-fr\.(svg|png)$/, '.fr.$1'));
      copyFileSync(src, join(work, 'assets', f)); used.add(f); return `src="assets/${f}"`;
    })
    // any other site route becomes a full address
    .replace(/href="(\/(?:fr\/)?(?:guides|print|functions|specification|factory|news)[^"]*)"/g, (m, h) => `href="https://openquoteformat.org${h}"`)
    .replace(/ loading="lazy"/g, '');
  const body = parts.map((x) => `<section class="part" id="part-${x.p.key}">\n${link(x.html)}\n</section>`).join('\n');
  const contents = parts.map((x) => `<li class="t1"><a href="#${x.p.key}">${esc(unesc(x.title).replace(/^OpenQuote Format 0\.4\s*[—:-]\s*/, ''))}</a><span class="pg"></span></li>\n${x.toc.map((h) => `<li class="t2"><a href="#${h.id}">${esc(unesc(h.text).replace(/`/g, ''))}</a><span class="pg"></span></li>`).join('\n')}`).join('\n');
  const day = new Date().toLocaleDateString(w.locale, { year: 'numeric', month: 'long', day: 'numeric' });
  const html = `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><title>${esc(w.title)}: ${esc(w.sub)}</title>
<link rel="stylesheet" href="spec-pdf.css">
<style>@page{@bottom-left{content:"${w.foot}"}@bottom-right{content:"${w.page} " counter(page) " / " counter(pages)}}@page:first{@bottom-left{content:none}@bottom-right{content:none}}</style></head>
<body>
<section class="cover">
  <div class="mark"><svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><rect width="64" height="64" rx="12" fill="#0c1a33"/><path d="M32 12l18 10v20L32 52 14 42V22z" fill="none" stroke="#8fb4ff" stroke-width="3"/><path d="M14 22l18 10 18-10M32 32v20" fill="none" stroke="#8fb4ff" stroke-width="3"/></svg><span>OpenQuote Format</span></div>
  <div class="ttl"><p class="k">${esc(w.sub)}</p><h1>${esc(w.title)}</h1><p class="s">${esc(w.status)}</p></div>
  <div class="foot"><p>${esc(w.lang)}</p><p>${esc(w.lic)}</p><p>${esc(w.made)}</p><p>${esc(w.date)} ${esc(day)} · ${esc(w.site)}</p></div>
</section>
<section class="contents"><h1 class="ct">${esc(w.contents)}</h1><ol class="toc">${contents}</ol></section>
${body}
</body></html>`;
  copyFileSync(join(SITE, 'scripts/site/spec-pdf.css'), join(work, 'spec-pdf.css'));
  writeFileSync(join(work, 'index.html'), html);
  const out = join(SITE, 'specification/0.4/pdf', `openquote-format-0.4-${lang}.pdf`);
  mkdirSync(dirname(out), { recursive: true });
  // the print tool of the project, through the `oqf` command of the reader
  execFileSync('node', [join(ROOT, 'tools/reader/bin/oqf.js'), 'print', 'pdf', join(work, 'index.html'), '--out', out], { stdio: 'inherit' });
  // document properties (the PDF engine leaves them empty)
  await setPdfMeta(out, {
    title: lang === 'fr' ? 'OpenQuote Format 0.4 : spécification (brouillon de travail)' : 'OpenQuote Format 0.4: Specification (working draft)',
    author: 'OpenQuote Format',
    subject: lang === 'fr' ? 'Spécification du format ouvert de tarifs de produits configurables : noyau, commande, modules impression, usine et édition du revendeur, référence des fonctions.' : 'Specification of the open format for configurable product price lists: core, order, print, factory and dealer edition modules, function reference.',
    keywords: 'OpenQuote Format, OQF, price list, tarif, specification, spécification, 0.4', language: lang, creator: 'OpenQuote Format print tool (oqf print pdf)',
  });
  console.log(`${lang}: ${(statSync(out).size / 1e6).toFixed(2)} MB`);
}
