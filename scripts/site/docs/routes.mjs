// Where each source file of the specification repository lives on the site: used to rewrite the relative links of the Markdown.
import { join, relative, sep } from 'node:path';
import { existsSync, readdirSync } from 'node:fs';

export const SPEC_PARTS = [
  { key: 'part-0', en: 'part-0-foundations.md', fr: 'part-0-foundations.fr.md', title: ['Part 0 · Foundations', 'Partie 0 · Fondations'],
    sum: ['References, terms, conformance classes, optional modules, versions and the changes from 0.1.', 'Références, termes, classes de conformité, modules facultatifs, versions et changements depuis la 0.1.'] },
  { key: 'part-1', en: 'oqf-0.2.md', fr: 'oqf-0.2.fr.md', title: ['Part 1 · Core', 'Partie 1 · Base'],
    sum: ['The tariff document, expressions, evaluation, the result, dealer conditions, supplier agreements, conformance cases.', 'Le document de tarif, les expressions, le calcul, le résultat, les conditions du revendeur, les accords particuliers, les cas de conformité.'] },
  { key: 'part-2', en: 'part-2-order.md', fr: 'part-2-order.fr.md', title: ['Part 2 · Order', 'Partie 2 · Commande'],
    sum: ['Sending a configured product to the supplier, and the acknowledgement.', 'Envoyer un produit configuré au fournisseur, et l’accusé de réception.'] },
  { key: 'part-3', en: 'part-3-print.md', fr: 'part-3-print.fr.md', title: ['Part 3 · Print (optional module)', 'Partie 3 · Impression (module facultatif)'],
    sum: ['The folder print/, templates, price tags that ask the reader, Markdown pages, paper, PDF engines, and the check that replays every printed amount.', 'Le dossier print/, les gabarits, les balises de prix qui interrogent le lecteur, les pages Markdown, le papier, les moteurs PDF, et le contrôle qui rejoue chaque montant imprimé.'] },
  { key: 'annex-a', en: 'annex-a-functions.md', fr: 'annex-a-functions.fr.md', title: ['Annex A · Function reference', 'Annexe A · Référence des fonctions'],
    sum: ['Every tag and filter of the print templates, with parameters, rights and examples. Generated from the function catalogue.', 'Chaque balise et chaque filtre des gabarits d’impression, avec paramètres, droits et exemples. Généré depuis le catalogue des fonctions.'] },
  { key: 'part-4-factory', en: 'notes/0.3-factory.md', fr: 'notes/0.3-factory.fr.md', title: ['Part 4 · Factory (reserved, announced for 0.3)', 'Partie 4 · Usine (réservée, annoncée pour la 0.3)'],
    sum: ['A note, not normative: the names reserved for supplier order forms, planned for 0.3.', 'Une note, non normative : les noms réservés pour les bons de commande fournisseur, prévus pour la 0.3.'] },
];
export const GUIDES = ['overview', 'implementing-a-reader', 'converting-existing-tariffs', 'ai-assisted-authoring', 'ai-brief', 'print-your-tariff', 'write-a-print-model', 'implementing-a-print-renderer'];

/** @returns {(abs: string) => string|null} the site route of a file of the spec repository, or null (then the link goes to GitHub) */
export function makeRoute(specRoot) {
  const v02 = join(specRoot, 'spec', '0.2');
  return (abs) => {
    const rel = relative(specRoot, abs).split(sep).join('/');
    for (const p of SPEC_PARTS) {
      if (rel === `spec/0.2/en/${p.en}`) return `/specification/0.2/${p.key}/`;
      if (rel === `spec/0.2/fr/${p.fr}`) return `/fr/specification/0.2/${p.key}/`;
    }
    if (rel === 'spec/0.2/README.md') return '/specification/0.2/';
    if (rel === 'spec/0.2/fr/README.fr.md') return '/fr/specification/0.2/';
    let m = /^spec\/0\.2\/assets\/(.+)$/.exec(rel);
    if (m) return '/specification/0.2/assets/' + m[1].replace(/\.fr\.(svg|png)$/, '-fr.$1');
    if (rel === 'spec/0.2' || rel === 'spec/0.2/en' || rel === 'spec/0.2/fr') return rel.endsWith('fr') ? '/fr/specification/0.2/' : '/specification/0.2/';
    m = /^guides\/([\w-]+?)(\.fr)?\.md$/.exec(rel);
    if (m && GUIDES.includes(m[1])) return `${m[2] ? '/fr' : ''}/guides/${m[1]}/`;
    if (rel === 'guides/README.md') return '/guides/';
    if (rel === 'guides/README.fr.md') return '/fr/guides/';
    return null;
  };
}
