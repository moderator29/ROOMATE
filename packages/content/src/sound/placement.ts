/**
 * Where and when Lane 29's sounds play: the tuning the client's audio hooks
 * read. Every number that decides a mix lives here (`CLAUDE.md` §8).
 *
 * `docs/design/SOUND-CATALOGUE.md` explains each table in words.
 */

import type { AudioLevelName } from '../audio.js';
import type { BrandCategory } from '../brands/types.js';
import type { PortalKind } from '../building/types.js';
import type { EmitterClass } from '../soundscape/mix.js';
import type { VehicleKindId } from '../transit/vehicles.js';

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
 * Out of doors in the rain, a bare foot on paving or tarmac slaps water:
 * the wet-tile recording, on the surfaces it replaces. Shod feet keep their
 * own steps (the rain bed carries the wet under them).
 */
export const WET_PAD: Readonly<Partial<Record<FloorSurface, AudioLevelName>>> = {
  stone: 'padTile',
  tarmac: 'padTile',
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
 * Objects that hum while they stand in a room, by object kind. Each becomes
 * a spot emitter in its zone (`soundscape/zones.ts`, `applianceEmitters`),
 * so any interior that holds one is heard with no further wiring. The
 * fridge is not here: Flat 3B's own emitter covers it.
 */
export interface ApplianceSound {
  readonly sound: AudioLevelName;
  /** The engine's distance class: how far it carries. */
  readonly cls: EmitterClass;
  /** A state of the object, where one loop serves two kinds. */
  readonly gain?: number;
}

export const APPLIANCE_SOUND: Readonly<Record<string, ApplianceSound>> = {
  'desk-fan': { sound: 'fanLoop', cls: 'small' },
  // A vending machine is a compressor and a fan behind a panel: the fan, lower.
  'vending-machine': { sound: 'fanLoop', cls: 'small', gain: 0.55 },
};

// --- Night beds -----------------------------------------------------------------

/**
 * When a district's night bed takes over from its day bed (fractional sim
 * hours). It rises across `rise`, holds, and falls across `fall`. The day
 * bed does not simply turn down: it hands over, keeping `dayFloor` of
 * itself so the far traffic never quite stops (`docs/design/SOUND.md` §5).
 * Zone beds opt in with `phase: 'day'` or `phase: 'night'`.
 */
export const NIGHT_BED = {
  rise: [20, 22.5] as const,
  fall: [4, 6.5] as const,
  dayFloor: 0.35,
} as const;

// --- Crowd walla by density ------------------------------------------------------

/** How full a place is, as the crowd's share: 0 (nobody) to 1 (packed). */
export type WallaTier = 'sparse' | 'busy' | 'packed';

/**
 * Each tier's window on the crowd share: silent below `from`, full at
 * `peak`, silent again above `to`. They overlap, so a filling place moves
 * from a few voices to a murmur to a crowd as a cross-fade. Zone beds use
 * them with `drive: 'walla-sparse' | 'walla-busy' | 'walla-packed'`.
 *
 * Tuned for the founder's "neat streets, not crowded" (14 December): the
 * street's busiest hour (a share of 0.9 on a bright noon) sits at half
 * sparse with a fifth of a murmur under it. Busy and packed need a bed to
 * scale the share up (`share` on the bed): a full venue, never the pavement.
 */
export const WALLA_TIERS: Readonly<
  Record<WallaTier, { readonly from: number; readonly peak: number; readonly to: number }>
> = {
  sparse: { from: 0.02, peak: 0.35, to: 1.5 },
  busy: { from: 0.8, peak: 1.3, to: 2 },
  packed: { from: 1.1, peak: 1.6, to: 2.2 },
};

// --- Fairlight Square ---------------------------------------------------------

/** The square's garden and night beds (`audio/SquareTone.tsx`). */
export const SQUARE_TONE = {
  /** Rain thins the birds and the crickets; the fountain is water anyway. */
  wetFactor: 0.4,
} as const;

// --- Brand venues: an ambience bed per category --------------------------------

/**
 * The sound of every brand venue, by its category in the brand bible
 * (`packages/content/src/brands/`). `own` are the category's sourced loops,
 * played inside the venue over the shared venue room tone and walla, each
 * at its own gain (the kitchen behind a counter, the espresso machine in a
 * café, a supermarket's freezers). `signature` says in words what the
 * category sounds like, and what is still to source where `own` is empty
 * (`docs/design/SOUND-CATALOGUE.md` §3). Exhaustive by type: a new category
 * fails the build here until it has an entry.
 */
export interface VenueBed {
  readonly own: readonly { readonly sound: AudioLevelName; readonly gain: number }[];
  readonly signature: string;
}

export const BRAND_CATEGORY_BED: Readonly<Record<BrandCategory, VenueBed>> = {
  'fried-chicken': {
    own: [
      { sound: 'toneRestaurantKitchen', gain: 0.8 },
      { sound: 'griddleSizzle', gain: 0.6 },
    ],
    signature: 'Fryer sizzle with basket shakes, order-ready chime',
  },
  burgers: {
    own: [
      { sound: 'toneRestaurantKitchen', gain: 0.8 },
      { sound: 'griddleSizzle', gain: 0.7 },
    ],
    signature: 'Grill hiss, spatula scrape, tray slides',
  },
  pizza: {
    own: [{ sound: 'toneRestaurantKitchen', gain: 0.9 }],
    signature: 'Oven roar, peel on stone, box folding',
  },
  coffee: {
    own: [
      { sound: 'toneCafe', gain: 1 },
      { sound: 'espressoMachine', gain: 0.5 },
    ],
    signature: 'Espresso grind, tamp, pour, steam wand, cups',
  },
  bakery: {
    own: [{ sound: 'toneBakery', gain: 0.8 }],
    signature: 'Oven door, trays, paper bags, the door bell',
  },
  noodles: {
    own: [
      { sound: 'toneRestaurantKitchen', gain: 0.7 },
      { sound: 'wokFlame', gain: 0.6 },
    ],
    signature: 'Wok toss and burner roar, ladle on pot',
  },
  'grill-house': {
    own: [
      { sound: 'toneRestaurantKitchen', gain: 0.7 },
      { sound: 'griddleSizzle', gain: 0.8 },
    ],
    signature: 'Charcoal crackle, sizzle, cutlery',
  },
  'ice-cream': { own: [], signature: 'Freezer hum, scoop on tub, cone paper' },
  'bubble-tea': { own: [], signature: 'Shaker, cup sealer, ice' },
  'juice-bar': { own: [], signature: 'Blender bursts, ice, cups' },
  'food-court': {
    own: [{ sound: 'toneRestaurantKitchen', gain: 0.5 }],
    signature: 'Big-space murmur, trays, each counter at its counter',
  },
  'fine-dining': { own: [], signature: 'Hushed room, cutlery on china, a cork, soft piano' },
  supermarket: {
    own: [{ sound: 'toneSupermarket', gain: 1 }],
    signature: 'Refrigerated aisles, trolley wheels, checkout beeps, announcement chime',
  },
  convenience: { own: [], signature: 'Fridge hum, door sensor chime, till drawer' },
  pharmacy: {
    own: [{ sound: 'tonePharmacy', gain: 1 }],
    signature: 'Quiet AC, a ticket call chime, paper bags, pill boxes',
  },
  electronics: { own: [], signature: 'Demo-screen murmur, soft shop music, packaging' },
  sportswear: { own: [], signature: 'Upbeat shop music, shoe boxes, a squeak on the test floor' },
  fashion: { own: [], signature: 'Shop music, hangers, fitting-room curtain' },
  beauty: { own: [], signature: 'Soft music, glass bottles, a spray' },
  'home-furniture': { own: [], signature: 'Big quiet hall, a drawer tested, flat-pack boxes' },
  hardware: { own: [], signature: 'Key cutting, paint shaker, metal parts in a bin' },
  bookshop: { own: [], signature: 'Hush, page turns, a creaking floor' },
  florist: { own: [], signature: 'Water spray, paper wrap, stems cut' },
  barber: { own: [], signature: 'Clippers, scissors, a radio, the chair pump' },
  laundromat: { own: [], signature: 'Drums turning, a spin cycle, a coin slot' },
  market: { own: [], signature: 'Stall walla, crates, scales (Market Row has it)' },
  secondhand: { own: [], signature: 'A floorboard, hangers, a bell on the door' },
  shoes: { own: [], signature: 'Shoe boxes, a stool, tissue paper' },
  kiosk: { own: [], signature: 'Street, a hatch, coins on a counter' },
  cinema: { own: [], signature: 'Foyer murmur, popcorn machine, the film muffled through doors' },
  club: { own: [], signature: "The club's own stems from its speakers (Lane 13)" },
  bar: { own: [], signature: 'Glasses, a tap pouring, ice, bottles opened' },
  gym: { own: [], signature: 'Weights set down, treadmills, a whistle' },
  arcade: { own: [], signature: 'Original cabinet bleeps (ours), buttons, a prize bell' },
  bank: { own: [], signature: 'Hush, ticket chime, a counting machine' },
  fuel: { own: [], signature: 'Pump click and flow, forecourt, the kiosk fridge' },
  'car-dealer': { own: [], signature: 'Showroom hush, a car door, keys' },
  hotel: { own: [], signature: 'Lobby murmur, desk bell, lift, card locks' },
  lounge: { own: [], signature: 'Lounge music, glasses, a fire table hiss' },
  'live-music': { own: [], signature: 'A band from the stage (original), crowd swell' },
  'late-food': {
    own: [
      { sound: 'toneRestaurantKitchen', gain: 0.7 },
      { sound: 'griddleSizzle', gain: 0.5 },
    ],
    signature: 'Extractor hum, fryer, a late street at the door',
  },
};

// --- Vehicle engine sets ---------------------------------------------------------

/** The three engine families the catalogue carries. */
export type EngineSetId = 'car' | 'motorbike' | 'bus';

/**
 * One engine: an idle loop, a driving loop pitched by speed, the pull-away
 * as a vehicle sets off, and the pass-by heard from the pavement. Lane 12
 * and Lane 30 register these on their vehicles; `audio/EngineTone.tsx`
 * plays them on the car the player drives.
 */
export interface EngineSet {
  readonly idle: AudioLevelName;
  readonly drive: AudioLevelName;
  readonly pullAway: AudioLevelName;
  readonly passBy: AudioLevelName;
  /** The drive loop's rate at a standstill and at top speed. */
  readonly rate: readonly [number, number];
  /** Metres a second above which a stopped vehicle counts as pulling away. */
  readonly setOff: number;
  /** Getting in and out: the door, the starter, the engine dying. A bike has none. */
  readonly door?: AudioLevelName;
  readonly start?: AudioLevelName;
  readonly stop?: AudioLevelName;
}

export const ENGINE_SETS: Readonly<Record<EngineSetId, EngineSet>> = {
  car: {
    idle: 'carIdle',
    drive: 'carDrive',
    pullAway: 'carPullAway',
    passBy: 'carPass',
    rate: [0.8, 1.35],
    setOff: 1.2,
    door: 'carDoorOpen',
    start: 'carStart',
    stop: 'carStop',
  },
  motorbike: {
    idle: 'bikeIdle',
    drive: 'bikeDrive',
    pullAway: 'bikePullAway',
    passBy: 'bikePass',
    rate: [0.85, 1.4],
    setOff: 1.2,
  },
  // A bus has no drive loop of its own: its idle, pitched up, is the diesel under way.
  bus: {
    idle: 'busIdle',
    drive: 'busIdle',
    pullAway: 'busPullAway',
    passBy: 'busPass',
    rate: [0.9, 1.5],
    setOff: 0.8,
    door: 'carDoorOpen',
    start: 'carStart',
    stop: 'carStop',
  },
};

/** Which engine each vehicle kind has. A bicycle has none. */
export const ENGINE_OF_KIND: Readonly<Record<VehicleKindId, EngineSetId | null>> = {
  bicycle: null,
  scooter: 'motorbike',
  motorcycle: 'motorbike',
  compact: 'car',
  hatchback: 'car',
  sedan: 'car',
  family: 'car',
  suv: 'car',
  'large-suv': 'car',
  pickup: 'car',
  van: 'car',
  delivery: 'bus',
  coach: 'bus',
  flagcar: 'car',
};

// --- Story mode: one cue per district (D-S2) ------------------------------------

/**
 * The cue a story journey plays, by the district it is heading for
 * (`docs/design/STORY-SOUND.md` layer 4). Each is our own short piece on CC0
 * instrument samples (`tools/audio/make-cues.ts`), looping, entered and left
 * at any moment. A journey to a district with no cue of its own plays
 * Market Row's, the city's home key.
 */
export const STORY_CUE: Readonly<Record<string, AudioLevelName>> = {
  'market-row': 'storyCueMarketRow',
  larkhill: 'storyCueLarkhill',
  'old-lanes': 'storyCueOldLanes',
  hillcrest: 'storyCueHillcrest',
  'tower-quay': 'storyCueTowerQuay',
  lampside: 'storyCueLampside',
  'the-green': 'storyCueTheGreen',
};
