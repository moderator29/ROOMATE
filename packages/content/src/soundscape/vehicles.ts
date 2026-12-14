/**
 * What each vehicle sounds like (SOUND.md §14, Lane 30).
 *
 * One engine loop per kind of power, played at a rate that rises with speed
 * and throttle and a level that rises with throttle, so a car pulling away
 * is heard pulling away and one coasting past is a hum. Only the nearest few
 * vehicles get an engine at all (`VEHICLE_HEARING`); the rest of the road is
 * the street bed. All loops are ours, synthesised (`tools/audio/make-sounds.ts`).
 */

import type { AudioLevelName } from '../audio.js';
import type { VehicleKindId } from '../transit/vehicles.js';

export interface EngineSound {
  readonly sound: AudioLevelName;
  /** Playback rate standing still, and at top speed with the throttle down. */
  readonly idleRate: number;
  readonly topRate: number;
  /** Level ticking over, and working hard. A bicycle is silent standing still. */
  readonly idleGain: number;
  readonly fullGain: number;
  /** The speed, in metres a second, the rate reaches `topRate` at. */
  readonly topMps: number;
}

const SMALL: EngineSound = {
  sound: 'engineSmall',
  idleRate: 0.8,
  topRate: 2.1,
  idleGain: 0.35,
  fullGain: 1,
  topMps: 14,
};
const CAR: EngineSound = {
  sound: 'engineCar',
  idleRate: 0.75,
  topRate: 2,
  idleGain: 0.3,
  fullGain: 1,
  topMps: 16,
};
const BIG_CAR: EngineSound = { ...CAR, idleRate: 0.62, topRate: 1.7 };
const DIESEL: EngineSound = {
  sound: 'engineDiesel',
  idleRate: 0.8,
  topRate: 1.6,
  idleGain: 0.45,
  fullGain: 1,
  topMps: 13,
};
const BICYCLE: EngineSound = {
  sound: 'bikeFreewheel',
  idleRate: 0.5,
  topRate: 1.6,
  idleGain: 0,
  fullGain: 0.8,
  topMps: 7,
};

export const VEHICLE_SOUND: Readonly<Record<VehicleKindId, EngineSound>> = {
  bicycle: BICYCLE,
  scooter: SMALL,
  motorcycle: { ...SMALL, idleRate: 0.7, topRate: 2.3, topMps: 20 },
  compact: CAR,
  hatchback: CAR,
  sedan: CAR,
  coupe: { ...CAR, idleRate: 0.85, topRate: 2.1, topMps: 22 },
  family: CAR,
  flagcar: CAR,
  suv: BIG_CAR,
  'large-suv': BIG_CAR,
  pickup: BIG_CAR,
  van: DIESEL,
  delivery: DIESEL,
  coach: { ...DIESEL, idleRate: 0.7, topRate: 1.4 },
  'city-bus': { ...DIESEL, idleRate: 0.7, topRate: 1.4 },
};

/** How many vehicles get an engine voice, and from how far. */
export const VEHICLE_HEARING = {
  /** The nearest this many moving or idling vehicles are heard as engines. */
  voices: 6,
  /** Metres: past this a vehicle is part of the street bed. */
  radius: 45,
  /** Below this, metres a second, a vehicle counts as standing still. */
  stillMps: 0.3,
  /** The horn, for Lane 30 to play at a vehicle with `playAt`. */
  horn: 'hornCar',
} as const satisfies {
  readonly voices: number;
  readonly radius: number;
  readonly stillMps: number;
  readonly horn: AudioLevelName;
};
