/**
 * Where and when Lane 29's sounds play: the tuning the client's audio hooks
 * read. Every number that decides a mix lives here (`CLAUDE.md` §8).
 *
 * `docs/design/SOUND-CATALOGUE.md` explains each table in words.
 */

import type { AudioLevelName } from '../audio.js';
import type { PortalKind } from '../building/types.js';
import type { WeatherId } from '../city/crowd.js';

// --- Footsteps -------------------------------------------------------------

/** What is underfoot, indoors and out. */
export type FloorSurface = 'board' | 'tile' | 'rug' | 'stone' | 'tarmac' | 'grass';

/**
 * What is on the feet. Barefoot is the default (decision of 10 December):
 * a raccoon only sounds like shoes once the wardrobe says he wears some.
 */
export type Footwear = 'barefoot' | 'shoes';

export interface StepSound {
  readonly walk: AudioLevelName;
  readonly run: AudioLevelName;
  /** Multiplies the rate: tarmac is the paving step a shade duller. */
  readonly rate?: number;
  /** Multiplies the level on top of the sound's own. */
  readonly gain?: number;
}

export const FOOTSTEP_SOUND: Readonly<Record<Footwear, Readonly<Record<FloorSurface, StepSound>>>> =
  {
    barefoot: {
      board: { walk: 'padBoard', run: 'padBoard' },
      tile: { walk: 'padTile', run: 'padTile' },
      rug: { walk: 'padRug', run: 'padRug' },
      stone: { walk: 'padStone', run: 'padStone' },
      tarmac: { walk: 'padStone', run: 'padStone', rate: 0.9, gain: 0.85 },
      grass: { walk: 'padGrass', run: 'padGrass' },
    },
    shoes: {
      board: { walk: 'stepWalk', run: 'stepRun' },
      tile: { walk: 'stepTileWalk', run: 'stepTileRun' },
      rug: { walk: 'stepRugWalk', run: 'stepRugRun' },
      stone: { walk: 'stepTileWalk', run: 'stepTileRun' },
      tarmac: { walk: 'stepWalk', run: 'stepRun' },
      grass: { walk: 'stepRugWalk', run: 'stepRugRun' },
    },
  };

/**
 * A barefoot run is the same pad landing harder: a little louder and a
 * little higher, rather than a second recording.
 */
export const BAREFOOT_RUN = { gain: 1.25, rate: 1.05 } as const;

// --- Crossings: doors, stairs and the lift ---------------------------------

/**
 * One sound in a crossing. `at` is when it plays: on setting off, or as the
 * hold ends and the new place is revealed. `delay` is seconds after that.
 * `every` repeats it through the hold (the steps on a stair).
 */
export interface CrossingCue {
  readonly sound: AudioLevelName;
  readonly at: 'start' | 'end';
  readonly delay?: number;
  readonly gain?: number;
  readonly every?: number;
}

/** What each kind of crossing sounds like, when no portal says otherwise. */
export const CROSSING_CUES: Readonly<Record<PortalKind, readonly CrossingCue[]>> = {
  door: [
    { sound: 'frontDoorKnob', at: 'start' },
    { sound: 'doorOpen', at: 'start', delay: 0.12 },
    { sound: 'doorClose', at: 'end' },
  ],
  stair: [{ sound: 'padTile', at: 'start', every: 0.36, gain: 0.8 }],
  lift: [
    { sound: 'liftDoorClose', at: 'start' },
    { sound: 'liftDing', at: 'end' },
    { sound: 'liftDoorOpen', at: 'end', delay: 0.3 },
  ],
  street: [
    { sound: 'doorOpen', at: 'start' },
    { sound: 'doorClose', at: 'end' },
  ],
};

const GLASS: readonly CrossingCue[] = [
  { sound: 'glassDoorOpen', at: 'start' },
  { sound: 'glassDoorClose', at: 'end' },
];
const SHOP: readonly CrossingCue[] = [...GLASS, { sound: 'shopBell', at: 'start', delay: 0.15 }];
const FRONT_DOOR: readonly CrossingCue[] = [
  { sound: 'frontDoorKnob', at: 'start' },
  { sound: 'doorOpen', at: 'start', delay: 0.1 },
  { sound: 'doorClose', at: 'end', gain: 1.15 },
];

/** Portals whose door is not the kind's default, by portal id. */
export const CROSSING_CUES_BY_PORTAL: Readonly<Record<string, readonly CrossingCue[]>> = {
  // The grocer has a bell over a glass door; the Mend a plain glass one.
  'street-grocer': SHOP,
  'grocer-out': SHOP,
  'street-mend': GLASS,
  'mend-out': GLASS,
  // Number 14's street door is heavy and closes behind you.
  'street-home': FRONT_DOOR,
  'ground-street': FRONT_DOOR,
  // Home: the key turns before the door opens.
  'third-home': [
    { sound: 'doorUnlock', at: 'start' },
    { sound: 'doorOpen', at: 'start', delay: 0.35 },
    { sound: 'doorClose', at: 'end' },
  ],
};

// --- Appliances -------------------------------------------------------------

/**
 * Objects that hum while they stand in a room, by object kind. Heard
 * within `reach` metres of the raccoon, full at `near` and fading to
 * nothing at `reach`. The fridge is not here: Flat 3B's room tone rides it.
 */
export interface ApplianceSound {
  readonly sound: AudioLevelName;
  readonly near: number;
  readonly reach: number;
  /** Its own level against the loop's, where one loop serves two objects. */
  readonly gain?: number;
}

export const APPLIANCE_SOUND: Readonly<Record<string, ApplianceSound>> = {
  'desk-fan': { sound: 'fanLoop', near: 1.2, reach: 6 },
  // A vending machine is a compressor and a fan behind a panel: the fan, lower.
  'vending-machine': { sound: 'fanLoop', near: 0.8, reach: 5, gain: 0.55 },
};

// --- Weather ----------------------------------------------------------------

/** The wind beds out of doors, by the day's weather, 0 to 1. */
export const WIND_BED: Readonly<Record<WeatherId, { readonly light: number; readonly strong: number }>> =
  {
    bright: { light: 0.12, strong: 0 },
    overcast: { light: 0.6, strong: 0.1 },
    rain: { light: 0.25, strong: 0.6 },
  };

/** Wind drops at night: the city's air is stillest between these hours. */
export const WIND_NIGHT = { from: 22, to: 6, factor: 0.7 } as const;

// --- Night beds -----------------------------------------------------------------

/**
 * When a district's night bed takes over from its day bed (fractional sim
 * hours). It rises across `rise`, holds, and falls across `fall`. The day
 * bed does not simply turn down: it hands over, keeping `dayFloor` of
 * itself so the far traffic never quite stops (`docs/design/SOUND.md` §5).
 */
export const NIGHT_BED = {
  rise: [20, 22.5] as const,
  fall: [4, 6.5] as const,
  dayFloor: 0.35,
} as const;

// --- Fairlight Square ---------------------------------------------------------

/**
 * The square's own bed: trees and birds over it by day, and the fountain at
 * its centre. Gains fall off with distance so the square is heard as a place
 * you walk into, not a switch.
 */
export const SQUARE_TONE = {
  /** Metres outside the square's edge where the garden bed reaches zero. */
  gardenReach: 24,
  /** The fountain: full within `near` metres, silent beyond `reach`. */
  fountainNear: 3,
  fountainReach: 30,
  /** Rain thins the birds and the crickets; the fountain is water anyway. */
  wetFactor: 0.4,
} as const;
