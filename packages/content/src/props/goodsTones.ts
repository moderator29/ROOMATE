/**
 * The colours the shop's goods are made in.
 *
 * One short list for every mug, bottle, cushion and kettle, so a shelf of
 * forty things reads as one shop and sits in the flat's own warm palette
 * (`docs/ART-DIRECTION.md`). A thing names its colourways from these and
 * never writes a hex of its own.
 */
export const GOODS_TONE = {
  /* Warm neutrals. */
  white: '#f4f1ea',
  cream: '#e9e1d3',
  oat: '#d6cab6',
  sand: '#c6b297',
  stone: '#b9b3a9',
  taupe: '#9a8a79',
  /* Darks. */
  graphite: '#4a4c4f',
  charcoal: '#3b3936',
  black: '#22211f',
  /* Metal, drawn as a polished finish. */
  steel: '#c2c5c1',
  chrome: '#e0e2e2',
  brass: '#cfa85a',
  copper: '#c98356',
  /* The accents. */
  sage: '#9caf94',
  deepSage: '#5f7559',
  terracotta: '#c06f4f',
  clay: '#d59c7e',
  blush: '#e7b9a4',
  ochre: '#d1a24e',
  lemon: '#e6c552',
  tomato: '#b9442f',
  /* The strong ones: deeper than they look, because the game's light lifts and softens them. */
  cobalt: '#1f4f9e',
  mustard: '#cf8f14',
  forest: '#24502f',
  brick: '#a33a20',
  ink: '#34425a',
  blue: '#a2b6c4',
  sky: '#6f9ab8',
  teal: '#4f8a8b',
  plum: '#6d4a5e',
  /* What grows, and what it grows in. */
  leaf: '#4d7440',
  leafDark: '#33532c',
  leafLight: '#7fa45a',
  soil: '#4a3a2e',
  pot: '#c2614a',
  /* Wood, paper and card. */
  oak: '#c79a63',
  walnut: '#7a5236',
  rattan: '#c9ab7a',
  card: '#b88f63',
  paper: '#f2eee6',
  vellum: '#eadfc4',
  /* Wax, glass and what is in the bottle. */
  wax: '#f1e6cf',
  glass: '#d6e7ea',
  amber: '#b8742c',
  /* A bulb that is off. */
  bulb: '#fff3d8',
  /* Lit: a sign's tube, a small screen. */
  neonPink: '#ff5d7e',
  neonBlue: '#5dc8ff',
  neonGold: '#ffc14d',
  screen: '#8fe0d0',
} as const;

export type GoodsTone = keyof typeof GOODS_TONE;
