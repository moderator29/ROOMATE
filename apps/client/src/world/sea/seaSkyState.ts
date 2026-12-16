/**
 * What the coastal sky is doing at an hour: the sun's and the moon's
 * directions, which of them is the key light, and every colour the sky, the
 * sea, the sand and the fill light need. Pure, so it is tested on its own and
 * every sea module reads the same answer.
 *
 * It is the coastal twin of `skyAt` (`scene/lighting/timeOfDay.ts`): the same
 * bearing convention and the same interpolation round midnight, but the sun
 * follows `SEA_SOLAR_ARC` and really sets, because a sea horizon shows the
 * disc. See `docs/design/coast/SEA-SKY.md`.
 */

import { Color, Vector3 } from 'three';
import {
  SEA_MOON_ARC,
  SEA_SHORE,
  SEA_SKY_KEYS,
  SEA_SOLAR_ARC,
  SEA_WET,
  type SeaSkyKey,
} from '@roomate/content';

const DEG = Math.PI / 180;

export interface SeaSkyState {
  readonly hours: number;
  /** Unit vector towards the sun, and its elevation in degrees (negative below the horizon). */
  readonly sunDirection: Vector3;
  readonly sunElevation: number;
  readonly moonDirection: Vector3;
  readonly moonElevation: number;
  /** The light that casts shadows: the sun by day, the moon by night. */
  readonly keyDirection: Vector3;
  readonly keyColour: Color;
  readonly keyIntensity: number;
  /** 1 while the sun is the key light, 0 when the moon is. */
  readonly keyIsSun: number;
  readonly sunColour: Color;
  readonly zenith: Color;
  readonly horizon: Color;
  readonly glow: Color;
  readonly fill: number;
  readonly fillSky: Color;
  readonly fillGround: Color;
  readonly waterDeep: Color;
  readonly waterShallow: Color;
  readonly cloudLit: Color;
  readonly cloudShade: Color;
  readonly cloudCover: number;
  readonly haze: number;
  readonly night: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (t: number): number => t * t * (3 - 2 * t);
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Wrap any hour onto 0 to 24. */
export const wrapHour = (hours: number): number => ((hours % 24) + 24) % 24;

/** The two keys either side of an hour, and how far between them, round midnight. */
export function keySegment(
  hours: number,
  keys: readonly SeaSkyKey[] = SEA_SKY_KEYS,
): { from: SeaSkyKey; to: SeaSkyKey; t: number } {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) throw new Error('SEA_SKY_KEYS has no keys');
  const hour = wrapHour(hours);
  for (let i = 0; i < keys.length - 1; i += 1) {
    const from = keys[i];
    const to = keys[i + 1];
    if (!from || !to) continue;
    if (hour >= from.hour && hour <= to.hour) {
      return { from, to, t: (hour - from.hour) / (to.hour - from.hour) };
    }
  }
  const span = 24 - last.hour + first.hour;
  const since = hour >= last.hour ? hour - last.hour : hour + 24 - last.hour;
  return { from: last, to: first, t: since / span };
}

/** A direction from a bearing (0 towards +Z, 90 towards +X) and an elevation, degrees. */
export function directionOf(bearing: number, elevation: number, out = new Vector3()): Vector3 {
  const b = bearing * DEG;
  const e = elevation * DEG;
  return out.set(Math.sin(b) * Math.cos(e), Math.sin(e), Math.cos(b) * Math.cos(e));
}

interface ArcPosition {
  readonly bearing: number;
  readonly elevation: number;
}

/**
 * Where a body on an arc is: elevation follows a sine over its time up, and
 * keeps sinking below the horizon outside it so the light fades rather than
 * snapping off.
 */
function onArc(
  hour: number,
  rise: number,
  set: number,
  riseBearing: number,
  setBearing: number,
  peak: number,
): ArcPosition {
  const length = set > rise ? set - rise : set + 24 - rise;
  const since = hour >= rise ? hour - rise : hour + 24 - rise;
  const t = since / length;
  if (t <= 1) {
    return {
      bearing: lerp(riseBearing, setBearing, t),
      elevation: peak * Math.sin(Math.PI * t),
    };
  }
  // Below the horizon: how far past the nearer end, in hours, a few degrees an hour.
  const pastSet = since - length;
  const untilRise = 24 - since;
  const below = Math.min(pastSet, untilRise) * 12;
  return { bearing: pastSet < untilRise ? setBearing : riseBearing, elevation: -below };
}

export function sunArc(hours: number): ArcPosition {
  const a = SEA_SOLAR_ARC;
  return onArc(wrapHour(hours), a.rise, a.set, a.riseBearing, a.setBearing, a.peakElevation);
}

export function moonArc(hours: number): ArcPosition {
  const a = SEA_MOON_ARC;
  return onArc(wrapHour(hours), a.rise, a.set, a.riseBearing, a.setBearing, a.peakElevation);
}

const mix = (a: string, b: string, t: number): Color => new Color(a).lerp(new Color(b), t);

/**
 * The coastal sky at an hour, and under rain when `wet` is above 0: the
 * cloud closes over, the sun's light drops to what comes through it, the
 * horizon greys and thickens, and the water goes slate (`SEA_WET`).
 */
export function seaSkyAt(hours: number, wet = 0): SeaSkyState {
  const dry = clearSkyAt(hours);
  const w = clamp01(wet);
  if (w === 0) return dry;
  /* Night keeps its own dark: the grey is scaled by how much light there is. */
  const lit = 1 - dry.night * 0.85;
  const grey = (from: Color, to: string): Color =>
    from.clone().lerp(new Color(to).multiplyScalar(lit), w);
  return {
    ...dry,
    keyIntensity: dry.keyIntensity * lerp(1, SEA_WET.keyScale, w),
    zenith: grey(dry.zenith, SEA_WET.zenith),
    horizon: grey(dry.horizon, SEA_WET.horizon),
    glow: grey(dry.glow, SEA_WET.glow),
    fill: dry.fill * lerp(1, SEA_WET.fillScale, w),
    cloudLit: grey(dry.cloudLit, SEA_WET.cloudLit),
    cloudShade: grey(dry.cloudShade, SEA_WET.cloudShade),
    cloudCover: lerp(dry.cloudCover, SEA_WET.cloudCover, w),
    haze: lerp(dry.haze, SEA_WET.haze, w),
    waterDeep: grey(dry.waterDeep, SEA_WET.waterDeep),
    waterShallow: grey(dry.waterShallow, SEA_WET.waterShallow),
  };
}

function clearSkyAt(hours: number): SeaSkyState {
  const { from, to, t: raw } = keySegment(hours);
  const t = smooth(raw);
  const sun = sunArc(hours);
  const moon = moonArc(hours);
  const sunDirection = directionOf(sun.bearing, sun.elevation);
  const moonDirection = directionOf(moon.bearing, moon.elevation);

  // The sun's light fades over the last few degrees above the horizon.
  const sunUp = clamp01((sun.elevation + 0.5) / SEA_SOLAR_ARC.horizonFade);
  const moonUp = clamp01(moon.elevation / 6);
  const sunIntensity = lerp(from.sunIntensity, to.sunIntensity, t) * sunUp;
  const night = lerp(from.night, to.night, t);
  const moonIntensity = SEA_MOON_ARC.intensity * moonUp * night;
  const keyIsSun = sunIntensity >= moonIntensity ? 1 : 0;
  const sunColour = mix(from.sunColour, to.sunColour, t);

  return {
    hours: wrapHour(hours),
    sunDirection,
    sunElevation: sun.elevation,
    moonDirection,
    moonElevation: moon.elevation,
    keyDirection: keyIsSun === 1 ? sunDirection.clone() : moonDirection.clone(),
    keyColour: keyIsSun === 1 ? sunColour.clone() : new Color(SEA_MOON_ARC.colour),
    keyIntensity: keyIsSun === 1 ? sunIntensity : moonIntensity,
    keyIsSun,
    sunColour,
    zenith: mix(from.zenith, to.zenith, t),
    horizon: mix(from.horizon, to.horizon, t),
    glow: mix(from.glow, to.glow, t),
    fill: lerp(from.fill, to.fill, t),
    fillSky: mix(from.fillSky, to.fillSky, t),
    fillGround: mix(from.fillGround, to.fillGround, t),
    waterDeep: mix(from.waterDeep, to.waterDeep, t),
    waterShallow: mix(from.waterShallow, to.waterShallow, t),
    cloudLit: mix(from.cloudLit, to.cloudLit, t),
    cloudShade: mix(from.cloudShade, to.cloudShade, t),
    cloudCover: lerp(from.cloudCover, to.cloudCover, t),
    haze: lerp(from.haze, to.haze, t),
    night,
  };
}

/**
 * Where in its cycle the swash is, 0 to 1: 0 is a band reaching the beach,
 * `SEA_SHORE.runUpShare` is the top of the run-up. The ocean, the sand and
 * the wave-wash sound all read this one clock.
 */
export function swashPhase(seconds: number): number {
  const p = seconds / SEA_SHORE.period;
  return p - Math.floor(p);
}

/**
 * How far up the beach the water's edge is at a phase, metres landward of
 * the still waterline (0 to `SEA_SHORE.swashReach`). Mirrors the GLSL in
 * `oceanGlsl.ts`; tested so the two never drift.
 */
export function swashReachAt(phase: number): number {
  const up = SEA_SHORE.runUpShare;
  const shape =
    phase < up
      ? Math.sin((phase / up) * Math.PI * 0.5)
      : 1 - smooth(clamp01((phase - up) / (1 - up)));
  return SEA_SHORE.swashReach * shape;
}
