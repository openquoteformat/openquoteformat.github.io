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
    sum: ['The folder print/, templates, price tags that ask the reader, Markdown pages, paper, PDF engines, and the check that replays every printed amount.', 'Le dossier print/, les gabarits, les balises de prix qui interrogent le lecteur, les pages Markdown, le papier, les moteurs PDF, et le contrôle qui rejoue chaque montant imprimé.'],
    desc: [null, 'Le dossier print/, les gabarits, les balises de prix, les pages Markdown, le papier, les moteurs PDF et le contrôle qui rejoue chaque montant imprimé.'] },
  { key: 'annex-a', en: 'annex-a-functions.md', fr: 'annex-a-functions.fr.md', title: ['Annex A · Function reference', 'Annexe A · Référence des fonctions'],
    sum: ['Every tag and filter of the print templates, with parameters, rights and examples. Generated from the function catalogue.', 'Chaque balise et chaque filtre des gabarits d’impression, avec paramètres, droits et exemples. Généré depuis le catalogue des fonctions.'] },
  { key: 'part-4-factory', en: 'notes/0.3-factory.md', fr: 'notes/0.3-factory.fr.md', title: ['Part 4 · Factory (reserved, announced for 0.3)', 'Partie 4 · Usine (réservée, annoncée pour la 0.3)'],
    tab: [null, 'Note : partie 4 « Usine », pour la 0.3'], // the browser title only, when the heading is too long for it
    sum: ['A note, not normative: the names reserved for supplier order forms, planned for 0.3.', 'Une note, non normative : les noms réservés pour les bons de commande fournisseur, prévus pour la 0.3.'] },
];
// The parts of the 0.3 working draft (0.2 plus the optional Part 4, Factory). Part 1 is oqf-0.3.md; the changes from 0.2 are a page of their own.
export const SPEC_PARTS_03 = [
  { key: 'part-0', en: 'part-0-foundations.md', fr: 'part-0-foundations.fr.md', title: ['Part 0 · Foundations', 'Partie 0 · Fondations'],
    sum: ['References, terms, conformance classes, optional modules, versions and the changes from 0.2.', 'Références, termes, classes de conformité, modules facultatifs, versions et changements depuis la 0.2.'] },
  { key: 'part-1', en: 'oqf-0.3.md', fr: 'oqf-0.3.fr.md', title: ['Part 1 · Core', 'Partie 1 · Base'],
    sum: ['The tariff document, expressions, evaluation, the result, dealer conditions, supplier agreements, conformance cases.', 'Le document de tarif, les expressions, le calcul, le résultat, les conditions du revendeur, les accords particuliers, les cas de conformité.'] },
  { key: 'part-2', en: 'part-2-order.md', fr: 'part-2-order.fr.md', title: ['Part 2 · Order', 'Partie 2 · Commande'],
    sum: ['Sending a configured product to the supplier, and the acknowledgement.', 'Envoyer un produit configuré au fournisseur, et l’accusé de réception.'] },
  { key: 'part-3', en: 'part-3-print.md', fr: 'part-3-print.fr.md', title: ['Part 3 · Print (optional module)', 'Partie 3 · Impression (module facultatif)'],
    sum: ['The folder print/, templates, price tags that ask the reader, Markdown pages, paper, PDF engines, and the check that replays every printed amount.', 'Le dossier print/, les gabarits, les balises de prix qui interrogent le lecteur, les pages Markdown, le papier, les moteurs PDF, et le contrôle qui rejoue chaque montant imprimé.'],
    desc: [null, 'Le dossier print/, les gabarits, les balises de prix, les pages Markdown, le papier, les moteurs PDF et le contrôle qui rejoue chaque montant imprimé.'] },
  { key: 'part-4-factory', en: 'part-4-factory.md', fr: 'part-4-factory.fr.md', title: ['Part 4 · Factory (optional module)', 'Partie 4 · Usine (module facultatif)'],
    sum: ['Supplier order forms filled from an order: the folder factory/, the slots, the correspondence tables, the plan, the scripts, the PDF forms with real fields, and the check.', 'Les bons de commande fournisseur remplis depuis une commande : le dossier factory/, les zones, les tables de correspondance, le plan, les scripts, les bons PDF à vrais champs, et le contrôle.'],
    desc: ['Supplier order forms filled from an order: the folder factory/, slots, correspondence tables, plan, scripts, PDF forms with real fields, and the check.', 'Les bons de commande fournisseur remplis depuis une commande : dossier factory/, zones, tables de correspondance, plan, scripts, PDF à vrais champs, contrôle.'] },
  { key: 'annex-a', en: 'annex-a-functions.md', fr: 'annex-a-functions.fr.md', title: ['Annex A · Function reference', 'Annexe A · Référence des fonctions'],
    sum: ['Every tag and filter of the templates of Parts 3 and 4, with parameters, rights and examples. Generated from the function catalogue.', 'Chaque balise et chaque filtre des gabarits des parties 3 et 4, avec paramètres, droits et exemples. Généré depuis le catalogue des fonctions.'] },
];
export const CHANGES_03 = { key: 'changes', en: 'changes-0.2-0.3.md', fr: 'changes-0.2-0.3.fr.md' };
// The parts of the 0.4 working draft (0.3 plus the optional Part 5, Dealer edition).
export const SPEC_PARTS_04 = [
  { key: 'part-0', en: 'part-0-foundations.md', fr: 'part-0-foundations.fr.md', title: ['Part 0 · Foundations', 'Partie 0 · Fondations'],
    sum: ['References, terms, conformance classes, optional modules, versions and the changes from 0.3.', 'Références, termes, classes de conformité, modules facultatifs, versions et changements depuis la 0.3.'] },
  { key: 'part-1', en: 'oqf-0.4.md', fr: 'oqf-0.4.fr.md', title: ['Part 1 · Core', 'Partie 1 · Base'],
    sum: ['The tariff document, expressions, evaluation, the result, dealer conditions, supplier agreements, conformance cases.', 'Le document de tarif, les expressions, le calcul, le résultat, les conditions du revendeur, les accords particuliers, les cas de conformité.'] },
  { key: 'part-2', en: 'part-2-order.md', fr: 'part-2-order.fr.md', title: ['Part 2 · Order', 'Partie 2 · Commande'],
    sum: ['Sending a configured product to the supplier, and the acknowledgement.', 'Envoyer un produit configuré au fournisseur, et l’accusé de réception.'] },
  { key: 'part-3', en: 'part-3-print.md', fr: 'part-3-print.fr.md', title: ['Part 3 · Print (optional module)', 'Partie 3 · Impression (module facultatif)'],
    sum: ['The folder print/, templates, price tags that ask the reader, Markdown pages, paper, PDF engines, and the check that replays every printed amount.', 'Le dossier print/, les gabarits, les balises de prix qui interrogent le lecteur, les pages Markdown, le papier, les moteurs PDF, et le contrôle qui rejoue chaque montant imprimé.'],
    desc: [null, 'Le dossier print/, les gabarits, les balises de prix, les pages Markdown, le papier, les moteurs PDF et le contrôle qui rejoue chaque montant imprimé.'] },
  { key: 'part-4-factory', en: 'part-4-factory.md', fr: 'part-4-factory.fr.md', title: ['Part 4 · Factory (optional module)', 'Partie 4 · Usine (module facultatif)'],
    sum: ['Supplier order forms filled from an order: the folder factory/, the slots, the correspondence tables, the plan, the scripts, the PDF forms with real fields, and the check.', 'Les bons de commande fournisseur remplis depuis une commande : le dossier factory/, les zones, les tables de correspondance, le plan, les scripts, les bons PDF à vrais champs, et le contrôle.'],
    desc: ['Supplier order forms filled from an order: the folder factory/, slots, correspondence tables, plan, scripts, PDF forms with real fields, and the check.', 'Les bons de commande fournisseur remplis depuis une commande : dossier factory/, zones, tables de correspondance, plan, scripts, PDF à vrais champs, contrôle.'] },
  { key: 'part-5-edition', en: 'part-5-edition.md', fr: 'part-5-edition.fr.md', title: ['Part 5 · Dealer edition (optional module)', 'Partie 5 · Édition du revendeur (module facultatif)'],
    sum: ['The documents of a dealer made from the tariff of a supplier: marks, names, who signs, the settings file, sale prices, the package given to somebody, and the check.', 'Les documents d’un revendeur faits avec le tarif d’un fournisseur : marques, noms, qui signe, le fichier de réglages, les prix de vente, le paquet donné, et le contrôle.'],
    desc: ['The documents of a dealer made from the tariff of a supplier: favourites, names, who signs, one settings file, sale prices, white label, and the check.', 'Les documents d’un revendeur faits avec le tarif d’un fournisseur : favoris, noms, signature, fichier de réglages, prix de vente, marque blanche, contrôle.'] },
  { key: 'annex-a', en: 'annex-a-functions.md', fr: 'annex-a-functions.fr.md', title: ['Annex A · Function reference', 'Annexe A · Référence des fonctions'],
    sum: ['Every tag and filter of the templates of Parts 3 to 5, with parameters, rights and examples. Generated from the function catalogue.', 'Chaque balise et chaque filtre des gabarits des parties 3 à 5, avec paramètres, droits et exemples. Généré depuis le catalogue des fonctions.'] },
];
export const CHANGES_04 = { key: 'changes', en: 'changes-0.3-0.4.md', fr: 'changes-0.3-0.4.fr.md' };
export const GUIDES = ['overview', 'implementing-a-reader', 'converting-existing-tariffs', 'ai-assisted-authoring', 'ai-brief', 'print-your-tariff', 'write-a-print-model', 'implementing-a-print-renderer', 'order-forms', 'make-your-own-documents'];

/** @returns {(abs: string) => string|null} the site route of a file of the spec repository, or null (then the link goes to GitHub) */
export function makeRoute(specRoot) {
  const v02 = join(specRoot, 'spec', '0.2');
  return (abs) => {
    const rel = relative(specRoot, abs).split(sep).join('/');
    for (const p of SPEC_PARTS) {
      if (rel === `spec/0.2/en/${p.en}`) return `/specification/0.2/${p.key}/`;
      if (rel === `spec/0.2/fr/${p.fr}`) return `/fr/specification/0.2/${p.key}/`;
    }
    for (const p of [...SPEC_PARTS_03, CHANGES_03]) {
      if (rel === `spec/0.3/en/${p.en}`) return `/specification/0.3/${p.key}/`;
      if (rel === `spec/0.3/fr/${p.fr}`) return `/fr/specification/0.3/${p.key}/`;
    }
    if (rel === 'spec/0.3/README.md') return '/specification/0.3/';
    if (rel === 'spec/0.3/fr/README.fr.md') return '/fr/specification/0.3/';
    const a3 = /^spec\/0\.3\/assets\/(.+)$/.exec(rel);
    if (a3) return '/specification/0.3/assets/' + a3[1].replace(/\.fr\.(svg|png)$/, '-fr.$1');
    if (rel === 'spec/0.3' || rel === 'spec/0.3/en' || rel === 'spec/0.3/fr') return rel.endsWith('fr') ? '/fr/specification/0.3/' : '/specification/0.3/';
    for (const p of [...SPEC_PARTS_04, CHANGES_04]) {
      if (rel === `spec/0.4/en/${p.en}`) return `/specification/0.4/${p.key}/`;
      if (rel === `spec/0.4/fr/${p.fr}`) return `/fr/specification/0.4/${p.key}/`;
    }
    if (rel === 'spec/0.4/README.md') return '/specification/0.4/';
    if (rel === 'spec/0.4/fr/README.fr.md') return '/fr/specification/0.4/';
    const a4 = /^spec\/0\.4\/assets\/(.+)$/.exec(rel);
    if (a4) return '/specification/0.4/assets/' + a4[1].replace(/\.fr\.(svg|png)$/, '-fr.$1');
    if (rel === 'spec/0.4' || rel === 'spec/0.4/en' || rel === 'spec/0.4/fr') return rel.endsWith('fr') ? '/fr/specification/0.4/' : '/specification/0.4/';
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
