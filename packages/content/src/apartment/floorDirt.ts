/**
 * The floor's own dirt: crumbs, dust and fluff that gather where the flat is
 * lived in, and that a broom really moves (the founder, 16 December:
 * "characters cleaning ground and it actually moving").
 *
 * Each patch keeps a dirt level, 0 to 100, in the household
 * (`HouseholdState.floorDirt`). It rises as the flat is lived in, alongside
 * the cleanliness that falls; a sweep pushes every crumb on the patch into a
 * pile, the dustpan takes the pile, and the flat's cleanliness rises by what
 * was swept. The crumbs drawn are a pure function of the patch, its level
 * and the house seed (`packages/sim/src/clean/floorDirt.ts`), so every
 * client sees the same crumbs in the same places.
 */

import type { RoomId } from './types.js';

export interface FloorPatchDef {
  readonly id: string;
  readonly room: RoomId;
  /** The middle of the patch and its half sizes, metres. */
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
  /** Where the pile is swept to: a corner out of the way. */
  readonly pileX: number;
  readonly pileZ: number;
  /** Share of the flat's dirt that lands here: the kitchen gets the most. */
  readonly share: number;
}

export const FLOOR_DIRT = {
  /** Dirt a patch gains per occupant per sim hour, before its share. */
  perOccupantHour: 1.6,
  /** A level the patches start at on a new flat: lived in, not filthy. */
  startLevel: 22,
  maxLevel: 100,
  /** Crumbs drawn on a patch at the full level; fewer as it is cleaner. */
  crumbsAtFull: 110,
  /** Below this level nothing is drawn: a few specks are not dirt. */
  visibleFrom: 4,
  /** Crumb sizes, metres across. */
  crumbMinM: 0.016,
  crumbMaxM: 0.042,
  /** Cleanliness gained per point of dirt swept up: a full patch is worth 14. */
  cleanlinessPerDirt: 0.14,
  /**
   * The sweep, as the action runs: strokes over the first share of the
   * action, the dustpan after it. Each stroke moves every crumb within reach
   * of the broom's head a step towards the pile.
   */
  sweepShare: 0.78,
  strokes: 12,
  /** How far each stroke pushes a crumb, as a share of its way to the pile. */
  strokePush: 0.34,
  /** Crumbs this close to the pile are in it, metres. */
  pileRadiusM: 0.16,
  /** How far ahead of his feet the head rests on the floor, metres. */
  broomAheadM: 0.5,
  /** Grey dust to toast-brown crumb, by each crumb's tone: dark enough to read on a pale rug. */
  colours: { dust: '#7d6f5e', crumb: '#a8743c' },
  /** How far the head swings either side of straight ahead with the lower paw, metres. */
  broomSwingM: 0.32,
} as const;

/**
 * The swept floors of Flat 3B: the kitchen, the living room, the hall, and
 * Bedroom B, the Freeloader's, which the house holds to be its own weather.
 */
export const FLOOR_PATCHES: readonly FloorPatchDef[] = [
  {
    id: 'kitchen',
    room: 'kitchen',
    x: 9.9,
    z: 2.3,
    halfX: 1.2,
    halfZ: 1.1,
    pileX: 8.95,
    pileZ: 1.55,
    share: 0.4,
  },
  {
    id: 'living',
    room: 'living',
    x: 4.4,
    z: 2.9,
    halfX: 1.5,
    halfZ: 0.95,
    pileX: 3.05,
    pileZ: 2.15,
    share: 0.3,
  },
  {
    id: 'hall',
    room: 'hall',
    x: 1.3,
    z: 2.6,
    halfX: 0.8,
    halfZ: 1.2,
    pileX: 1.9,
    pileZ: 1.6,
    share: 0.15,
  },
  {
    id: 'bedroom-b',
    room: 'bedroom-b',
    x: 5.65,
    z: 7.45,
    halfX: 0.5,
    halfZ: 0.8,
    pileX: 5.3,
    pileZ: 6.75,
    share: 0.15,
  },
];

export function floorPatch(id: string): FloorPatchDef | undefined {
  return FLOOR_PATCHES.find((patch) => patch.id === id);
}
