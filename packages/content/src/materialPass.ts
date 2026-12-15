/**
 * The ROOMATE material pass, as numbers.
 *
 * The main coordinator's style rule of 14 December 2026 (docs/DECISIONS.md):
 * photoreal CC0 bases are allowed only through a ROOMATE material pass:
 * simplified roughness, palette moved onto the world palette, no scanned
 * grime or dirt maps, edges softened, so they sit beside the raccoons as one
 * world. `apps/client/src/scene/materials/materialPass.ts` is the one
 * function that applies it, in the game and in the Asset Gallery; these are
 * its tuning values, here because tuning never lives in system code.
 */

import { PALETTE, PROPS } from './palette.js';

/**
 * Neutrals for streets and structures. The flat's palette has no asphalt,
 * concrete or stone in it, and without them every pavement would be pulled
 * toward a wall or a floor colour. Warm greys, never pure: nothing in the
 * world is #808080.
 */
export const STREET_NEUTRALS = {
  asphalt: '#4b4a48',
  asphaltWorn: '#6b6966',
  concrete: '#a9a59d',
  concretePale: '#cbc7bd',
  stone: '#8d877d',
  brick: '#a7594a',
  metalDark: '#4b4c4e',
  metalPale: '#b0b1ae',
  grass: '#6fa25a',
} as const;

/** Every colour a passed material may be pulled toward. */
export const MATERIAL_PASS_PALETTE: readonly string[] = [
  ...Object.values(PALETTE),
  ...Object.values(PROPS),
  ...Object.values(STREET_NEUTRALS),
];

export interface MaterialPassParams {
  /**
   * How much of a texture's own variation survives, 0 to 1. A scan carries
   * stains, scuffs and baked shadow as colour; at 1 it is untouched, at 0 it
   * is one flat colour. The raccoons are painted flat, so this is low.
   */
  readonly detail: number;
  /**
   * The darkest a texel may be, as a share of the texture's mean brightness.
   * Dirt and grime are the dark outliers of a scan; this lifts them.
   */
  readonly grimeFloor: number;
  /** How far each colour moves toward the world palette, 0 to 1. */
  readonly paletteStrength: number;
  /** How tightly a colour follows its nearest palette colours; higher is tighter. */
  readonly paletteFocus: number;
  /** The one roughness a non-metal surface gets, in place of its scanned map. */
  readonly matteRoughness: number;
  /** The roughness and metalness a metal surface gets. */
  readonly metalRoughness: number;
  readonly metalness: number;
  /** A scanned metalness at or above this is treated as metal. */
  readonly metalThreshold: number;
  /** What is left of the normal map's strength: scanned pores and scratches fade. */
  readonly normalStrength: number;
  /** Reflections of the surroundings: low, because nothing in the world is glossy. */
  readonly environmentStrength: number;
  /** Edges sharper than this many degrees stay hard; the rest are smoothed. */
  readonly creaseAngleDegrees: number;
  /** The longest side a passed colour texture keeps, in pixels. */
  readonly textureSide: number;
}

export const MATERIAL_PASS: MaterialPassParams = {
  detail: 0.6,
  grimeFloor: 0.72,
  paletteStrength: 0.35,
  paletteFocus: 5,
  matteRoughness: 0.82,
  metalRoughness: 0.48,
  metalness: 0.6,
  metalThreshold: 0.5,
  normalStrength: 0.35,
  environmentStrength: 0.45,
  creaseAngleDegrees: 50,
  textureSide: 1024,
};

/**
 * Surfaces the general pass would spoil, and what changes for each.
 *
 * - **glass** must stay smooth and reflective or a window turns to plastic.
 * - **foliage** keeps more of its texture: a leaf's veins and its cut-out
 *   edge are its shape, not grime.
 * - **lamp** is a surface that gives light: its colour is the light's colour
 *   and is barely moved.
 */
export type MaterialPassKind = 'general' | 'glass' | 'foliage' | 'lamp';

export const MATERIAL_PASS_KINDS: Readonly<
  Record<Exclude<MaterialPassKind, 'general'>, Partial<MaterialPassParams>>
> = {
  glass: {
    matteRoughness: 0.12,
    environmentStrength: 1,
    paletteStrength: 0.15,
    normalStrength: 1,
  },
  foliage: {
    detail: 0.8,
    grimeFloor: 0.5,
    paletteStrength: 0.45,
    matteRoughness: 0.9,
    normalStrength: 0.2,
  },
  lamp: {
    detail: 0.85,
    paletteStrength: 0.1,
    matteRoughness: 0.6,
  },
};

/** Words in a material's name that mark it as foliage. */
export const FOLIAGE_NAMES = /leaf|leaves|foliage|frond|petal|grass|plant|fern|ivy|hedge/i;
/** Words in a material's name that mark it as glass. */
export const GLASS_NAMES = /glass|window|windscreen|windshield|pane|lens/i;
