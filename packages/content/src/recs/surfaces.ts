/**
 * The surfaces the recommendation modules are built from.
 *
 * `docs/research/QUALITY-BOARD.md`: "Every surface has a material. Nothing is
 * one flat colour." Each entry is a colour, the pattern drawn into it (joints,
 * boards, courses, grain) at a true size in metres, and how it takes light.
 * The modules name surfaces; they never carry a colour of their own.
 *
 * The palette follows the residential board: cream render or timber over a
 * charcoal or stone base, black frames, bronze screens, pale stone paving.
 */

export type SurfacePattern =
  | 'grain'
  | 'slabs'
  | 'bands'
  | 'boards'
  | 'slats'
  | 'brick'
  | 'ashlar'
  | 'tiles'
  | 'leaf'
  | 'plain';

/**
 * `solid` is lit. `glass` is lit and seen through. `glow` shines by itself
 * after dark (a lit room, a lamp head). `card` is the pool of light a lamp
 * throws, drawn as light and never as a real light.
 */
export type SurfaceKind = 'solid' | 'glass' | 'glow' | 'card';

export interface SurfaceDef {
  readonly colour: string;
  readonly pattern: SurfacePattern;
  /** Size of one repeat of the pattern, metres. */
  readonly tile: number;
  readonly roughness: number;
  readonly metalness: number;
  readonly kind: SurfaceKind;
  /** For `glow`: how bright by day, 0 to 1. A lamp head is dark by day; a pool floor is not. */
  readonly dayGlow?: number;
}

const solid = (
  colour: string,
  pattern: SurfacePattern,
  tile: number,
  roughness = 0.9,
  metalness = 0,
): SurfaceDef => ({ colour, pattern, tile, roughness, metalness, kind: 'solid' });

export const RECS_SURFACES = {
  /* Roads. */
  asphalt: solid('#4a4c50', 'grain', 3, 0.95),
  asphaltDark: solid('#35373b', 'grain', 3, 0.9),
  asphaltOld: solid('#5d5c59', 'grain', 2, 1),
  cycleRed: solid('#a85a48', 'grain', 2.5, 0.95),
  paintWhite: solid('#e9e7df', 'grain', 1.5, 0.8),
  paintYellow: solid('#d9b23c', 'grain', 1.5, 0.8),
  tactile: solid('#c9a84a', 'tiles', 0.4, 0.85),
  /* Pavements and paving. */
  paving: solid('#b9b6ad', 'slabs', 1.2, 0.9),
  pavingStone: solid('#cfcabd', 'slabs', 2.4, 0.8),
  pavers: solid('#a9a49a', 'bands', 1.6, 0.85),
  setts: solid('#8b877f', 'tiles', 0.6, 0.95),
  kerbStone: solid('#c4c1b8', 'ashlar', 1.8, 0.75),
  concrete: solid('#bdb9ae', 'grain', 2.5, 0.9),
  ironDark: solid('#2b2d30', 'tiles', 0.3, 0.6, 0.6),
  /* Ground by use. */
  lawn: solid('#6f9a54', 'leaf', 2, 1),
  mulch: solid('#5a4636', 'grain', 0.8, 1),
  gravel: solid('#b3aa98', 'grain', 0.6, 1),
  soil: solid('#4a3a2c', 'grain', 0.8, 1),
  deck: solid('#a87f58', 'boards', 1.4, 0.7),
  /* Walls. */
  renderCream: solid('#ece3cf', 'grain', 3, 0.92),
  renderWhite: solid('#f3f0e8', 'grain', 3, 0.92),
  renderGrey: solid('#b7b9b6', 'grain', 3, 0.92),
  timber: solid('#b07a4c', 'slats', 1.2, 0.7),
  timberDark: solid('#6b4a33', 'slats', 1.2, 0.7),
  brickDark: solid('#4c4a4b', 'brick', 1.2, 0.9),
  brickRed: solid('#9a5a46', 'brick', 1.2, 0.9),
  stonePale: solid('#d8cfbd', 'ashlar', 1.8, 0.8),
  stoneCharcoal: solid('#45464a', 'ashlar', 1.8, 0.8),
  bronze: solid('#8a6a45', 'slats', 0.5, 0.45, 0.7),
  metalDark: solid('#232427', 'plain', 1, 0.5, 0.6),
  steel: solid('#b9bcc0', 'plain', 1, 0.35, 0.85),
  roofDark: solid('#3a3b3e', 'grain', 2, 0.95),
  roofTile: solid('#7c5a48', 'bands', 0.7, 0.9),
  /* Indoors. */
  oak: solid('#c9a376', 'boards', 1.6, 0.55),
  plaster: solid('#f1ece2', 'grain', 3, 0.95),
  oakSlat: solid('#b98d5c', 'slats', 0.6, 0.6),
  rug: solid('#d9cdb8', 'tiles', 0.5, 1),
  marble: solid('#e9e6df', 'slabs', 2.4, 0.25),
  rubber: solid('#3b4148', 'tiles', 1, 0.9),
  courtGreen: solid('#3f7f6a', 'grain', 3, 0.85),
  courtBlue: solid('#3d6f9c', 'grain', 3, 0.85),
  /* The far city: a grid that reads as floors and bays from a long way off. */
  towerFar: solid('#aab6c2', 'tiles', 14, 0.5, 0.2),
  towerFarWarm: solid('#c9c2b4', 'ashlar', 12, 0.7),
  /* Pools. */
  poolTile: solid('#58c4c9', 'tiles', 0.6, 0.35),
  poolCoping: solid('#e2dccd', 'slabs', 1.2, 0.7),
  /* Planting. */
  hedge: solid('#4f7d43', 'leaf', 1, 1),
  leaf: solid('#5f9148', 'leaf', 1.2, 1),
  leafDark: solid('#3f6a3b', 'leaf', 1.2, 1),
  leafPalm: solid('#5c8f4a', 'slats', 0.5, 0.9),
  leafBroad: solid('#3d7a45', 'leaf', 0.8, 0.85),
  pine: solid('#35583b', 'leaf', 0.7, 1),
  bloom: solid('#d98f8a', 'leaf', 0.5, 1),
  trunk: solid('#6e5744', 'slats', 0.4, 1),
  trunkPalm: solid('#8a7660', 'bands', 0.5, 1),
  /* Soft things. */
  fabricCream: solid('#efe6d4', 'grain', 0.6, 1),
  fabricTerracotta: solid('#c8643c', 'grain', 0.6, 1),
  fabricTeal: solid('#3f8f8a', 'grain', 0.6, 1),
  fabricCharcoal: solid('#3c3d42', 'grain', 0.6, 1),
  /* Glass. */
  glass: {
    colour: '#2c3a40',
    pattern: 'plain',
    tile: 1,
    roughness: 0.06,
    metalness: 0.5,
    kind: 'glass',
  },
  glassRail: {
    colour: '#a9c6c9',
    pattern: 'plain',
    tile: 1,
    roughness: 0.05,
    metalness: 0.3,
    kind: 'glass',
  },
  /* Things that shine. Interior light is about 2700 K (W-05). */
  glowWarm: {
    colour: '#ffb466',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'glow',
    dayGlow: 0.12,
  },
  glowLamp: {
    colour: '#ffd9a0',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'glow',
    dayGlow: 0.2,
  },
  glowCool: {
    colour: '#dfe9ff',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'glow',
    dayGlow: 0.2,
  },
  glowPool: {
    colour: '#7ff0ee',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'glow',
    dayGlow: 0.25,
  },
  glowFire: {
    colour: '#ff8a3c',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'glow',
    dayGlow: 0.5,
  },
  cardWarm: {
    colour: '#ffb870',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'card',
  },
  cardCool: {
    colour: '#cfe0ff',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'card',
  },
  cardPool: {
    colour: '#66e6e0',
    pattern: 'plain',
    tile: 1,
    roughness: 1,
    metalness: 0,
    kind: 'card',
  },
} as const satisfies Record<string, SurfaceDef>;

export type RecsSurfaceId = keyof typeof RECS_SURFACES;

/** How strong a pattern's darkest line is, 0 to 1. One number, so no surface shouts. */
export const SURFACE_PATTERN_DEPTH = 0.3;

/** Pixels across one pattern texture. */
export const SURFACE_TEXTURE_SIZE = 256;
