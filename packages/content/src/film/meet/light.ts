/**
 * The film's three house lights the game has no staged look for: a friend's
 * home by day, the breakfast table seen against the sun, and any home full of
 * people after dark, every lamp on. The morning and the dead of night are the game's own (`render/homeLight.ts`).
 */

import {
  DAY_HOME,
  DEAD_OF_NIGHT_HOME,
  MORNING_HOME,
  NIGHT_HOME,
  type HomeLightLook,
  type PracticalLamp,
} from '../../render/homeLight.js';

/** Sun through a friend's big windows: warm, and with an edge to it. */
export const VISIT_LIGHT: HomeLightLook = {
  ...DAY_HOME,
  fillScale: 0.62,
  sunScale: 0.4,
  key: { colour: '#ffd9a6', intensity: 3.4, from: [-5, 5, -8], softness: 2 },
};

const lit = (
  objectId: string,
  height: number,
  intensity: number,
  reach: number,
  shadows = false,
): PracticalLamp => ({ objectId, height, colour: '#ffc583', intensity, reach, shadows });

/**
 * Breakfast: the game's morning with the sun behind them, as it is, and the
 * light the table throws back up into the faces turned to the fifth chair.
 */
export const BREAKFAST_LIGHT: HomeLightLook = {
  ...MORNING_HOME,
  fillScale: 0.92,
  lamps: [...MORNING_HOME.lamps, { ...lit('table', 1.55, 2.6, 3.2), colour: '#ffd9ae' }],
};

/** Supper: a lamp over the table, one by the sofa, one over the hob. Other homes' lamps are skipped. */
export const SUPPER_LIGHT: HomeLightLook = {
  ...NIGHT_HOME,
  fillScale: 0.46,
  key: { colour: '#ffcf9c', intensity: 0.5, from: [-1.5, 8, -8] },
  lamps: [
    /* Flat 3B. */
    lit('table', 2.2, 7, 5, true),
    lit('plant-corner', 2.3, 5, 3.5),
    lit('sofa', 2.3, 7, 5),
    lit('lamp-floor', 1.5, 3, 4.5),
    lit('lamp', 1.2, 2.2, 4),
    lit('cooker', 1.6, 1.6, 3),
    /* The landing outside 3B. */
    lit('mat-3b', 2.3, 9, 6, true),
    lit('mat-3c', 2.3, 8, 6),
    /* Number 4. */
    lit('dining-table', 2.1, 11, 6, true),
    lit('island', 2, 5, 5),
    lit('floor-lamp', 1.5, 3, 4.5),
    lit('lamp-living', 1.1, 2, 3.5),
  ],
};

/** The dead of night with a fridge open: its cold light on whoever stands there, the hob's warm strip behind. */
export const THIEF_LIGHT: HomeLightLook = {
  ...DEAD_OF_NIGHT_HOME,
  fillScale: 0.3,
  key: { colour: '#b9cdf5', intensity: 0.35, from: [-1, 2.6, 6], softness: 2 },
  lamps: [
    ...DEAD_OF_NIGHT_HOME.lamps,
    { ...lit('fridge', 1.35, 4.5, 3.4, true), colour: '#e4efff' },
    lit('cooker', 1.6, 2.4, 3),
    /* What the fridge throws back into the two faces turned from it. */
    { ...lit('table', 1.5, 3.4, 4.5), colour: '#cfe0ff' },
    { ...lit('counter', 1.7, 1.6, 3), colour: '#cfe0ff' },
  ],
};
