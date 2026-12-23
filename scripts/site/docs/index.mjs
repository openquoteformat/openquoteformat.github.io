// The documentation pages of the site (specification 0.2, print, function reference, guides). Called by build-pages.mjs.
// Sources are the sibling repositories (spec, tools); a gap found on the way (a function without a rendering, a broken link in a
// Markdown source) stops the build.
import { statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ctx, init, esc } from './common.mjs';
import { buildSpec, PDF } from './spec.mjs';
import { buildSpec03 } from './spec03.mjs';
import { buildSpec04 } from './spec04.mjs';
import { buildFactory } from './factory.mjs';
import { buildFunctions } from './functions.mjs';
import { buildPrint, loadGallery } from './print.mjs';
import { buildPrintExtra } from './print-extra.mjs';
import { buildGuides } from './guides.mjs';
import { buildComparison } from './comparison.mjs';
import { buildTariffGuides } from './tariff-guides.mjs';
import { buildAudiences } from './audiences.mjs';
import { buildNews } from './news.mjs';

export async function buildDocs(base) {
  init({ ...base, pages: [] });
  const bytes = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');
  ctx.pdfSize = Object.fromEntries(['en', 'fr'].filter((c) => existsSync(join(ctx.SITE, PDF[c].slice(1)))).map((c) => [c, bytes(statSync(join(ctx.SITE, PDF[c].slice(1))).size)]));
  const problems = [];
  const fn = await buildFunctions();               // first: it fixes the number of functions and examples used by the other pages
  problems.push(...fn.problems);
  const gal = loadGallery();
  ctx.changeRows = (L) => {
    const fr = L.code === 'fr', g = gal?.items.length ?? 0, ex = gal ? new Set(gal.items.map((x) => x.example)).size : 0;
    return [
      [fr ? 'Partie 3' : 'Part 3', fr ? 'Nouvelle partie <b>facultative</b> : le module d’impression (dossier <code>print/</code>, gabarits, balises de prix, pages Markdown, PDF, contrôle).' : 'New <b>optional</b> part: the print module (folder <code>print/</code>, templates, price tags, Markdown pages, PDF, check).'],
      [fr ? 'Annexe A' : 'Annex A', fr ? `Référence des fonctions, générée depuis le catalogue : ${fn.count} fonctions, ${fn.nExamples} exemples. <a href="/fr/functions/">Une page par fonction</a>.` : `Function reference, generated from the catalogue: ${fn.count} functions, ${fn.nExamples} examples. <a href="/functions/">One page per function</a>.`],
      [fr ? 'Partie 0' : 'Part 0', fr ? 'La notion de <b>module facultatif</b> et ses classes de conformité (lecteur, validateur, moteur de rendu d’impression) ; version et changements.' : 'The notion of <b>optional module</b> and its conformance classes (reader, validator, print renderer); versions and changes.'],
      [fr ? 'Manifeste du paquet' : 'Package manifest', fr ? 'Nouveau membre <code>modules</code> ; les fichiers de <code>print/</code> sont listés avec leur empreinte.' : 'New member <code>modules</code>; the files of <code>print/</code> are listed with their hash.'],
      [fr ? 'Schémas' : 'Schemas', fr ? 'Schémas 0.2 : manifeste d’impression, réglages de modèle, catalogue des fonctions.' : 'Schemas 0.2: print manifest, model settings, function catalogue.'],
      [fr ? 'Conformité' : 'Conformance', fr ? 'Suite <code>conformance/0.2/print/</code> : paquets valides et un paquet invalide par règle P1 à P9.' : 'Suite <code>conformance/0.2/print/</code>: valid packages and one invalid package per rule P1 to P9.'],
      [fr ? 'Exemples' : 'Examples', fr ? `${ex} exemples fictifs ont un dossier <code>print/</code> (trois à cinq modèles, en français et en anglais) : <a href="/fr/print/gallery/">${g} PDF dans la galerie</a>.` : `${ex} fictitious examples carry a <code>print/</code> folder (three to five models, in English and French): <a href="/print/gallery/">${g} PDF files in the gallery</a>.`],
      [fr ? 'Outils' : 'Tools', fr ? 'La commande <code>oqf print</code> (build, pdf, check, validate, fields, preview, engines) ; le lecteur et le visualiseur sont inchangés.' : 'The command <code>oqf print</code> (build, pdf, check, validate, fields, preview, engines); the reader and the viewer are unchanged.'],
      [fr ? 'Guides' : 'Guides', fr ? 'Trois nouveaux guides : <a href="/fr/guides/print-your-tariff/">imprimer votre tarif</a>, <a href="/fr/guides/write-a-print-model/">écrire un modèle</a>, <a href="/fr/guides/implementing-a-print-renderer/">écrire un moteur de rendu</a>.' : 'Three new guides: <a href="/guides/print-your-tariff/">print your tariff</a>, <a href="/guides/write-a-print-model/">write a model</a>, <a href="/guides/implementing-a-print-renderer/">implement a renderer</a>.'],
    ];
  };
  const sp = buildSpec();    problems.push(...sp.problems);
  const s3 = buildSpec03();  problems.push(...s3.problems);
  const s4 = buildSpec04();  problems.push(...s4.problems);
  const gu = buildGuides();  problems.push(...gu.problems);
  buildComparison();         // the comparison with the other formats, listed on the guides page
  await buildTariffGuides(); // spreadsheet to file, and price grid: computed by the reader, listed on the guides page
  buildAudiences();          // one page for manufacturers, dealers and software vendors
  const pr = buildPrint();   problems.push(...pr.problems);
  problems.push(...buildPrintExtra().problems);   // starters and engines pages
  const fa = buildFactory(); problems.push(...fa.problems);   // the factory page and its gallery
  buildNews();               // the news page and its Atom feeds
  if (problems.length) { console.error(problems.map((p) => '  - ' + p).join('\n')); throw new Error(`${problems.length} problem(s) in the documentation pages`); }
  return { pages: ctx.pages, functions: fn.count, examples: fn.nExamples, guides: gu.guides, gallery: pr.count, factory: fa.count };
}
