/**
 * Where and when Lane 29's sounds play: the tuning the client's audio hooks
 * read. Every number that decides a mix lives here (`CLAUDE.md` §8).
 *
 * `docs/design/SOUND-CATALOGUE.md` explains each table in words.
 */

import type { AudioLevelName } from '../audio.js';
import type { BrandCategory } from '../brands/types.js';
import type { PortalKind } from '../building/types.js';
import type { WeatherId } from '../city/crowd.js';

// --- Footsteps -------------------------------------------------------------

/** What is underfoot, indoors and out. */
export type FloorSurface = 'board' | 'tile' | 'rug' | 'stone' | 'tarmac' | 'grass';

/**
 * What is on the feet, in the five kinds Lane 6's footwear model uses
 * (`footwear.ts`, `feetOf` in `packages/sim/src/interact/feet.ts`). Named
 * apart from its `Footwear` so the two can live in one package; the
 * literals are the same, so its value passes straight in. `none` is his own
 * bare feet, the default (decision of 10 December).
 */
export type StepFootwear = 'none' | 'socks' | 'slippers' | 'sandals' | 'shoes';

export interface StepSound {
  readonly walk: AudioLevelName;
  readonly run: AudioLevelName;
  /** Multiplies the rate: tarmac is the paving step a shade duller. */
  readonly rate?: number;
  /** Multiplies the level on top of the sound's own. */
  readonly gain?: number;
}

type SurfaceSteps = Readonly<Record<FloorSurface, StepSound>>;

const BARE: SurfaceSteps = {
  board: { walk: 'padBoard', run: 'padBoard' },
  tile: { walk: 'padTile', run: 'padTile' },
  rug: { walk: 'padRug', run: 'padRug' },
  stone: { walk: 'padStone', run: 'padStone' },
  tarmac: { walk: 'padStone', run: 'padStone', rate: 0.9, gain: 0.85 },
  grass: { walk: 'padGrass', run: 'padGrass' },
};

/** Every surface the same pad, shaded: socks and slippers soften a bare foot. */
function shaded(rate: number, gain: number, soft: boolean): SurfaceSteps {
  const out: Partial<Record<FloorSurface, StepSound>> = {};
  for (const [surface, step] of Object.entries(BARE) as [FloorSurface, StepSound][]) {
    const pad = soft && surface !== 'grass' ? 'padRug' : step.walk;
    out[surface] = {
      walk: pad,
      run: pad,
      rate: (step.rate ?? 1) * rate,
      gain: (step.gain ?? 1) * gain,
    };
  }
  return out as SurfaceSteps;
}

export const FOOTSTEP_SOUND: Readonly<Record<StepFootwear, SurfaceSteps>> = {
  none: BARE,
  // Socks: the same pad, duller and quieter.
  socks: shaded(0.95, 0.75, false),
  // Slippers: a soft scuff everywhere but the lawn.
  slippers: shaded(1.02, 0.9, true),
  // Sandals: a bare foot with a light slap, brighter than skin.
  sandals: shaded(1.12, 1.05, false),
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
export const WIND_BED: Readonly<
  Record<WeatherId, { readonly light: number; readonly strong: number }>
> = {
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

/**
 * Each district's own night bed, by the district's id (the slug after the
 * city in its place id, as `TAILWAY_DISTRICTS` spells it). Every one is a
 * different recording: a suburb's crickets are not a quay's river hum.
 * `useOutdoorTone` plays the one for the district the player stands in, so a
 * district Lane 2 builds later is heard at night the day it opens.
 */
export const DISTRICT_NIGHT_BED: Readonly<Record<string, AudioLevelName>> = {
  'market-row': 'toneRowNight',
  larkhill: 'toneLarkhillNight',
  'old-lanes': 'toneOldLanesNight',
  hillcrest: 'toneHillcrestNight',
  'tower-quay': 'toneTowerQuayNight',
  lampside: 'toneLampsideNight',
  'the-green': 'toneGreenNight',
};

// --- Crowd walla by density ------------------------------------------------------

/** How full a place is, as the crowd's share: 0 (nobody) to 1 (packed). */
export type WallaTier = 'sparse' | 'busy' | 'packed';

/**
 * Each tier's window on the crowd share: silent below `from`, full at
 * `peak`, silent again above `to`. They overlap, so a filling street moves
 * from a few voices to a murmur to a crowd as a cross-fade.
 */
export const WALLA_TIERS: Readonly<
  Record<WallaTier, { readonly from: number; readonly peak: number; readonly to: number }>
> = {
  sparse: { from: 0.03, peak: 0.18, to: 0.45 },
  busy: { from: 0.25, peak: 0.5, to: 0.85 },
  packed: { from: 0.62, peak: 0.88, to: 1.5 },
};

/** The walla recordings, out of doors and inside. Words are never clear. */
export const WALLA_SOUND: Readonly<
  Record<'outdoor' | 'indoor', Readonly<Record<WallaTier, AudioLevelName>>>
> = {
  outdoor: { sparse: 'wallaOutSparse', busy: 'wallaOutBusy', packed: 'wallaOutPacked' },
  indoor: { sparse: 'wallaInSparse', busy: 'wallaInBusy', packed: 'wallaInPacked' },
};

/**
 * Where walla plays, by place id suffix: the district out of doors, and the
 * public rooms indoors. The flat, the stairwell and the Mend have their own
 * beds and are not here.
 */
export const WALLA_PLACES: Readonly<Record<string, 'outdoor' | 'indoor'>> = {
  'market-row': 'outdoor',
  lampside: 'outdoor',
  'the-green': 'outdoor',
  'the-long-night': 'indoor',
  'green-crate': 'indoor',
  'late-shelf': 'indoor',
  'market-hall': 'indoor',
};

/** Inside, a room holds fewer than the street outside it is carrying. */
export const WALLA_INDOOR_SHARE = 0.75;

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

// --- Brand venues: an ambience bed per category --------------------------------

/**
 * The bed inside (and at the door of) every brand venue, by its category in
 * the brand bible (`packages/content/src/brands/`). `beds` are files the game
 * already ships, layered as the venue's bed today; `signature` is the
 * dedicated sound the catalogue still has to source for that category
 * (`docs/design/SOUND-CATALOGUE.md` §3), so two categories never share one
 * identity for long. Exhaustive by type: a new category fails the build here
 * until it has a bed.
 */
export interface VenueBed {
  readonly beds: readonly AudioLevelName[];
  readonly signature: string;
}

export const BRAND_CATEGORY_BED: Readonly<Record<BrandCategory, VenueBed>> = {
  'fried-chicken': {
    beds: ['toneVenue', 'toneMarket'],
    signature: 'Fryer sizzle with basket shakes, order-ready chime',
  },
  burgers: {
    beds: ['toneVenue', 'toneMarket'],
    signature: 'Grill hiss, spatula scrape, tray slides',
  },
  pizza: { beds: ['toneVenue', 'toneMarket'], signature: 'Oven roar, peel on stone, box folding' },
  coffee: {
    beds: ['toneVenue', 'toneNextDoor'],
    signature: 'Espresso grind, tamp, pour, steam wand, cups',
  },
  bakery: { beds: ['toneVenue'], signature: 'Oven door, trays, paper bags, the door bell' },
  noodles: {
    beds: ['toneVenue', 'toneMarket'],
    signature: 'Wok toss and burner roar, ladle on pot',
  },
  'grill-house': {
    beds: ['toneVenue', 'toneMarket'],
    signature: 'Charcoal crackle, sizzle, cutlery',
  },
  'ice-cream': {
    beds: ['toneVenue', 'fridgeHum'],
    signature: 'Freezer hum, scoop on tub, cone paper',
  },
  'bubble-tea': { beds: ['toneVenue', 'fridgeHum'], signature: 'Shaker, cup sealer, ice' },
  'juice-bar': { beds: ['toneVenue', 'fridgeHum'], signature: 'Blender bursts, ice, cups' },
  'food-court': {
    beds: ['toneMarket', 'toneVenue'],
    signature: 'Big-space murmur, trays, each counter at its counter',
  },
  'fine-dining': {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Hushed room, cutlery on china, a cork, soft piano',
  },
  supermarket: {
    beds: ['toneVenue', 'fridgeHum'],
    signature: 'Refrigerated aisles, trolley wheels, checkout beeps, announcement chime',
  },
  convenience: {
    beds: ['fridgeHum', 'toneVenue'],
    signature: 'Fridge hum, door sensor chime, till drawer',
  },
  pharmacy: {
    beds: ['acHum', 'toneVenue'],
    signature: 'Quiet AC, a ticket call chime, paper bags, pill boxes',
  },
  electronics: {
    beds: ['acHum', 'toneVenueMusic'],
    signature: 'Demo-screen murmur, soft shop music, packaging',
  },
  sportswear: {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Upbeat shop music, shoe boxes, a squeak on the test floor',
  },
  fashion: {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Shop music, hangers, fitting-room curtain',
  },
  beauty: { beds: ['acHum', 'toneVenueMusic'], signature: 'Soft music, glass bottles, a spray' },
  'home-furniture': {
    beds: ['toneVenue', 'acHum'],
    signature: 'Big quiet hall, a drawer tested, flat-pack boxes',
  },
  hardware: {
    beds: ['toneVenue', 'works'],
    signature: 'Key cutting, paint shaker, metal parts in a bin',
  },
  bookshop: { beds: ['toneRoom', 'clockTick'], signature: 'Hush, page turns, a creaking floor' },
  florist: { beds: ['toneRoom', 'drip'], signature: 'Water spray, paper wrap, stems cut' },
  barber: {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Clippers, scissors, a radio, the chair pump',
  },
  laundromat: {
    beds: ['acHum', 'toneVenue'],
    signature: 'Drums turning, a spin cycle, a coin slot',
  },
  market: {
    beds: ['toneMarket', 'toneStreet'],
    signature: 'Stall walla, crates, scales (Market Row has it)',
  },
  secondhand: {
    beds: ['toneRoom', 'creak'],
    signature: 'A floorboard, hangers, a bell on the door',
  },
  shoes: { beds: ['toneVenue', 'toneVenueMusic'], signature: 'Shoe boxes, a stool, tissue paper' },
  kiosk: { beds: ['toneStreet'], signature: 'Street, a hatch, coins on a counter' },
  cinema: {
    beds: ['toneVenue', 'toneMarket'],
    signature: 'Foyer murmur, popcorn machine, the film muffled through doors',
  },
  club: {
    beds: ['toneVenueMusic', 'toneVenue'],
    signature: "The club's own stems from its speakers (Lane 13)",
  },
  bar: {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Glasses, a tap pouring, ice, bottles opened',
  },
  gym: { beds: ['toneVenueMusic', 'acHum'], signature: 'Weights set down, treadmills, a whistle' },
  arcade: {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Original cabinet bleeps (ours), buttons, a prize bell',
  },
  bank: { beds: ['acHum', 'toneRoom'], signature: 'Hush, ticket chime, a counting machine' },
  fuel: {
    beds: ['toneStreet', 'fridgeHum'],
    signature: 'Pump click and flow, forecourt, the kiosk fridge',
  },
  'car-dealer': { beds: ['acHum', 'toneVenueMusic'], signature: 'Showroom hush, a car door, keys' },
  hotel: {
    beds: ['toneVenue', 'toneVenueMusic'],
    signature: 'Lobby murmur, desk bell, lift, card locks',
  },
  lounge: {
    beds: ['toneVenueMusic', 'toneVenue'],
    signature: 'Lounge music, glasses, a fire table hiss',
  },
  'live-music': {
    beds: ['toneVenueMusic', 'toneVenue'],
    signature: 'A band from the stage (original), crowd swell',
  },
  'late-food': {
    beds: ['toneVenue', 'toneStreet'],
    signature: 'Extractor hum, fryer, a late street at the door',
  },
};
