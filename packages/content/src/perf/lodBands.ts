/**
 * Where a character drops to a cheaper level of detail, in metres from the
 * camera, per device tier.
 *
 * Quality first (the founder, 14 December: "LODs and stand-ins must never be
 * visible as pops or blobs in a frame"). Set from side-by-side renders at a
 * phone's 844x390 at 2x (`docs/screens/perf/character-lods/nurse-at-9m.jpg` and `-24m.jpg`):
 * at 9 m LOD1 (about 4,850 triangles) cannot be told from the full model;
 * LOD2 (about 2,450) is held back to 24 m, where a raccoon is a figure
 * about a seventh of the screen's height and its simplified seams vanish. The hysteresis keeps a raccoon
 * walking along a boundary from flicking between two meshes.
 */

import type { DeviceTier } from './budgets.js';

export interface LodBands {
  /** LOD1 from here. */
  readonly lod1M: number;
  /** LOD2 from here. */
  readonly lod2M: number;
  /** How far past a boundary a character keeps the level it had. */
  readonly hysteresisM: number;
}

export const CHARACTER_LOD_BANDS: Readonly<Record<DeviceTier, LodBands>> = {
  low: { lod1M: 7, lod2M: 16, hysteresisM: 1 },
  mid: { lod1M: 9, lod2M: 24, hysteresisM: 1.5 },
  high: { lod1M: 14, lod2M: 34, hysteresisM: 2 },
};

/**
 * How far from the camera a raccoon in a public room still throws a shadow of
 * his own shape. Past it, and past the edge of the sun's map, he stands on a
 * soft shade (`scene/home/BodyShades.tsx`), which comes up over `easeM` so
 * the change is not a blink. At ten metres he is a tenth of an upright phone.
 */
export const ROOM_SHADOW = { ownWithinM: 10, easeM: 2, shade: 0.45 } as const;

/**
 * The same for passers-by, who are eight at a time and nobody's own raccoon:
 * only those at arm's length of the player are drawn in full. The street lens
 * is wide, so at 6 m somebody is about a seventh of an upright phone, and at
 * 8 m, where the far copy may take over for the rest, a tenth.
 */
export const CROWD_LOD_BANDS: Readonly<Record<DeviceTier, LodBands>> = {
  low: { lod1M: 4.5, lod2M: 7, hysteresisM: 0.8 },
  mid: { lod1M: 5, lod2M: 7.5, hysteresisM: 0.8 },
  high: { lod1M: 9, lod2M: 24, hysteresisM: 1.5 },
};

/**
 * Raccoons in one picture before any of them is worth a lighter body. Each
 * lighter body is two more files, some 300 KB: the flat's four, every one of
 * them past the first boundary once the camera stood further back, cost a new
 * player 0.9 MB before he could move, to spare the card very little.
 */
export const LOD_WORTH_FETCHING = 6;

/** Passers-by always are: a street is where the card is short, and a small phone draws only four near ones. */
export const CROWD_LOD_WORTH_FETCHING = 1;

/** 0, 1 or 2: the level for a character this far away, given the level it has now. */
export function lodLevelFor(distanceM: number, current: 0 | 1 | 2, bands: LodBands): 0 | 1 | 2 {
  const { lod1M, lod2M, hysteresisM } = bands;
  /* Moving to a farther level needs the boundary plus the margin; coming back needs it minus. */
  const to1 = current >= 1 ? lod1M - hysteresisM : lod1M + hysteresisM;
  const to2 = current >= 2 ? lod2M - hysteresisM : lod2M + hysteresisM;
  if (distanceM >= to2) return 2;
  if (distanceM >= to1) return 1;
  return 0;
}
