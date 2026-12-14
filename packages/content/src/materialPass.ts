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
  asphalt: '#4c4d4a',
  asphaltWorn: '#6a6b66',
  concrete: '#a8a59c',
  concretePale: '#c9c5ba',
  stone: '#8c877c',
  brick: '#a7594a',
  metalDark: '#4a4d50',
  metalPale: '#aeb2ae',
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
  detail: 0.55,
  grimeFloor: 0.72,
  paletteStrength: 0.4,
  paletteFocus: 3,
  matteRoughness: 0.82,
  metalRoughness: 0.48,
  metalness: 0.6,
  metalThreshold: 0.5,
  normalStrength: 0.35,
  environmentStrength: 0.45,
  creaseAngleDegrees: 50,
  textureSide: 1024,
};
