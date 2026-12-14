/**
 * The shore, in GLSL, shared by the water and the sand.
 *
 * `s` is how far a point is seaward of the still waterline, in metres
 * (negative up the beach). The swash, the foam bands, the sand's height and
 * its wet band are all functions of `s` and one clock, so the water's edge
 * and the dark sand behind it can never come apart.
 */

import { Vector2 } from 'three';
import { SEA_BEACH, SEA_SHORE } from '@roomate/content';
import { f } from './skyGlsl.ts';

/** Where the water's edge is, and which way is out to sea. */
export interface Shore {
  /** A point on the still waterline, world x and z. */
  readonly origin: readonly [number, number];
  /** Horizontal direction pointing out to sea; it is normalised for you. */
  readonly seaward: readonly [number, number];
}

export const SHORE_UNIFORMS_GLSL = /* glsl */ `
  uniform vec2 uShoreOrigin;
  uniform vec2 uSeaward;
  uniform float uTime;
`;

export const SHORE_FUNCTIONS_GLSL = /* glsl */ `
  float roomateShoreS(vec2 xz) {
    vec2 rel = xz - uShoreOrigin;
    float along = dot(rel, vec2(-uSeaward.y, uSeaward.x));
    float bay = sin(along * ${f((2 * Math.PI) / SEA_SHORE.curveWavelength)}) * ${f(SEA_SHORE.curveAmplitude)};
    return dot(rel, uSeaward) + bay;
  }

  float roomateAlong(vec2 xz) {
    return dot(xz - uShoreOrigin, vec2(-uSeaward.y, uSeaward.x));
  }

  /** The sand: a gentle slope under the water that flattens at the berm. */
  float roomateSandY(float s) {
    float raw = -s * ${f(SEA_BEACH.slope)};
    float k = 0.3;
    float over = ${f(SEA_BEACH.bermHeight)} - raw;
    return ${f(SEA_BEACH.bermHeight)} - k * log(1.0 + exp(over / k));
  }

  float roomateSwashPhase() {
    return fract(uTime / ${f(SEA_SHORE.period)});
  }

  /** How far up the beach the water's edge is now, metres (mirrors swashReachAt). */
  float roomateSwashReach(float phase) {
    float up = ${f(SEA_SHORE.runUpShare)};
    float shape = phase < up
      ? sin(phase / up * 1.5707963)
      : 1.0 - smoothstep(0.0, 1.0, (phase - up) / (1.0 - up));
    return ${f(SEA_SHORE.swashReach)} * shape;
  }

  /**
   * A foam band travelling up the surf zone: 1 on its sharp landward lip,
   * trailing off seaward. Bands reach s = 0 once a period, as the swash starts.
   */
  float roomateFoamBand(float s) {
    float f = fract(s / ${f(SEA_SHORE.bandSpacing)} + uTime / ${f(SEA_SHORE.period)});
    float lip = smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.05, 0.42, f));
    float zone = smoothstep(${f(SEA_SHORE.breakDistance)}, ${f(SEA_SHORE.breakDistance * 0.55)}, s)
               * smoothstep(-0.5, 1.5, s);
    return lip * zone;
  }
`;

export function shoreUniforms(shore: Shore): {
  uShoreOrigin: { value: Vector2 };
  uSeaward: { value: Vector2 };
} {
  return {
    uShoreOrigin: { value: new Vector2(shore.origin[0], shore.origin[1]) },
    uSeaward: { value: new Vector2(shore.seaward[0], shore.seaward[1]).normalize() },
  };
}

/** `s` for a point, on the CPU, for placing things relative to the waterline. */
export function shoreDistance(shore: Shore, x: number, z: number): number {
  const sea = new Vector2(shore.seaward[0], shore.seaward[1]).normalize();
  const rx = x - shore.origin[0];
  const rz = z - shore.origin[1];
  const along = rx * -sea.y + rz * sea.x;
  const bay =
    Math.sin(along * ((2 * Math.PI) / SEA_SHORE.curveWavelength)) * SEA_SHORE.curveAmplitude;
  return rx * sea.x + rz * sea.y + bay;
}

/** The sand's height at `s`, on the CPU (mirrors `roomateSandY`). */
export function sandHeight(s: number): number {
  const raw = -s * SEA_BEACH.slope;
  const k = 0.3;
  return SEA_BEACH.bermHeight - k * Math.log(1 + Math.exp((SEA_BEACH.bermHeight - raw) / k));
}
