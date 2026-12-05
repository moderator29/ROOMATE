/**
 * What the light does with the hour on the clock.
 *
 * Agent A3 owns the clock. This module owns the sky: give it an hour and the
 * middle of the flat and it answers with the sun's colour, strength and
 * place, the hemisphere fill and the colour behind the building. The keys it
 * interpolates between live in `packages/content`, with the rest of the
 * tuning numbers.
 */

import { Color } from 'three';
import { TIME_OF_DAY, type SkyKey } from '@roomate/content';

const DEG = Math.PI / 180;
/** How far out the sun sits. Far enough to look parallel, near enough to aim. */
const SUN_DISTANCE = 18;

export interface SkyState {
  readonly sun: Color;
  readonly sunIntensity: number;
  readonly sunPosition: readonly [number, number, number];
  readonly sky: Color;
  readonly ground: Color;
  readonly hemisphere: number;
  readonly backdrop: Color;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix = (a: string, b: string, t: number): Color => new Color(a).lerp(new Color(b), t);

/** Shortest way round the clock, so 23:00 blends into 00:00 and not backwards. */
function segment(hours: number): { from: SkyKey; to: SkyKey; t: number } {
  const keys = TIME_OF_DAY;
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) throw new Error('TIME_OF_DAY has no keys');
  const hour = ((hours % 24) + 24) % 24;

  for (let i = 0; i < keys.length - 1; i += 1) {
    const from = keys[i];
    const to = keys[i + 1];
    if (!from || !to) continue;
    if (hour >= from.hour && hour <= to.hour) {
      return { from, to, t: (hour - from.hour) / (to.hour - from.hour) };
    }
  }
  // Past the last key: wrap round midnight to the first.
  const span = 24 - last.hour + first.hour;
  return { from: last, to: first, t: (hour - last.hour) / span };
}

export function skyAt(hours: number, centre: readonly [number, number]): SkyState {
  const { from, to, t } = segment(hours);
  const bearing = lerp(from.bearing, to.bearing, t) * DEG;
  const elevation = lerp(from.elevation, to.elevation, t) * DEG;
  const flat = Math.cos(elevation) * SUN_DISTANCE;
  return {
    sun: mix(from.sun, to.sun, t),
    sunIntensity: lerp(from.sunIntensity, to.sunIntensity, t),
    sunPosition: [
      centre[0] + Math.sin(bearing) * flat,
      Math.sin(elevation) * SUN_DISTANCE,
      centre[1] + Math.cos(bearing) * flat,
    ],
    sky: mix(from.skyColour, to.skyColour, t),
    ground: mix(from.groundColour, to.groundColour, t),
    hemisphere: lerp(from.hemisphere, to.hemisphere, t),
    backdrop: mix(from.backdrop, to.backdrop, t),
  };
}

/**
 * Dev only: `?hours=20` lights the flat at that hour, so a screenshot run can
 * walk the whole day without a build flag. In a production build it always
 * answers null and the clock passed in wins.
 */
export function hoursFromQuery(): number | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('hours');
  if (raw === null) return null;
  const hours = Number(raw);
  return Number.isFinite(hours) ? hours : null;
}
