/**
 * Things in a home that work: what each device can be set to, what it
 * draws, and what it does to how a room feels.
 *
 * `docs/design/HOMES.md` §9. Every device is an object with a state, set by
 * an intent and kept by whoever runs the household (the sim in this tab, the
 * room on the server). This file is the tuning; the rules are
 * `packages/sim/src/homes/`.
 *
 * Temperatures are degrees Celsius inside the simulation. What a player
 * reads is a comfort word, plus the number on the AC's own little display,
 * because that is what an AC unit shows in every country.
 */

import { REST } from '../interactions.js';
import { coins } from '../money.js';
import type { ObjectKind } from '../apartment/types.js';

export type DeviceKind = 'ceiling-fan' | 'standing-fan' | 'ac-split' | 'tv';

export interface DeviceDef {
  readonly kind: DeviceKind;
  /** What each setting is called; the first is always off. */
  readonly settings: readonly [string, ...string[]];
  /** Watts drawn at each setting, for the bill. Same length as `settings`. */
  readonly wattsBySetting: readonly number[];
  /**
   * How many degrees cooler a room feels at each setting. A fan moves air,
   * it does not cool it: this is felt, not measured.
   */
  readonly feltCoolingC: readonly number[];
  /** What the bill line calls it. */
  readonly billName: string;
}

export const DEVICES: Readonly<Record<DeviceKind, DeviceDef>> = {
  'ceiling-fan': {
    kind: 'ceiling-fan',
    settings: ['Off', '1', '2', '3'],
    wattsBySetting: [0, 20, 40, 60],
    feltCoolingC: [0, 1, 2, 3],
    billName: 'Ceiling fan',
  },
  'standing-fan': {
    kind: 'standing-fan',
    settings: ['Off', '1', '2', '3'],
    wattsBySetting: [0, 25, 40, 55],
    feltCoolingC: [0, 1, 1.5, 2.5],
    billName: 'Standing fan',
  },
  'ac-split': {
    kind: 'ac-split',
    settings: ['Off', 'Cool'],
    wattsBySetting: [0, 1400],
    feltCoolingC: [0, 0],
    billName: 'AC',
  },
  tv: {
    kind: 'tv',
    settings: ['Off', 'On'],
    wattsBySetting: [0, 90],
    feltCoolingC: [0, 0],
    billName: 'TV',
  },
};

/** Which object kinds are which device. A kind not here is furniture. */
export const DEVICE_OF_KIND: Readonly<Partial<Record<ObjectKind, DeviceKind>>> = {
  'ceiling-fan': 'ceiling-fan',
  'standing-fan': 'standing-fan',
  'desk-fan': 'standing-fan',
  'ac-split': 'ac-split',
  /* The interior kit's wall unit (Lane 7), which Flat 3B now hangs. */
  'air-con': 'ac-split',
  'tv-wall': 'tv',
  /* The socket the living-room TV is plugged into: plugged in is on. */
  socket: 'tv',
};

/** The comfort bands, coolest first, and the word a player reads for each. */
export type ComfortBand = 'cold' | 'cool' | 'just-right' | 'warm' | 'hot';

export const COMFORT_WORD: Readonly<Record<ComfortBand, string>> = {
  cold: 'Cold',
  cool: 'Cool',
  'just-right': 'Just right',
  warm: 'Warm',
  hot: 'Hot',
};

export const HOME_COMFORT = {
  /**
   * Share of the gap to outside a room closes in a sim hour, before
   * insulation: a room with insulation 0.6 closes 0.25 x 0.4 of it.
   */
  driftPerSimHour: 0.25,
  /**
   * How many degrees an AC can move its room in a sim hour. Enough to bring
   * the hottest room in the game to the coldest setting within the hour.
   */
  acPullCPerSimHour: 15,
  /** Each raccoon in a room warms it by this much, felt. */
  occupantWarmthC: 0.4,
  /** Upper bounds of each band in felt degrees; above `warm` is hot. */
  bands: { cold: 14, cool: 19, justRight: 25, warm: 29 },
  /** The AC's range and where a unit is set when first switched on. */
  acMinC: 16,
  acMaxC: 30,
  acDefaultC: 24,
  /** The rate electricity is billed at, per kilowatt hour. */
  perKwhMinor: coins(1),
  /** Sleep in a hot or cold room restores this share of the energy. */
  hotSleepEnergyPct: 67,
  /**
   * What a room starts at, and what the outside is taken to be until the
   * region's weather (Lane 5, `docs/design/WEATHER.md`) is wired in. A warm
   * day, so the fan and the AC have something to do.
   */
  startRoomC: 28,
  /** How near its fan or its AC he stands to be offered it, in metres. */
  reachMetres: 1.7,
  placeholderOutsideC: 30,
} as const;

/**
 * How well each interior holds its temperature, 0 to 1. Flat 3B is a
 * middling flat in a block; the new homes set their own in `homes/`.
 */
export const INSULATION: Readonly<Record<string, number>> = {
  'flat-3b': 0.5,
};

/** What the home says about its devices. Twelve words or fewer each. */
export const HOME_COPY = {
  billPaid: 'Electricity paid. The meter is quiet again.',
  billWaiting: 'The electricity bill is waiting. So is the meter.',
  acOn: 'The AC hums into life.',
  plugIn: 'Plugged in. The TV wakes up.',
  unplug: 'Unplugged. The TV goes dark. Peace.',
  fanOn: 'The fan spins up. Papers everywhere.',
  fanOff: 'The fan winds down.',
  acOff: 'The AC sighs and stops.',
  tooFar: 'Walk over to it first.',
} as const;

/**
 * How the devices look and sound while they run. Tuning for the client's
 * animator; the rules above never read it.
 */
export const DEVICE_FEEL = {
  /** Blade speed at each fan setting, radians a second. */
  bladeRadPerSec: [0, 5, 9, 14],
  /** How quickly blades reach a new speed: a share of the gap a second. */
  spinEase: 1.4,
  /** A standing fan's sweep either side of straight ahead, and one sweep's length. */
  sweepRad: 0.6,
  sweepSeconds: 7,
  /** How far the AC's flap drops open when it runs, radians. */
  flapOpenRad: 0.95,
  flapEase: 2.5,
  /** Past this many metres a device is not heard at all. */
  hearMetres: 7,
  /** The fan's loudness at each setting, at the device. */
  fanGain: [0, 0.22, 0.34, 0.48],
  acGain: 0.4,
} as const;

/**
 * Moving air you can see (16 December): curtains that swing while a fan or
 * an AC in their room runs, and the bills on the living-room table, which
 * a fan on full blows clean off it. Tuning for `scene/Breeze.tsx`.
 */
/** How a wall socket's lead is drawn: down to the floor, out across it to the set, up its back. */
export const SOCKET_LEAD = {
  /** Metres from the wall to the back of what it powers (Flat 3B's TV stand). */
  runM: 0.95,
} as const;

export const BREEZE = {
  /** Curtains hung as moving parts, so the air can swing them. */
  swaying: ['curtains-living', 'curtains-living-east'],
  /** How far a curtain swings at the most, radians, and how fast it breathes. */
  curtainSwayRad: 0.16,
  curtainHz: 0.55,
  /** Past this many metres from the device, nothing moves. */
  reachM: 4.5,
  /** The bills on the table: where they lie, and where the fan sends them. */
  bills: [
    { x: 7.15, z: 2.97, turn: 0.2, floorX: 6.45, floorZ: 4.3, floorTurn: 1.3 },
    { x: 7.4, z: 3.27, turn: -0.35, floorX: 6.8, floorZ: 4.7, floorTurn: -0.6 },
    { x: 7.65, z: 3.02, turn: 0.6, floorX: 7.25, floorZ: 4.55, floorTurn: 2.2 },
  ],
  /** On the table's own top, as it is cut. */
  billTableY: REST.cutFor.tableM + 0.005,
  /** Seconds the fan has to run before the first bill goes, and each one's flight. */
  billsAfterS: 0.8,
  billFlightS: 1.5,
  billStaggerS: 0.35,
  /** Which device blows them, and the clear-up that puts them back. */
  billsFan: 'fan-standing',
  billsBackOn: 'table-clear',
} as const;
