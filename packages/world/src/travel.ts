/**
 * Getting around, as a cost in coins and a cost in minutes.
 *
 * Walking is free and slow. A cab takes money off the balance and minutes off
 * the sim clock, and it is never free, because a shortcut that costs nothing
 * makes the city smaller rather than larger. Fares are data and live in
 * `packages/content`; this file only does the arithmetic.
 */

import { taxiFareMinor } from '@roomate/sim';
import { distanceBetween, type WorldGraph } from './graph.js';
import type { PlaceId } from './address.js';

export type TravelKind = 'walk' | 'cab' | 'bus' | 'train' | 'car';

export interface TravelMode {
  readonly id: string;
  /** Player-facing, two or three words. */
  readonly label: string;
  readonly kind: TravelKind;
  /** Coins as minor units, charged whatever the distance. */
  readonly fareBase: number;
  readonly farePerKm: number;
  readonly speedKph: number;
  /** Sim minutes before it turns up. */
  readonly waitMinutes: number;
  /** Where it can be taken from. */
  readonly available: 'always' | 'district' | 'hub';
  /** Below this many metres the mode is not offered: nobody cabs next door. */
  readonly minDistanceM: number;
}

export interface TravelOption {
  readonly mode: TravelMode;
  readonly distanceM: number;
  /** Coins as minor units. Zero for walking. */
  readonly coins: number;
  /** Sim minutes, including the wait. */
  readonly minutes: number;
  /** False when the mode exists but not for this journey. */
  readonly offered: boolean;
}

export function travelCost(
  mode: TravelMode,
  distanceM: number,
): { coins: number; minutes: number } {
  const km = distanceM / 1000;
  /* A cab is a taxi: one fare for it in the whole game, the same one the
     Kerb's Flag charges (`taxiFareMinor` in `packages/sim`). */
  const coins =
    mode.kind === 'cab'
      ? taxiFareMinor(distanceM)
      : Math.round((mode.fareBase + mode.farePerKm * km) / 100) * 100;
  const minutes = mode.waitMinutes + (mode.speedKph > 0 ? (km / mode.speedKph) * 60 : 0);
  return { coins: Math.max(0, coins), minutes: Math.round(minutes * 10) / 10 };
}

/** Every mode, with what this particular journey would cost on it. */
export function travelOptions(
  distanceM: number,
  modes: readonly TravelMode[],
): readonly TravelOption[] {
  return modes
    .map((mode) => {
      const cost = travelCost(mode, distanceM);
      return {
        mode,
        distanceM,
        coins: cost.coins,
        minutes: cost.minutes,
        offered: distanceM >= mode.minDistanceM,
      };
    })
    .sort((a, b) => a.minutes - b.minutes);
}

/** The same, measured across the world graph rather than given a distance. */
export function travelBetween(
  graph: WorldGraph,
  from: PlaceId,
  to: PlaceId,
  modes: readonly TravelMode[],
): readonly TravelOption[] {
  return travelOptions(distanceBetween(graph, from, to), modes);
}

/** Whether the purse can take this journey. The balance stays where it is. */
export function canAfford(option: TravelOption, balance: number): boolean {
  return option.offered && option.coins <= balance;
}
