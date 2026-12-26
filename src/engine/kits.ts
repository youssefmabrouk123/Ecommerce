/**
 * The kits on sale. A kit is a box of bricks in five colors, sorted from the
 * darkest (1) to the lightest (5). The number is printed on each bag.
 *
 * Match `hex` to the real bricks from your supplier: previews and guides use it.
 */
export type KitId = 'pop' | 'sidi-bou' | 'carthage' | 'noir-blanc';

export interface BrickColor {
  name: string;
  hex: string;
}
export interface Kit {
  id: KitId;
  name: string;
  tagline: string;
  colors: readonly [BrickColor, BrickColor, BrickColor, BrickColor, BrickColor];
}

/** Studs per side of the baseplate. */
export const GRID = 50;
/** Bricks per color in the box. */
export const PER_COLOR = 700;
export const COLORS = 5;
export const STUDS = GRID * GRID;
export const BRICKS = PER_COLOR * COLORS;
/** Studs per side of a building section. */
export const SECTION = 10;

export const KITS: readonly Kit[] = [
  {
    id: 'pop',
    name: 'Pop',
    tagline: 'Rose, corail et bleu nuit',
    colors: [
      { name: 'noir', hex: '#17161d' },
      { name: 'bleu nuit', hex: '#27365f' },
      { name: 'rose vif', hex: '#e23a74' },
      { name: 'corail', hex: '#ff8c61' },
      { name: 'pêche', hex: '#fbd9c5' },
    ],
  },
  {
    id: 'sidi-bou',
    name: 'Sidi Bou',
    tagline: 'Les bleus des portes et le blanc de la chaux',
    colors: [
      { name: 'bleu encre', hex: '#0c1636' },
      { name: 'bleu porte', hex: '#1746a2' },
      { name: 'azur', hex: '#3f8fdc' },
      { name: 'bleu ciel', hex: '#a6d3ee' },
      { name: 'blanc chaux', hex: '#f8f7f2' },
    ],
  },
  {
    id: 'carthage',
    name: 'Carthage',
    tagline: 'Les tons des mosaïques antiques',
    colors: [
      { name: 'basalte', hex: '#221715' },
      { name: 'brun', hex: '#71311f' },
      { name: 'terre cuite', hex: '#c45f35' },
      { name: 'ocre', hex: '#e8b463' },
      { name: 'ivoire', hex: '#f8eed6' },
    ],
  },
  {
    id: 'noir-blanc',
    name: 'Noir et blanc',
    tagline: 'Cinq gris, comme un tirage photo',
    colors: [
      { name: 'noir', hex: '#141416' },
      { name: 'anthracite', hex: '#4a4b50' },
      { name: 'gris', hex: '#85878d' },
      { name: 'gris clair', hex: '#bdbfc4' },
      { name: 'blanc', hex: '#f5f5f3' },
    ],
  },
];

export const isKitId = (value: unknown): value is KitId => KITS.some((k) => k.id === value);
export const getKit = (id: KitId): Kit => KITS.find((k) => k.id === id)!;
