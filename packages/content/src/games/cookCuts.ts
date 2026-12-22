/**
 * What each thing from the shop is on the chopping board: whatever he
 * bought is what he cuts up. A food with no row here goes in the pan as it
 * is, out of its tin or its packet.
 *
 * A row is only looks. Every load has the same slices, weight and heat
 * whatever it is (`boardFor` in `packages/sim/src/games/cooking.ts`), so no
 * shopping makes the game harder.
 */

import type { FoodTag } from '../larder/food.js';

/** The shapes the client can cut. A food without its own takes the nearest. */
export type CutForm =
  | 'taper'
  | 'log'
  | 'round'
  | 'pepper'
  | 'mushroom'
  | 'tuber'
  | 'spindle'
  | 'stalks'
  | 'pods'
  | 'leaves'
  | 'bulb'
  | 'berry'
  | 'knob'
  | 'banana'
  | 'block';

/** What the skin has on it, where streaks and spots would not say what it is. */
export type CutMarks = 'kernels' | 'diamonds' | 'pips' | 'stripes';

/** What the knife finds inside. */
export type CutFace =
  'core' | 'rings' | 'ribs' | 'plain' | 'seeds' | 'segments' | 'layers' | 'star';

export interface CookCut {
  readonly form: CutForm;
  readonly face: CutFace;
  readonly skin: string;
  /** The skin at its other end, or in its marks. */
  readonly skinToo: string;
  readonly flesh: string;
  /** The heart of it: seeds, rings, the core. */
  readonly heart: string;
  readonly marks?: CutMarks;
}

const cut = (
  form: CutForm,
  face: CutFace,
  skin: string,
  skinToo: string,
  flesh: string,
  heart: string,
  marks?: CutMarks,
): CookCut => ({
  form,
  face,
  skin,
  skinToo,
  flesh,
  heart,
  ...(marks === undefined ? {} : { marks }),
});

export const COOK_CUTS: Readonly<Record<string, CookCut>> = {
  'carrot-bunch': cut('taper', 'core', '#e8681a', '#c9500a', '#f58a35', '#ffb458'),
  'white-onion': cut('round', 'rings', '#dfae62', '#c58a3e', '#f8f3e2', '#b9c79a'),
  'mushroom-box': cut('mushroom', 'plain', '#ecdcc0', '#c99a68', '#fbf3e2', '#b08a68'),
  'potato-sack': cut('tuber', 'plain', '#c79a5c', '#8a6234', '#f6e3a4', '#eed48a'),
  'sweet-potato': cut('spindle', 'plain', '#8c352e', '#66231c', '#ff9d2e', '#ffb552'),
  'spring-onion': cut('stalks', 'layers', '#fbf9ec', '#4f9a3e', '#eef5cf', '#a9cc74'),
  'bell-pepper': cut('pepper', 'ribs', '#d42a1c', '#a81a12', '#e8573a', '#f7dfae'),
  'sweet-banana': cut('banana', 'star', '#f6cc33', '#8a6a24', '#fdf0c4', '#c9a86a'),

  'red-tomato': cut('round', 'segments', '#d8301e', '#b32014', '#f0644a', '#e8b04a'),
  'leafy-greens': cut('leaves', 'rings', '#3f8a35', '#235f25', '#cfe39a', '#5c9a3e'),
  'white-cabbage': cut('round', 'rings', '#b9d18a', '#8fb35e', '#f2f5d8', '#c4d79a'),
  'lettuce-head': cut('round', 'rings', '#7fb84a', '#4f8f30', '#e6f2b8', '#9ccb62'),
  'okra-pods': cut('pods', 'star', '#7fae48', '#557f2c', '#e2ecb8', '#8fae5a'),
  'green-beans': cut('pods', 'core', '#4f9a3a', '#3a7a2a', '#a8d07a', '#dcecb0'),
  aubergine: cut('spindle', 'seeds', '#4a2350', '#33163a', '#f1ead0', '#b89a6a'),
  cucumber: cut('log', 'seeds', '#3f7d35', '#2c5f28', '#dcedb4', '#f2f6dc'),
  'pumpkin-wedge': cut('tuber', 'plain', '#d98a2c', '#8a7a3a', '#f7a63a', '#e8902a'),
  beetroot: cut('round', 'rings', '#5e1a34', '#3f1024', '#a02350', '#c84a78'),
  'corn-cobs': cut('log', 'core', '#f4c632', '#c98f14', '#fbe48a', '#efe6c8', 'kernels'),
  'avocado-pair': cut('tuber', 'core', '#3a4a26', '#26341a', '#cfdc7a', '#7a4a26'),

  'yam-tuber': cut('spindle', 'plain', '#7a5638', '#543a24', '#f6eed8', '#e8dcc0'),
  'cassava-root': cut('spindle', 'core', '#6b4a32', '#4a3222', '#fbf6ea', '#e4dcc8'),
  'green-plantain': cut('banana', 'star', '#6f9a3a', '#4c7228', '#f6e6b4', '#d4b878'),
  'ripe-plantain': cut('banana', 'star', '#e8b02c', '#5a3c1c', '#fbdc92', '#c99a4c'),
  'bread-loaf': cut('block', 'plain', '#b87434', '#8f5422', '#f4dfb4', '#e8cc98'),
  'sliced-bread': cut('block', 'plain', '#c98844', '#a0662c', '#faeccb', '#efdcb0'),

  'block-cheese': cut('block', 'plain', '#f2b632', '#dc9a1e', '#f9cd5c', '#eebc44'),

  'garlic-bulb': cut('bulb', 'segments', '#f6efe2', '#b98fae', '#fdf9ec', '#d8c89a'),
  'ginger-root': cut('knob', 'core', '#c8a468', '#8f6a34', '#f2d878', '#e2c258'),
  'chilli-pepper': cut('taper', 'seeds', '#cf2016', '#9c120c', '#ec5a3c', '#f6e2b0'),
  'lemon-pair': cut('round', 'segments', '#f6d42c', '#dcb818', '#fbe97a', '#fdf6d0'),
  'lime-pair': cut('round', 'segments', '#6fae34', '#4f8a24', '#cfe68a', '#f2f8d8'),
  'fresh-herbs': cut('leaves', 'rings', '#4f9f3a', '#2a6a28', '#9cc968', '#3f8230'),

  'mango-fruit': cut('tuber', 'plain', '#ef9a2a', '#d6502c', '#fbb732', '#f4a426'),
  'pineapple-whole': cut('log', 'segments', '#c98a2a', '#6a4a18', '#f9de5c', '#f4eaa0', 'diamonds'),
  'strawberry-punnet': cut('berry', 'core', '#d8261e', '#fbe08a', '#ee5a48', '#fbdcc8', 'pips'),
  'apple-bag': cut('round', 'star', '#c4281f', '#e0b23e', '#fbf3d4', '#8a5a30'),
  'orange-net': cut('round', 'segments', '#f08a1e', '#d9730f', '#f9a63a', '#fde2a8'),
  'papaya-fruit': cut('spindle', 'seeds', '#e8a83a', '#7a9a3a', '#f4803c', '#2f2a26'),
  'guava-fruit': cut('round', 'seeds', '#c4cf58', '#9aad3a', '#f4848a', '#fbe0b4'),
  'watermelon-half': cut('round', 'seeds', '#5aa845', '#1f5a26', '#ee4a4a', '#2a1a18', 'stripes'),
};

/** What the flat has in the back of a cupboard, when nothing bought can be cut. */
export const COOK_CUTS_SPARE: Readonly<Record<FoodTag, string>> = {
  starch: 'potato-sack',
  veg: 'carrot-bunch',
  protein: 'block-cheese',
  fat: 'white-onion',
  flavour: 'white-onion',
  sweet: 'sweet-banana',
  drink: 'sweet-banana',
};

/** What comes out of a tin or a packet, lying in the pan under what he cuts. Looks only. */
export interface CookTip {
  readonly bits: 'grain' | 'bean' | 'tube' | null;
  readonly colour: string;
  /** The sauce it came in, if it came in one. */
  readonly sauce: string | null;
}

const bits = (
  kind: 'grain' | 'bean' | 'tube',
  colour: string,
  sauce: string | null = null,
): CookTip => ({
  bits: kind,
  colour,
  sauce,
});
const sauce = (colour: string): CookTip => ({ bits: null, colour, sauce: colour });

export const COOK_TIPS: Readonly<Record<string, CookTip>> = {
  'long-rice': bits('grain', '#f6f1e2'),
  'dried-pasta': bits('tube', '#f0c860'),
  'instant-noodle-pack': bits('tube', '#f2d078'),
  'rolled-oats': bits('grain', '#e4cfa0'),
  'maize-meal': bits('grain', '#f2cf6a'),
  'semolina-bag': bits('grain', '#f0dca8'),
  'plain-flour': bits('grain', '#fbf6ea'),
  'dried-beans': bits('bean', '#8a3a2c'),
  'tinned-beans': bits('bean', '#d8783a', '#b8431c'),
  'tinned-fish': bits('bean', '#d8a898'),
  'dried-fish': bits('bean', '#b8946a'),
  'eggs-dozen': bits('bean', '#f8dc6a'),
  groundnuts: bits('bean', '#d8a468'),
  'grape-bunch': bits('bean', '#7a3a6a'),
  'peanut-butter': sauce('#b8743a'),
  'tinned-tomatoes': sauce('#c4281c'),
  'tomato-paste': sauce('#a81c14'),
  'soy-sauce': sauce('#3a1c10'),
  'hot-sauce': sauce('#c8341c'),
  'honey-jar': sauce('#d98a12'),
  'jam-jar': sauce('#a01830'),
  'curry-powder': sauce('#c98a1c'),
  'stock-cubes': sauce('#8a5a28'),
};
