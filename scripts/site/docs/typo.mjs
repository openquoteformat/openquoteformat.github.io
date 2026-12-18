// French typography on the built HTML, in the text only (never in code, scripts, styles, the srcdoc of a preview, or text marked
// lang="en", which is English kept on a French page):
//  - a no-break space before : ; ! ? and inside « », and before % ;
//  - the typographic apostrophe ’ between two letters.
// The same rules apply to the attributes that people read (alt, aria-label, title, placeholder, and the description and social
// meta tags). Idempotent: run on every page under /fr/.
const SKIP = /^(pre|code|script|style|textarea|svg|kbd)$/i;
const NB = ' ';
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
// the semicolon of an entity (&quot;) is not punctuation: hidden while the rules run
const fix = (s) => s.replace(/&#?\w+;/g, (m) => m.slice(0, -1) + '\u0000')
  .replace(/(\S)( ?)([:;!?])(?=\s|$)/g, (all, a, sp, p) => (!sp && /\d/.test(a) && p === ':' ? all : `${a}${NB}${p}`)) // 10:30 stays
  .replace(/^ ([:;!?])(?=\s|$)/, `${NB}$1`)                                   // a text that starts after a closing tag: </strong> : ...
  .replace(/«[  ]?/g, `«${NB}`).replace(/[  ]?»/g, `${NB}»`)
  .replace(/(\d) ?%/g, `$1${NB}%`)
  .replace(/(?<=\p{L})'(?=\p{L})/gu, '’')
  .replace(/\u0000/g, ';');
const READ = /\s(alt|aria-label|title|placeholder)="([^"]*)"/g;
const metaText = (tag) => /^<meta\s[^>]*(name="(description|twitter:[a-z:]+)"|property="og:[a-z:]+")/i.test(tag);

export function frenchTypography(html) {
  let depth = 0, en = null;   // en: the open element marked lang="en" and its nesting
  return html.split(/(<[^>]*>)/).map((part) => {
    if (part.startsWith('<')) {
      const m = /^<(\/?)([a-z0-9]+)/i.exec(part);
      if (!m) return part;
      const [, close, name] = m, selfClosed = part.endsWith('/>') || VOID.test(name);
      if (SKIP.test(name) && !selfClosed) depth += close ? -1 : 1;
      if (en) { if (name === en.name && !selfClosed) { en.d += close ? -1 : 1; if (en.d === 0) en = null; } return part; }
      if (!close && !selfClosed && /\slang="en"/.test(part)) { en = { name, d: 1 }; return part; }
      if (close || depth > 0) return part;
      let out = part.replace(READ, (all, a, v) => ` ${a}="${fix(v)}"`);
      if (metaText(part)) out = out.replace(/(\scontent=")([^"]*)"/, (all, a, v) => `${a}${fix(v)}"`);
      return out;
    }
    return depth > 0 || en ? part : fix(part);
  }).join('');
}
