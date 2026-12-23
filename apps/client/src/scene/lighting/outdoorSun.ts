/**
 * The sun out of doors (`OUTDOOR_SUN`): what lights the street and throws
 * its shadows, and where the sky draws the sun. One answer for both, so the
 * glow in the sky is always on the side the light comes from. Pure.
 */

import { Color, Vector3 } from 'three';
import { CITY_SKY_VEIL, LOW_SUN_AIR, OUTDOOR_SUN, STREET_GLOW, SUN_SET } from '@roomate/content';

const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const wrapHour = (hours: number): number => ((hours % 24) + 24) % 24;

/** The keys either side of an hour and how far between them it is; past the last, on to the first. */
export function between<K extends { readonly hour: number }>(
  keys: readonly K[],
  hours: number,
): { readonly from: K; readonly to: K; readonly t: number } {
  const hour = wrapHour(hours);
  const next = keys.findIndex((key) => key.hour > hour);
  const from = keys[next < 0 ? keys.length - 1 : Math.max(0, next - 1)];
  const to = keys[next < 0 ? 0 : next];
  if (from === undefined || to === undefined) throw new Error('No keys for the hour');
  const span = wrapHour(to.hour - from.hour);
  return { from, to, t: span === 0 ? 0 : wrapHour(hour - from.hour) / span };
}

/** A unit vector from a bearing (0 towards +Z, 90 towards +X) and an elevation, degrees. */
function toward(bearing: number, elevation: number): Vector3 {
  const [b, e] = [bearing * DEG, elevation * DEG];
  return new Vector3(Math.sin(b) * Math.cos(e), Math.sin(e), Math.cos(b) * Math.cos(e));
}

export interface OutdoorSun {
  /** Toward the light that casts the shadows: the sun by day, the moon by night. */
  readonly toLight: readonly [number, number, number];
  readonly colour: Color;
  readonly strength: number;
  /** How strong the open sky's own light is, for the shade. */
  readonly fill: number;
  /** Toward the sun the sky draws, which goes on under the horizon at night. */
  readonly sun: Vector3;
  /** Its height in degrees, below 0 when it is down. */
  readonly sunElevation: number;
}

/** The light at an hour, under `cloud` from none (0) to a whole lid of it (1). */
export function outdoorSun(hours: number, cloud = 0): OutdoorSun {
  const { from, to, t } = between(OUTDOOR_SUN, hours);
  const elevation = lerp(from.elevation, to.elevation, t);
  const light = toward(lerp(from.bearing, to.bearing, t), elevation);
  const hour = wrapHour(hours);
  const up = hour >= SUN_SET.dawn && hour <= SUN_SET.dusk;
  /* Down: it sinks at the end of the street it set at, and by the small hours it is under the other. */
  const evening = wrapHour(hour - SUN_SET.dusk) < wrapHour(SUN_SET.dawn - hour);
  const since = evening ? wrapHour(hour - SUN_SET.dusk) : wrapHour(SUN_SET.dawn - hour);
  const sunElevation = up ? elevation : SUN_SET.elevation - since * SUN_SET.degreesPerHour;
  const at = between(OUTDOOR_SUN, evening ? SUN_SET.dusk - 0.01 : SUN_SET.dawn).from.bearing;
  return {
    toLight: [light.x, light.y, light.z],
    colour: new Color(from.colour).lerp(new Color(to.colour), t),
    strength: lerp(from.strength, to.strength, t) * lerp(1, CITY_SKY_VEIL.sunlight, cloud),
    fill: lerp(from.fill, to.fill, t) * lerp(1, CITY_SKY_VEIL.fill, cloud),
    sun: up ? light : toward(at, sunElevation),
    sunElevation,
  };
}

/** How much lamp and window light the street gives back from below at an hour (`STREET_GLOW`). */
export function streetGlow(hours: number): number {
  const { from, to, t } = between(STREET_GLOW.hours, hours);
  return lerp(from.strength, to.strength, t);
}

/** How much of the winter's cold the air has at this hour, 0 to 1: least while the sun is low. */
export function coldOfAir(hours: number): number {
  const { sunElevation } = outdoorSun(hours);
  if (sunElevation <= SUN_SET.elevation - SUN_SET.degreesPerHour * 1.5) return 1;
  const low = 1 - Math.min(1, Math.max(0, sunElevation / LOW_SUN_AIR.below));
  const down = Math.min(1, 1 + (sunElevation - SUN_SET.elevation) / (SUN_SET.degreesPerHour * 1.5));
  return 1 - LOW_SUN_AIR.warmth * low * Math.max(0, down);
}
