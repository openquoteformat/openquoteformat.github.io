// Markdown to HTML for the documentation pages (specification, guides): markdown-it (a build dependency, taken from
// tools/print, which already uses it), GitHub-style heading ids (the cross-references of the specification rely on them),
// a table of contents, and the rewriting of the relative links of the source files to site routes or GitHub addresses.
import { createRequire } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';

const SITE_ORIGIN = 'https://openquoteformat.org/';
export function loadMarkdownIt(root) {
  const req = createRequire(join(root, 'tools/print/package.json'));
  try { return req('markdown-it'); } catch { /* try next */ }
  return createRequire(import.meta.url)('markdown-it');
}

/** GitHub's heading slug: lower case, punctuation removed (hyphen and underscore kept), spaces to hyphens. */
export const slug = (text) => text.toLowerCase().trim().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');

/**
 * @param {object} o
 * @param {Function} o.MarkdownIt
 * @param {string} o.file          absolute path of the source file (relative links are resolved from it)
 * @param {string} o.repoRoot      absolute path of the repository that holds the file (the spec repository)
 * @param {Function} o.route       (absolute path of a repository file) => site route or null (known pages and assets)
 * @param {string} o.ghBase        'https://github.com/openquoteformat/spec'
 * @returns {{ html: string, toc: Array<{level:number,id:string,text:string}>, ids: Set<string>, missing: string[] }}
 */
export function renderMarkdown(src, { MarkdownIt, file, repoRoot, route, ghBase, tocLevels = [2, 3], fallback = () => null }) {
  const md = new MarkdownIt({ html: true, linkify: false, typographer: false });
  const toc = [], ids = new Set(), missing = [];
  const used = new Map();
  const state = {};
  // heading ids
  md.core.ruler.push('oqf_ids', (s) => {
    const t = s.tokens;
    for (let i = 0; i < t.length; i++) {
      if (t[i].type !== 'heading_open') continue;
      const inl = t[i + 1];
      const text = inl.children.filter((c) => c.type === 'text' || c.type === 'code_inline').map((c) => c.content).join('').trim();
      const base = slug(text) || 'section';
      const n = used.get(base) ?? 0; used.set(base, n + 1);
      const id = n ? `${base}-${n}` : base;
      t[i].attrSet('id', id); ids.add(id);
      const level = Number(t[i].tag.slice(1));
      t[i].meta = { id, level, text };
      if (tocLevels.includes(level)) toc.push({ level, id, text });
    }
  });
  md.renderer.rules.heading_close = (tokens, i, opts, env, self) => {
    // the id was set on the opening tag: find it to write the permalink before the closing tag
    let j = i; while (j > 0 && tokens[j].type !== 'heading_open') j--;
    const id = tokens[j].meta?.id;
    return (id && tokens[j].tag !== 'h1' ? `<a class="anchor" href="#${id}" aria-label="#">#</a>` : '') + self.renderToken(tokens, i, opts);
  };
  // raw anchors <a id="..."> written in the source count as targets
  md.core.ruler.push('oqf_raw_ids', (s) => {
    for (const t of s.tokens) {
      const parts = t.type === 'inline' ? t.children : [t];
      for (const c of parts) if ((c.type === 'html_inline' || c.type === 'html_block') && c.content) for (const m of c.content.matchAll(/\bid="([^"]+)"/g)) ids.add(m[1]);
    }
  });
  // tables scroll sideways on a narrow screen
  md.renderer.rules.table_open = () => '<div class="tbl"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';
  // links and images
  const fix = (target) => {
    if (target.startsWith(SITE_ORIGIN)) return target.slice(SITE_ORIGIN.length - 1); // a link to this site is written as a path
    if (!target || /^(https?:|mailto:|#|\/\/)/.test(target)) return target;
    const [pathPart, hash] = target.split('#');
    if (!pathPart) return target;
    const abs = resolve(dirname(file), decodeURIComponent(pathPart));
    const known = route(abs);
    if (known) return known + (hash ? '#' + hash : '');
    const rel = relative(repoRoot, abs).split(sep);
    if (rel[0] === '..') { const f = fallback(target); if (f) return f; missing.push(`${target} (outside the repository)`); return target; }
    if (!existsSync(abs)) { const f = fallback(target); if (f) return f; missing.push(target); return target; }
    const kind = statSync(abs).isDirectory() ? 'tree' : 'blob';
    return `${ghBase}/${kind}/main/${rel.join('/')}${hash ? '#' + hash : ''}`;
  };
  const wrap = (rule, attr) => {
    const prev = md.renderer.rules[rule] ?? ((tokens, i, o, e, self) => self.renderToken(tokens, i, o));
    md.renderer.rules[rule] = (tokens, i, o, e, self) => { const a = tokens[i].attrGet(attr); if (a) tokens[i].attrSet(attr, fix(a)); return prev(tokens, i, o, e, self); };
  };
  wrap('link_open', 'href');
  md.renderer.rules.image = (tokens, i, o, e, self) => {
    tokens[i].attrSet('loading', 'lazy');
    const a = tokens[i].attrGet('src'); if (a) tokens[i].attrSet('src', fix(a));
    return self.renderToken(tokens, i, o);
  };
  const html = md.render(src, state);
  return { html, toc, ids, missing };
}
