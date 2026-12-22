/**
 * What the sky over the water is doing at an hour: the city's own sky and
 * sun (`citySkyAt`, `outdoorSun`) turned the way the coast lies, and the
 * water's colours under it. Pure, and the one answer that the dome, the
 * light, the reflections, the sea and the sand all read, so the coast, the
 * parks and the quay stand under the same light as Market Row.
 */

import { Color, Vector3 } from 'three';
import { COAST_BEARING, SEA_SHORE, SEA_WATER_KEYS, SEA_WET } from '@roomate/content';
import { between, outdoorSun } from '../../scene/lighting/outdoorSun.ts';
import { citySkyAt } from '../city/citySky.ts';
import type { DomeSky } from './skyGlsl.ts';

export interface SeaSkyState extends DomeSky {
  /** The light that casts shadows: the sun by day, the moon by night. */
  readonly keyDirection: Vector3;
  readonly keyColour: Color;
  readonly keyIntensity: number;
  /** How strong the open sky's light is (`SKY_FILL`). */
  readonly fill: number;
  /** How much daylight there is on what is drawn unlit, 0 to 1. */
  readonly daylight: number;
  readonly waterDeep: Color;
  readonly waterShallow: Color;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const [SIN, COS] = [Math.sin, Math.cos].map((turn) => turn((COAST_BEARING * Math.PI) / 180)) as [
  number,
  number,
];

/** A direction on Market Row, as it lies at the coast. */
const atCoast = ({ x, y, z }: Vector3): Vector3 =>
  new Vector3(SIN * z - COS * x, y, COS * z + SIN * x);

/** The sky at an hour, under `wet` from a clear day (0) to rain (1). */
export function seaSkyAt(hours: number, wet = 0): SeaSkyState {
  const w = clamp01(wet);
  const clear = citySkyAt(hours, true);
  const cloud = citySkyAt(hours, false);
  const light = outdoorSun(hours, w);
  const { from, to, t } = between(SEA_WATER_KEYS, hours);
  const mix = (key: 'zenith' | 'horizon' | 'glow' | 'sunColour' | 'cloudLit' | 'cloudShade') =>
    clear[key].clone().lerp(cloud[key], w);
  const daylight = lerp(1, 0.33, clear.night);
  const water = (key: 'deep' | 'shallow', wetColour: string): Color =>
    new Color(from[key])
      .lerp(new Color(to[key]), t)
      .lerp(new Color(wetColour).multiplyScalar(1 - clear.night * 0.85), w);
  return {
    sunDirection: atCoast(clear.sunDirection),
    sunElevation: clear.sunElevation,
    moonDirection: atCoast(clear.moonDirection),
    moonUp: lerp(clear.moonUp, cloud.moonUp, w),
    keyDirection: atCoast(new Vector3(...light.toLight)),
    keyColour: light.colour,
    keyIntensity: light.strength * 2,
    sunColour: mix('sunColour'),
    zenith: mix('zenith'),
    horizon: mix('horizon'),
    glow: mix('glow'),
    cloudLit: mix('cloudLit'),
    cloudShade: mix('cloudShade'),
    cloudCover: lerp(clear.cloudCover, cloud.cloudCover, w),
    haze: 1,
    /* The dark of the hour, for lamps and reflections, whatever the cloud hides of the stars. */
    night: clear.night,
    fill: light.fill,
    daylight,
    waterDeep: water('deep', SEA_WET.waterDeep),
    waterShallow: water('shallow', SEA_WET.waterShallow),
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
