// One page for each kind of reader who arrives without knowing the project: manufacturers, dealers, software vendors.
// Every statement comes from the guides and the specification of the spec repository, from the READMEs and licence files
// of the repositories, or from another page of this site. No cost and no duration is given: none is established.
import { ctx, esc, page, emit } from './common.mjs';

export const AUDIENCES = { manufacturers: '/for/manufacturers/', dealers: '/for/dealers/', vendors: '/for/software-vendors/' };

const MAIL = 'openquoteformat@gmail.com';
const mail = (subject) => `mailto:${MAIL}?subject=${encodeURIComponent(subject)}`;
const INFO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;flex:none"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';

const notice = (html) => `<p class="notice">${INFO}<span>${html}</span></p>`;
const h2 = (id, text) => `<h2 id="${id}">${text}</h2>`;
const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('\n')}</ul>`;
const cards = (items) => `<ul class="cards2${items.length === 4 ? ' four' : ''}">${items.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('\n')}</ul>`;
const steps = (items) => `<ol class="steps">${items.map(([h, p], n) => `<li><h3>${n + 1}. ${h}</h3><p>${p}</p></li>`).join('\n')}</ol>`;
const table = (label, head, rows) => `<div class="tbl" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${head.map((h) => `<th scope="col" style="white-space:normal">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}</tbody></table></div>`;
const figure = (img, caption) => `<figure class="docfig">${img}<figcaption>${caption}</figcaption></figure>`;
const picture = (L, name, alt) => `<picture><source srcset="/assets/screens/${name}${L.shotSuffix}-dark.webp" media="(prefers-color-scheme: dark)" type="image/webp"><img src="/assets/screens/${name}${L.shotSuffix}-light.webp" width="1200" height="800" loading="lazy" decoding="async" alt="${alt}"></picture>`;
/** The end of every page: try a fictitious example, then write without sending a confidential price list. */
const finish = ({ title, lead, tryHref, tryLabel, write, writeHref, warn }) => `${h2('next', title)}<p>${lead}</p>
<p class="btns"><a class="btn btn-primary" href="${tryHref}">${tryLabel}</a> <a class="btn" href="${writeHref}">${write}</a></p>
<p class="meta-line">${warn} <a href="mailto:${MAIL}">${MAIL}</a></p>`;

// ---------- manufacturers: no command line, no data format, every technical word explained ----------
function manufacturers(L) {
  const fr = L.code === 'fr', own = (p) => `${L.base}${p}`;
  const t = (en, f) => (fr ? f : en);
  return {
    title: t('Manufacturers: PDF to configurator', 'Fabricants : du PDF au configurateur'),
    h1: t('Manufacturers: from your price list to a configurator', 'Fabricants : de votre tarif à un configurateur'),
    desc: t('You have a price list in PDF or Excel. See how it becomes a configurator, what you provide, what you get, and what the format does not do.',
      'Vous avez un tarif en PDF ou en Excel. Voici comment il devient un configurateur : ce que vous fournissez, ce que vous obtenez, et les limites.'),
    main: `<p class="lead2">${t('Your price list is a PDF or a spreadsheet. OpenQuote Format is a free, open way of writing it down so that a program can ask the questions, apply your rules and show the price.',
      'Votre tarif est un PDF ou un tableur. OpenQuote Format est une façon ouverte et gratuite de l’écrire pour qu’un logiciel puisse poser les questions, appliquer vos règles et afficher le prix.')}</p>
${notice(t('The format is a working draft: it can still change before version 1.0. There is no button that turns a PDF into a configurator by itself: a person does the conversion and checks it.',
      'Le format est un brouillon de travail : il peut encore changer avant la version 1.0. Aucun bouton ne transforme tout seul un PDF en configurateur : une personne fait la conversion et la vérifie.'))}
${figure(picture(L, 'poster-shutter', t('A roller shutter being configured: the drawing, the total price and the price lines', 'Un volet roulant en cours de configuration : le dessin, le prix total et les lignes de prix')),
      t('The configurator of the project on a fictitious roller shutter. Supplier and prices are invented.', 'Le configurateur du projet sur un volet roulant fictif. Fournisseur et prix sont inventés.'))}
${h2('steps', t('From the PDF to the configurator', 'Du PDF au configurateur'))}
${steps(fr ? [
      ['Vous rassemblez vos documents', 'Le tarif, la liste des options, les règles, quelques devis déjà émis. Le détail est plus bas.'],
      ['Quelqu’un recopie le tarif dans le format', 'À la main pour un petit tarif, avec l’aide d’un assistant IA, ou par un programme si vos données sont déjà dans un logiciel. Cette étape demande une personne à l’aise avec l’informatique : un collègue ou un prestataire. Le résultat est un dossier de fichiers, appelé « paquet ».'],
      ['Les doutes reviennent vers vous', 'La méthode le demande : aucun prix ni aucune limite n’est inventé. Deux sources qui se contredisent, une règle mal comprise : la question est notée pour que votre bureau technique réponde. Ce qui n’a pas été converti est listé.'],
      ['On compare avec vos devis', 'Chaque devis devient un « cas de test » : une configuration et le prix qu’elle doit donner. Un programme refait le calcul. S’il ne tombe pas sur votre prix, on cherche la cause : la conversion, le devis ou le tarif lui-même.'],
      ['Vous essayez le configurateur', 'Vous ouvrez le paquet dans le visualiseur, la page web du projet qui sert de configurateur. Vous choisissez un produit, des dimensions, des options, et vous lisez le prix.'],
    ] : [
      ['You gather your documents', 'The price list, the options, the rules, a few quotes already issued. Details below.'],
      ['Someone writes the price list in the format', 'By hand for a small price list, with the help of an AI assistant, or by a program if your data is already in a system. This step needs a person who is at ease with computers: a colleague or a contractor. The result is a folder of files, called a “package”.'],
      ['The doubts come back to you', 'The method asks for it: no price and no limit is made up. Two sources that disagree, a rule that is not clear: the question is written down for your technical office. What was not converted is listed.'],
      ['It is compared with your quotes', 'Each quote becomes a “test case”: a configuration and the price it must give. A program computes it again. If it does not reach your price, the cause is looked for: the conversion, the quote or the price list itself.'],
      ['You try the configurator', 'You open the package in the viewer, the web page of the project that works as a configurator. You pick a product, sizes and options, and read the price.'],
    ])}
<p>${t('What the test cases prove is what they cover. A price that no case goes through has not been proven: the more varied your quotes, the more you know.',
      'Les cas de test prouvent ce qu’ils parcourent, pas plus. Un prix qu’aucun cas ne traverse n’est pas prouvé : plus vos devis sont variés, mieux vous savez.')}</p>
${h2('provide', t('What you provide', 'Ce que vous fournissez'))}
${cards(fr ? [
      ['Le tarif', 'Le PDF ou le catalogue, et le tarif informatique (tableur, export) si vous en avez un. Le second contient souvent des règles que le papier ne dit pas.'],
      ['Les options et les règles', 'Ce qu’on peut choisir, ce qui est interdit ensemble, les dimensions mini et maxi, les notes de bas de page.'],
      ['Des devis déjà émis', 'Des configurations réelles avec leur prix. Ils servent de preuve : un prix calculé par celui qui convertit ne prouve rien.'],
      ['Des réponses', 'Une personne qui connaît les produits, pour les règles qui ne sont écrites nulle part.'],
    ] : [
      ['The price list', 'The PDF or catalogue, and the computer version (spreadsheet, export) if you have one. The second often holds rules that the paper does not state.'],
      ['Options and rules', 'What can be chosen, what cannot go together, the smallest and largest sizes, the footnotes.'],
      ['Quotes already issued', 'Real configurations with their price. They are the proof: a price computed by the person who converts proves nothing.'],
      ['Answers', 'Someone who knows the products, for the rules that are written nowhere.'],
    ])}
${h2('get', t('What you get', 'Ce que vous obtenez'))}
${cards(fr ? [
      ['Un configurateur', 'Les questions, les règles, le prix détaillé ligne par ligne, à partir de votre fichier. Il peut aussi montrer un dessin en 3D pour les produits qui le décrivent.'],
      ['Un tarif imprimé', `Une liste de prix ou une fiche produit peut être tirée du même fichier, après avoir préparé un modèle de mise en page. C’est facultatif. <a href="${own('/print/')}">L’impression</a>.`],
      ['Des bons de commande (brouillon 0.3)', `Votre bon d’atelier, rempli à partir de la commande, une fois ce bon décrit dans le paquet. Ce qui manque reste vide et surligné. C’est facultatif. <a href="${own('/factory/')}">Le module Usine</a>.`],
    ] : [
      ['A configurator', 'The questions, the rules, the price line by line, all from your file. It can also show a 3D drawing for the products that describe one.'],
      ['A printed price list', `A price list or a product sheet can be made from the same file, once a page model has been prepared. This is optional. <a href="${own('/print/')}">Printing</a>.`],
      ['Order forms (draft 0.3)', `Your workshop form, filled from the order, once the form has been described in the package. What is missing stays empty and highlighted. This is optional. <a href="${own('/factory/')}">The Factory module</a>.`],
    ])}
${h2('effort', t('What makes a conversion short or long', 'Ce qui rend une conversion courte ou longue'))}
<p>${t('We give no price and no duration: none is established. The format itself is free. The time spent converting, and what a contractor or an AI assistant may charge, depend on your price list.',
      'Nous ne donnons ni coût ni délai : aucun n’est établi. Le format, lui, est gratuit. Le temps de conversion, et ce qu’un prestataire ou un assistant IA peut facturer, dépendent de votre tarif.')}</p>
${table(t('What makes a conversion short or long', 'Ce qui rend une conversion courte ou longue'), fr ? ['', 'Plutôt court', 'Plutôt long'] : ['', 'Rather short', 'Rather long'], fr ? [
      ['Grilles de prix (tableaux largeur × hauteur)', 'Peu de tableaux', 'Beaucoup de tableaux'],
      ['Options', 'Peu d’options, indépendantes', 'Beaucoup d’options, ou des produits dans des produits (un store dans une pergola)'],
      ['Règles', 'Écrites dans le tarif', 'En notes de bas de page, ou seulement connues de quelques personnes'],
      ['Le PDF', 'Texte que l’on peut sélectionner, tableaux réguliers', 'Pages scannées, colonnes décalées, cellules fusionnées'],
      ['Les preuves', 'Des devis déjà émis et variés', 'Aucun devis : il faut calculer des exemples à la main'],
    ] : [
      ['Price grids (width × height tables)', 'Few tables', 'Many tables'],
      ['Options', 'Few options, independent', 'Many options, or products inside products (a screen in a pergola)'],
      ['Rules', 'Written in the price list', 'In footnotes, or known only by a few people'],
      ['The PDF', 'Text that can be selected, regular tables', 'Scanned pages, shifted columns, merged cells'],
      ['Proof', 'Varied quotes already issued', 'No quote: examples have to be computed by hand'],
    ])}
${h2('data', t('Who keeps your data', 'Qui garde vos données'))}
${list(fr ? [
      'Le paquet est un dossier de fichiers, chez vous. Vous décidez qui le reçoit.',
      'Il n’est pas chiffré : la personne qui le reçoit peut lire vos prix.',
      'Le visualiseur travaille dans le navigateur : le fichier que vous y ouvrez n’est envoyé nulle part.',
      'Si la conversion passe par un assistant IA, vos documents sont envoyés à son fournisseur. Lisez ses conditions avant.',
      'Les remises de chaque revendeur ne sont pas dans votre tarif : elles vont dans un fichier à part.',
    ] : [
      'The package is a folder of files, on your side. You decide who receives it.',
      'It is not encrypted: whoever receives it can read your prices.',
      'The viewer works in your browser: a file you open in it is not sent anywhere.',
      'If the conversion uses an AI assistant, your documents are sent to its provider. Read its terms first.',
      'The discounts of each dealer are not in your price list: they go in a separate file.',
    ])}
${h2('limits', t('What the format does not do', 'Ce que le format ne fait pas'))}
${list(fr ? [
      'Ce n’est pas un logiciel de devis ni de facturation. Il décrit des produits et leurs prix.',
      'Aujourd’hui, les programmes qui le lisent sont ceux du projet.',
      'Il n’a pas de champ pour un code-barres ni pour le conditionnement.',
      'Il n’envoie pas de commandes et ne calcule pas la TVA.',
      'Un fichier contient le tarif d’un seul fournisseur.',
      'Il peut encore changer avant la version 1.0.',
    ] : [
      'It is not quoting or invoicing software. It describes products and their prices.',
      'Today, the programs that read it are those of the project.',
      'It has no field for a barcode or for packaging.',
      'It sends no order and computes no VAT.',
      'One file holds the price list of one supplier.',
      'It can still change before version 1.0.',
    ])}
<p><a href="${own('/guides/comparison/')}">${t('Selling fixed references? Compare with the other formats', 'Vous vendez des articles à référence fixe ? Comparez avec les autres formats')}</a></p>
<p class="meta-line">${t('Convert only your own price list, or one whose supplier has agreed. To hand this over to the person who will convert:', 'Ne convertissez que votre tarif, ou avec l’accord de son fournisseur. Pour la personne qui fera la conversion :')} <a href="${own('/guides/converting-existing-tariffs/')}">${t('the conversion guide', 'le guide de conversion')}</a>, <a href="${own('/guides/ai-assisted-authoring/')}">${t('the guide with an AI assistant', 'le guide avec un assistant IA')}</a>.</p>
${finish({
      title: t('Start', 'Pour commencer'),
      lead: t('Change the width or the motor of this fictitious roller shutter and watch the price. Then write to us with your question: what you sell, the form of your price list, what blocks you.',
        'Changez la largeur ou le moteur de ce volet roulant fictif et regardez le prix. Puis écrivez-nous votre question : ce que vous vendez, la forme de votre tarif, ce qui vous bloque.'),
      tryHref: `/viewer/#example=showcase&amp;product=rs_comfort${L.vq}`,
      tryLabel: t('Try a fictitious example', 'Essayer un exemple fictif'),
      write: t('Write to us', 'Nous écrire'), writeHref: mail(t('Manufacturer', 'Fabricant')),
      warn: t('Do not send a confidential price list.', 'N’envoyez pas de tarif confidentiel.'),
    })}`,
  };
}

// ---------- dealers ----------
function dealers(L) {
  const fr = L.code === 'fr', own = (p) => `${L.base}${p}`;
  const t = (en, f) => (fr ? f : en);
  const cond = `${L.base}/${fr ? 'conditions' : 'dealer-conditions'}/`, agr = `${L.base}/${fr ? 'accords' : 'agreements'}/`;
  return {
    title: t('Dealers: your suppliers, your discounts', 'Revendeurs : vos tarifs, vos remises'),
    h1: t('Dealers: read your suppliers the same way', 'Revendeurs : lire vos fournisseurs de la même façon'),
    desc: t('One way to read supplier price lists, your discounts in a file of their own, dated promotions, restrictions. A free, open format, still a draft.',
      'Une même façon de lire les tarifs, vos remises dans un fichier à part, des promotions datées, des restrictions. Un format ouvert, encore en brouillon.'),
    main: `<p class="lead2">${t('You sell the products of several suppliers, each with its own price list and its own way of presenting it. In OpenQuote Format, a free and open format, a price list is read the same way whoever wrote it.',
      'Vous vendez les produits de plusieurs fournisseurs, chacun avec son tarif et sa façon de le présenter. Dans OpenQuote Format, un format ouvert et gratuit, un tarif se lit de la même façon quel que soit son auteur.')}</p>
${notice(t('This works for the price lists written in this format. It is a working draft, and today the programs that read it are those of the project: ask your supplier and your software vendor before counting on it.',
      'Cela vaut pour les tarifs écrits dans ce format. C’est un brouillon de travail, et les programmes qui le lisent aujourd’hui sont ceux du projet : interrogez votre fournisseur et votre éditeur de logiciel avant de compter dessus.'))}
${h2('same', t('One way to read every price list', 'Une seule façon de lire chaque tarif'))}
${list(fr ? [
      'Les mêmes notions partout : des produits, des dimensions, des options, des règles, des lignes de prix.',
      'Le même résultat : avec le même tarif et les mêmes choix, deux programmes conformes doivent trouver le même prix.',
      'Rien n’est corrigé en silence : une dimension hors limites est signalée, un prix manquant bloque au lieu de compter pour zéro.',
    ] : [
      'The same notions everywhere: products, sizes, options, rules, price lines.',
      'The same result: with the same price list and the same choices, two conforming programs must find the same price.',
      'Nothing is corrected silently: a size out of bounds is reported, a missing price blocks instead of counting as zero.',
    ])}
${h2('conditions', t('Your discounts, in a file apart', 'Vos remises, dans un fichier à part'))}
<p>${t('The price list gives the list prices of the supplier. Your discounts and your sale coefficient are written in a second file, the “dealer conditions”, one per supplier. Each price line carries a discount code: the file says what each code gives. The eco-contribution takes neither discount nor coefficient.',
      'Le tarif donne les prix publics du fournisseur. Vos remises et votre coefficient de vente sont écrits dans un second fichier, les « conditions revendeur », un par fournisseur. Chaque ligne de prix porte un code de remise : le fichier dit ce que donne chaque code. L’éco-contribution ne prend ni remise ni coefficient.')}</p>
<p>${t('A new version of the price list does not erase your conditions: you keep your file. Check the discount codes all the same: a code your file does not cover gets no discount and a coefficient of 1.',
      'Une nouvelle version du tarif n’efface pas vos conditions : vous gardez votre fichier. Contrôlez tout de même les codes de remise : un code que votre fichier ne couvre pas n’a aucune remise et un coefficient de 1.')}</p>
${figure(`<img src="/assets/screens/conditions/layers-${L.code}.webp" style="max-width:424px" loading="lazy" decoding="async" alt="${t('Totals of a configured product: catalogue price, purchase price after the supplier, the software and the dealer, sale price', 'Totaux d’un produit configuré : prix catalogue, prix d’achat après le fournisseur, le logiciel et le revendeur, prix de vente')}">`,
      t('A fictitious example in the viewer: list price, purchase price and sale price. The conditions of a supplier, of a piece of software and of a dealer are applied one after the other.', 'Un exemple fictif dans le visualiseur : prix catalogue, prix d’achat et prix de vente. Les conditions d’un fournisseur, d’un logiciel et d’un revendeur s’appliquent l’une après l’autre.'))}
${h2('dates', t('Promotions and dates', 'Promotions et dates'))}
<p>${t(`Conditions can carry a first and a last day. A promotion, a net price or a code given at a trade show is written in a <a href="${agr}">supplier agreement</a>, with its period. The date that counts is the day the order is launched at the supplier. When the program gives that date, conditions out of their period are refused.`,
      `Les conditions peuvent porter un premier et un dernier jour. Une promotion, un prix net ou un code donné sur un salon s’écrit dans un <a href="${agr}">accord fournisseur</a>, avec sa période. La date qui compte est celle du lancement de la commande chez le fournisseur. Quand le logiciel donne cette date, des conditions hors période sont refusées.`)}</p>
${h2('restrictions', t('What you may not quote', 'Ce que vous ne pouvez pas chiffrer'))}
<p>${t('A product, a range, an option or one choice of an option can be hidden, blocked or flagged with a warning, with a message. The supplier can decide it, a piece of software can, and so can you for your own shop. When they disagree, the strictest wins.',
      'Un produit, une gamme, une option ou un choix d’une option peut être masqué, bloqué ou signalé par un avertissement, avec un message. Le fournisseur peut le décider, un logiciel aussi, et vous pour votre magasin. S’ils ne disent pas la même chose, le plus strict l’emporte.')} <a href="${cond}">${t('Dealer conditions, case by case', 'Les conditions du revendeur, cas par cas')}</a>.</p>
${h2('retype', t('Type less', 'Moins ressaisir'))}
${list(fr ? [
      'Les prix viennent du fichier du fournisseur : vous ne les ressaisissez pas.',
      'Une commande peut être écrite dans le même format et contrôlée par rapport au tarif.',
      `Avec le module Usine (brouillon 0.3, facultatif), le bon de commande du fournisseur est rempli à partir de la commande, si le fournisseur l’a décrit dans son paquet. Vous le relisez et complétez les cases vides. <a href="${own('/factory/')}">Le module Usine</a>.`,
      `Avec l’édition du revendeur (brouillon 0.4, facultative), vous imprimez le tarif du fournisseur avec vos favoris, vos noms, votre logo et vos prix de vente. <a href="${own('/guides/make-your-own-documents/')}">Faire vos propres documents</a>.`,
    ] : [
      'The prices come from the supplier’s file: you do not type them again.',
      'An order can be written in the same format and checked against the price list.',
      `With the Factory module (draft 0.3, optional), the supplier’s order form is filled from the order, if the supplier has described it in its package. You read it over and fill the empty boxes. <a href="${own('/factory/')}">The Factory module</a>.`,
      `With the dealer edition (draft 0.4, optional), you print the supplier’s price list with your favourites, your names, your logo and your sale prices. <a href="${own('/guides/make-your-own-documents/')}">Make your own documents</a>.`,
    ])}
${finish({
      title: t('Try it', 'Essayez'),
      lead: t('This link opens a fictitious roller shutter. In the viewer, open the “Dealer conditions” panel, type a discount and a coefficient on the closures line, and read your purchase and sale prices.',
        'Ce lien ouvre un volet roulant fictif. Dans le visualiseur, ouvrez le panneau « Conditions revendeur », saisissez une remise et un coefficient sur la ligne des fermetures, puis lisez vos prix d’achat et de vente.'),
      tryHref: `/viewer/#example=showcase&amp;product=rs_comfort${L.vq}`,
      tryLabel: t('Try a fictitious example', 'Essayer un exemple fictif'),
      write: t('Write to us', 'Nous écrire'), writeHref: mail(t('Dealer', 'Revendeur')),
      warn: t('Do not send a confidential price list or your discounts.', 'N’envoyez ni tarif confidentiel ni vos remises.'),
    })}`,
  };
}

// ---------- software vendors ----------
function vendors(L) {
  const fr = L.code === 'fr', own = (p) => `${L.base}${p}`;
  const t = (en, f) => (fr ? f : en);
  const GH = 'https://github.com/openquoteformat';
  const a = (href, text) => `<a href="${href}">${text}</a>`;
  return {
    title: t('For software vendors: one importer', 'Éditeurs de logiciels : un importateur'),
    h1: t('Software vendors: one importer for configurable price lists', 'Éditeurs : un seul importateur pour les tarifs configurables'),
    desc: t('Implement OpenQuote Format once: specification, reference reader, conformance suite, exact licences, limits of the draft, and where to start.',
      'Implémentez OpenQuote Format une fois : spécification, lecteur de référence, suite de conformité, licences exactes, limites et point de départ.'),
    main: `<p class="lead2">${t('Instead of one importer per supplier, write one reader: it then reads every price list written in OpenQuote Format, grids, options, rules and products inside products included.',
      'Au lieu d’un importateur par fournisseur, écrivez un lecteur : il lit alors tout tarif écrit en OpenQuote Format, grilles, options, règles et produits dans des produits compris.')}</p>
${notice(t('The current version, 0.2, is a working draft, and drafts of 0.3 and 0.4 are available. The format may change before 1.0.',
      'La version courante, 0.2, est un brouillon de travail, et des brouillons 0.3 et 0.4 sont disponibles. Le format peut changer avant la 1.0.'))}
${h2('tools', t('What you can rely on', 'Sur quoi vous appuyer'))}
${cards([
      [t('The specification', 'La spécification'), `${t('The English text is normative. It sets the order of evaluation and the rounding, so that two programs reach the same cent. JSON Schemas come with it.', 'Le texte anglais fait foi. Il fixe l’ordre de calcul et les arrondis, pour que deux programmes tombent sur le même centime. Des schémas JSON l’accompagnent.')} ${a(own('/specification/'), t('Read it', 'La lire'))}.`],
      [t('The reference reader', 'Le lecteur de référence'), `${t('JavaScript (ES modules), no dependency, Node 22 or later, also usable in a browser. It reads versions 0.1, 0.2 and the drafts 0.3 and 0.4, with a command line, <code>oqf</code>.', 'En JavaScript (modules ES), sans dépendance, Node 22 ou plus récent, utilisable aussi dans un navigateur. Il lit les versions 0.1, 0.2 et les brouillons 0.3 et 0.4, avec une ligne de commande, <code>oqf</code>.')} ${a(`${GH}/tools/tree/main/reader`, t('Code', 'Code'))}.`],
      [t('The conformance suite', 'La suite de conformité'), `${t('Valid files to accept, faulty files to refuse, and cases with their expected price. Run it on your own reader.', 'Des fichiers valides à accepter, des fichiers fautifs à refuser, et des cas avec leur prix attendu. Lancez-la sur votre propre lecteur.')} ${a(`${GH}/spec/tree/main/conformance`, t('The suite', 'La suite'))}.`],
      [t('The viewer', 'Le visualiseur'), `${t('One HTML page or a React component, to embed or to compare your screens with.', 'Une page HTML autonome ou un composant React, à intégrer ou à comparer avec vos écrans.')} ${a(`${GH}/tools/tree/main/viewer-html`, t('Code', 'Code'))}.`],
    ])}
<figure class="docfig"><img src="/assets/screens/test-cases.webp" width="1200" height="516" loading="lazy" decoding="async" alt="${t('The test cases tab of the viewer: 93 of 93 cases pass', 'L’onglet des cas de test du visualiseur : 93 cas sur 93 réussis')}"><figcaption>${t('The viewer replays the test cases of a fictitious example.', 'Le visualiseur rejoue les cas de test d’un exemple fictif (interface en anglais).')}</figcaption></figure>
${h2('licences', t('Licences', 'Les licences'))}
${table(t('Licences', 'Les licences'), [t('What', 'Quoi'), t('Licence', 'Licence')], [
      [t('Specification text, guides, profiles, READMEs of the <code>spec</code> repository', 'Texte de la spécification, guides, profils, README du dépôt <code>spec</code>'), 'CC BY 4.0'],
      [t('Schemas, examples, conformance suite', 'Schémas, exemples, suite de conformité'), 'CC0 1.0'],
      [t('Reader, viewer and other tools; conversion kit; 3D engine', 'Lecteur, visualiseur et autres outils ; kit de conversion ; moteur 3D'), t('AGPL-3.0-only, or a commercial licence', 'AGPL-3.0 seule, ou licence commerciale')],
    ])}
${list(fr ? [
      `Vous pouvez écrire votre propre lecteur, écrivain ou convertisseur, ouvert ou fermé, gratuitement. Le mainteneur ne fera valoir aucun droit contre les implémentations conformes (${a(`${GH}/spec/blob/main/PATENTS.md`, 'PATENTS.md')}).`,
      'Pour mettre le code du projet dans un produit ou un service fermé sans les obligations de l’AGPL, il faut une licence commerciale.',
      'Le nom « OpenQuote Format » et le label « OQF » restent contrôlés : ils servent à dire avec quoi vous êtes compatible, pas à suggérer un parrainage.',
      'three.js, inclus dans le moteur 3D, est sous licence MIT.',
    ] : [
      `You may write your own reader, writer or converter, open or closed, free of charge. The maintainer will not assert any rights against conforming implementations (${a(`${GH}/spec/blob/main/PATENTS.md`, 'PATENTS.md')}).`,
      'To put the code of the project into a closed product or service without the obligations of the AGPL, you need a commercial licence.',
      'The name “OpenQuote Format” and the “OQF” label remain controlled: use them to say what you are compatible with, not to suggest endorsement.',
      'three.js, included in the 3D engine, is under the MIT licence.',
    ])}
${h2('limits', t('Limits', 'Les limites'))}
${list(fr ? [
      'La spécification est un brouillon de travail ; le lecteur de référence vient du même projet qu’elle.',
      'Pas de convertisseur tout prêt depuis ou vers d’autres formats de tarif.',
      'Hors de la 0.2 : plusieurs fournisseurs dans un paquet, les prix par paliers de quantité d’une ligne, la signature des paquets.',
      'Pas de champ pour un code-barres (GTIN), une classe ETIM ou le conditionnement.',
    ] : [
      'The specification is a working draft; the reference reader comes from the same project.',
      'No ready-made converter from or to other price list formats.',
      'Not in 0.2: several suppliers in one package, quantity break prices, package signatures.',
      'No field for a barcode (GTIN), an ETIM class or packaging.',
    ])}
${h2('start', t('Where to start', 'Par où commencer'))}
<p>${t('Try the reader on an example, with the two repositories side by side.', 'Essayez le lecteur sur un exemple, avec les deux dépôts côte à côte.')}</p>
<pre tabindex="0" style="white-space:pre"><code style="white-space:pre">git clone ${GH}/spec
git clone ${GH}/tools
cd tools/reader
node bin/oqf.js validate ../../spec/examples/pergola/tariff.json
node bin/oqf.js test ../../spec/examples/pergola/tariff.json ../../spec/examples/pergola/cases.json</code></pre>
<p>${t('Then, to write your own:', 'Puis, pour écrire le vôtre :')}</p>
${steps(fr ? [
      ['Les nombres et les expressions', 'Des décimaux exacts, jamais de virgule flottante binaire.'],
      ['Un produit sans composants', 'Les valeurs par défaut, les choix permis, les lignes de prix, sur l’exemple du volet roulant.'],
      ['Les messages, puis les produits dans des produits', 'Les règles et les limites, puis la pergola et le vélo.'],
      ['La suite de conformité', 'Puis dites à quel niveau vous êtes conforme : 1 pour le calcul des prix, 2 avec les commandes.'],
    ] : [
      ['Numbers and expressions', 'Exact decimals, never binary floating point.'],
      ['One product without components', 'Defaults, allowed choices, price lines, on the roller shutter example.'],
      ['Messages, then products inside products', 'Rules and limits, then the pergola and the bicycle.'],
      ['The conformance suite', 'Then state the level you reach: 1 for pricing, 2 with orders.'],
    ])}
<p><a href="${own('/guides/implementing-a-reader/')}">${t('Guide: implementing a reader', 'Guide : écrire un lecteur')}</a> · <a href="${own('/functions/')}">${t('Function reference', 'Référence des fonctions')}</a> · <a href="${own('/guides/comparison/')}">${t('Comparison with the other formats', 'Comparaison avec les autres formats')}</a></p>
${finish({
      title: t('Try, then write', 'Essayez, puis écrivez'),
      lead: t('Open a fictitious product, then look at its JSON and its test cases in the viewer. A question, a point of the text that is not clear, a commercial licence: write to us.',
        'Ouvrez un produit fictif, puis regardez son JSON et ses cas de test dans le visualiseur. Une question, un point du texte qui n’est pas clair, une licence commerciale : écrivez-nous.'),
      tryHref: `/viewer/#example=showcase&amp;product=pg_bio${L.vq}`,
      tryLabel: t('Try a fictitious example', 'Essayer un exemple fictif'),
      write: t('Write to us', 'Nous écrire'), writeHref: mail(t('Software vendor', 'Éditeur de logiciel')),
      warn: t('Do not send a confidential price list.', 'N’envoyez pas de tarif confidentiel.'),
    })}`,
  };
}

export function buildAudiences() {
  const BUILD = { manufacturers, dealers, vendors };
  for (const L of Object.values(ctx.LANGS)) {
    for (const [key, build] of Object.entries(BUILD)) {
      const route = AUDIENCES[key], o = build(L);
      const main = `<p class="meta-line"><a href="${L.base}/#who">← ${esc(L.code === 'fr' ? 'À qui ça sert' : 'Who it is for')}</a></p><h1>${esc(o.h1)}</h1>${o.main}`;
      emit(L, route, page({ L, route, title: o.title, h1: o.h1, desc: o.desc, main, kind: 'website' }));
    }
  }
}
