// The products shown by the home page carousel and by the product pages, and the configuration each one starts from.
// Shared by make-carousel.mjs and build-pages.mjs, so that a page always shows the price of its slide.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const json = (p) => JSON.parse(readFileSync(p, 'utf8'));

// [key, example folder, product, input (a case id of the example, an input, or null for the defaults), [name en, fr], [trade en, fr], gallery image]
export const SLIDES = [
  ['window', 'showcase', 'win_comfort', null, ['Window', 'Fenêtre'], ['Joinery', 'Menuiserie'], 'window'],
  ['pergola', 'pergola', 'pergola', 'p2-pergola-with-screens', ['Pergola with screens', 'Pergola avec stores'], ['Outdoor', 'Extérieur'], 'pergola'],
  ['car', 'car', 'sedan', 'c4-premium-pack-price-changes', ['Sedan, trims and packs', 'Berline, finitions et packs'], ['Automotive', 'Automobile'], 'ex-car'],
  ['kitchen', 'kitchen-cabinet', 'base_unit', 'k2-another-front-product', ['Kitchen cabinet', 'Meuble de cuisine'], ['Furniture', 'Mobilier'], 'ex-kitchen-cabinet'],
  ['bicycle', 'bicycle', 'city_bike', { product: 'city_bike', values: { colour: 'red' }, components: { bags: [{ product: 'pannier' }, { product: 'pannier' }] } }, ['City bike', 'Vélo de ville'], ['Cycles', 'Cycles'], 'ex-bicycle'],
  ['garage', 'showcase', 'gd_comfort', null, ['Garage door', 'Porte de garage'], ['Joinery', 'Menuiserie'], 'garage-door'],
  ['wardrobe', 'fitted-wardrobe', 'wardrobe', 'w2-four-bays-mirror', ['Fitted wardrobe', 'Dressing sur mesure'], ['Furniture', 'Mobilier'], 'ex-fitted-wardrobe'],
  ['shutter', 'showcase', 'rs_comfort', null, ['Roller shutter', 'Volet roulant'], ['Closures', 'Fermetures'], 'roller-shutter'],
  ['bench', 'office-bench', 'bench', 'o2-six-seats-electric', ['Office bench', 'Bench de bureau'], ['Office', 'Bureau'], 'ex-office-bench'],
  ['awning', 'showcase', 'aw_comfort', null, ['Awning', 'Store banne'], ['Sun protection', 'Protection solaire'], 'awning'],
  ['vanity', 'bathroom-vanity', 'vanity_unit', 'b2-double-basin-and-cabinet', ['Bathroom vanity', 'Meuble de salle de bain'], ['Furniture', 'Mobilier'], 'ex-bathroom-vanity'],
  ['door', 'showcase', 'door_premium', null, ['Entrance door', 'Porte d’entrée'], ['Joinery', 'Menuiserie'], 'entrance-door'],
  ['gate', 'showcase', 'gt_complete', null, ['Gate', 'Portail'], ['Outdoor', 'Extérieur'], 'gate'],
  ['blind', 'showcase', 'vb_comfort', null, ['Venetian blind', 'Store vénitien'], ['Sun protection', 'Protection solaire'], 'venetian-blind'],
  ['swing', 'showcase', 'sw_comfort', null, ['Swing shutter', 'Volet battant'], ['Closures', 'Fermetures'], 'swing-shutter'],
  ['zip', 'showcase', 'zs_comfort', null, ['Zip screen', 'Brise-soleil zip'], ['Sun protection', 'Protection solaire'], 'zip-screen'],
  ['insect', 'showcase', 'is_comfort', null, ['Insect screen', 'Moustiquaire'], ['Closures', 'Fermetures'], 'insect-screen'],
];

// the input of a slide: a case of the example, the one written above, or the defaults
export const inputOf = (root, dir, product, input) => typeof input === 'string'
  ? json(join(root, 'spec/examples', dir, 'cases.json')).cases.find((c) => c.id === input).input
  : input ?? { product, values: {} };
