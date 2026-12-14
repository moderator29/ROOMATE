/**
 * The arithmetic behind Lane 29's place sounds: the wind by weather, the
 * square's garden and fountain by distance, an appliance by distance, and
 * each district's night bed handing over from its day bed.
 *
 * Pure: numbers in, gains out, so each curve is tested without a speaker.
 * The hooks that play them are `useWeatherTone.ts`, `SquareTone.tsx` and
 * `ApplianceTone.tsx`. The tuning is `WIND_BED`, `SQUARE_TONE` and
 * `APPLIANCE_SOUND` in content.
 */

import { NIGHT_BED, SQUARE_TONE, WIND_BED, WIND_NIGHT, type WeatherId } from '@roomate/content';

/**
 * How far into the night a fractional hour is, 0 (day) to 1 (deep night),
 * eased across the rise and the fall so the night bed arrives over a few
 * real minutes rather than at a stroke.
 */
export function nightShare(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const [riseFrom, riseTo] = NIGHT_BED.rise;
  const [fallFrom, fallTo] = NIGHT_BED.fall;
  const ease = (k: number): number => k * k * (3 - 2 * k);
  if (h >= riseTo || h < fallFrom) return 1;
  if (h >= riseFrom) return ease((h - riseFrom) / (riseTo - riseFrom));
  if (h >= fallFrom && h < fallTo) return 1 - ease((h - fallFrom) / (fallTo - fallFrom));
  return 0;
}

/** What is left of a district's day bed at night: it hands over, never cuts. */
export function dayShare(hour: number): number {
  return 1 - (1 - NIGHT_BED.dayFloor) * nightShare(hour);
}

/** True when a fractional hour falls inside [from, to), wrapping midnight. */
export function withinHours(hour: number, from: number, to: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return from <= to ? h >= from && h < to : h >= from || h < to;
}

/** The two wind beds out of doors, 0 to 1 each. */
export function windGains(
  weather: WeatherId,
  hour: number,
): { readonly light: number; readonly strong: number } {
  const bed = WIND_BED[weather];
  const night = withinHours(hour, WIND_NIGHT.from, WIND_NIGHT.to) ? WIND_NIGHT.factor : 1;
  return { light: bed.light * night, strong: bed.strong * night };
}

/**
 * Full at `near`, silent at `reach`, eased between: an inverse-square feel
 * without its infinite tail, so a source has an edge where it stops costing
 * a voice.
 */
export function falloff(distance: number, near: number, reach: number): number {
  if (distance <= near) return 1;
  if (distance >= reach) return 0;
  const k = 1 - (distance - near) / (reach - near);
  return k * k;
}

export interface SquareRect {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/** Metres from a point to the nearest edge of a rectangle; 0 inside it. */
export function distanceToRect(x: number, z: number, rect: SquareRect): number {
  const dx = Math.max(rect.x - x, 0, x - (rect.x + rect.width));
  const dz = Math.max(rect.z - z, 0, z - (rect.z + rect.depth));
  return Math.hypot(dx, dz);
}

/**
 * The square's beds at a point: the garden (trees and birds by day), the
 * night garden after dark (handed over on the same curve as the Row's own
 * night bed), and the fountain. Rain thins the birds but not
 * the water.
 */
export function squareGains(
  x: number,
  z: number,
  rect: SquareRect,
  fountain: { readonly x: number; readonly z: number },
  hour: number,
  wet: boolean,
): { readonly garden: number; readonly night: number; readonly fountain: number } {
  const near = falloff(distanceToRect(x, z, rect), 0, SQUARE_TONE.gardenReach);
  const night = nightShare(hour);
  const weather = wet ? SQUARE_TONE.wetFactor : 1;
  return {
    garden: near * (1 - night) * weather,
    night: near * night * weather,
    fountain: falloff(
      Math.hypot(x - fountain.x, z - fountain.z),
      SQUARE_TONE.fountainNear,
      SQUARE_TONE.fountainReach,
    ),
  };
}
