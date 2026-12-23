/**
 * The one sky function, in GLSL, shared by the dome and by the sea.
 *
 * The water reflects this sky and fades into its horizon, so the two can
 * never disagree where they meet: the line between sea and sky in the
 * founder's frame is a soft warm haze, not a seam. Every number arrives as
 * a uniform filled from `seaSkyAt` and `SEA_SKY_DOME`.
 */

import { Color, Vector3 } from 'three';
import { SEA_SKY_DOME } from '@roomate/content';

/** A float literal for GLSL: always with a decimal point. */
export const f = (value: number): string => (Number.isInteger(value) ? `${value}.0` : `${value}`);

export const SKY_UNIFORMS_GLSL = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSunDir;
  uniform vec3 uSunColour;
  uniform float uSunUp;
  uniform vec3 uMoonDir;
  uniform float uNight;
  uniform float uHaze;
`;

/**
 * `roomateSkyBase(dir)`: the gradient, the warm band under the sun and the
 * halo, with no disc and no clouds — what the water reflects.
 */
export const SKY_FUNCTIONS_GLSL = /* glsl */ `
  vec3 roomateSkyBase(vec3 dir) {
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 colour = mix(uHorizon, uZenith, pow(h, ${f(SEA_SKY_DOME.gradientPower)}));
    float toSun = max(dot(dir, uSunDir), 0.0);
    // Looking towards the sun, the horizon band warms and widens.
    vec3 flatDir = normalize(vec3(dir.x, 0.0, dir.z) + 1e-5);
    vec3 flatSun = normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + 1e-5);
    float facing = pow(max(dot(flatDir, flatSun), 0.0), 3.0);
    float band = pow(1.0 - h, 6.0) * facing * uSunUp;
    colour = mix(colour, uGlow, band * 0.85);
    // Two halos: tight and bright, and wide and soft. This is the bloom.
    float halo = pow(toSun, ${f(SEA_SKY_DOME.haloWide.power)}) * ${f(SEA_SKY_DOME.haloWide.strength)}
               + pow(toSun, ${f(SEA_SKY_DOME.haloTight.power)}) * ${f(SEA_SKY_DOME.haloTight.strength)};
    colour += uGlow * halo * uSunUp;
    // The moon lifts a faint patch of sky round itself at night.
    colour += vec3(0.32, 0.38, 0.55) * pow(max(dot(dir, uMoonDir), 0.0), 40.0) * 0.35 * uNight;
    return colour;
  }

  /** The horizon colour in the direction of a view, for haze over sea and land. */
  vec3 roomateHorizonHaze(vec3 dir) {
    return roomateSkyBase(normalize(vec3(dir.x, 0.012, dir.z) + 1e-5));
  }
`;

/** The uniforms the shared sky code reads, as three.js uniform objects. */
/* A type alias, not an interface, so it fits three's uniform record. */
export type SkyUniforms = {
  uZenith: { value: Color };
  uHorizon: { value: Color };
  uGlow: { value: Color };
  uSunDir: { value: Vector3 };
  uSunColour: { value: Color };
  uSunUp: { value: number };
  uMoonDir: { value: Vector3 };
  uNight: { value: number };
  uHaze: { value: number };
};

/** What the dome needs of a sky: the coast's (`seaSkyAt`) and the city's (`citySkyAt`) both give it. */
export interface DomeSky {
  /** Straight up, at the horizon, and round the sun. */
  readonly zenith: Color;
  readonly horizon: Color;
  readonly glow: Color;
  /** Unit vector towards the sun, and its height in degrees (below 0 when it is down). */
  readonly sunDirection: Vector3;
  readonly sunElevation: number;
  readonly sunColour: Color;
  readonly moonDirection: Vector3;
  readonly cloudLit: Color;
  readonly cloudShade: Color;
  readonly cloudCover: number;
  readonly haze: number;
  readonly night: number;
  /** How much of the moon's disc shows, 0 to 1. */
  readonly moonUp: number;
}

export function makeSkyUniforms(): SkyUniforms {
  return {
    uZenith: { value: new Color() },
    uHorizon: { value: new Color() },
    uGlow: { value: new Color() },
    uSunDir: { value: new Vector3(0, 1, 0) },
    uSunColour: { value: new Color() },
    uSunUp: { value: 1 },
    uMoonDir: { value: new Vector3(0, 1, 0) },
    uNight: { value: 0 },
    uHaze: { value: 1 },
  };
}

/** Fill the shared sky uniforms from the hour's state. */
export function applySky(uniforms: SkyUniforms, sky: Omit<DomeSky, 'moonUp'>): void {
  uniforms.uZenith.value.copy(sky.zenith);
  uniforms.uHorizon.value.copy(sky.horizon);
  uniforms.uGlow.value.copy(sky.glow);
  uniforms.uSunDir.value.copy(sky.sunDirection);
  uniforms.uSunColour.value.copy(sky.sunColour);
  // The halo stays a little after the disc has gone: the afterglow.
  uniforms.uSunUp.value = Math.min(1, Math.max(0, (sky.sunElevation + 6) / 8));
  uniforms.uMoonDir.value.copy(sky.moonDirection);
  uniforms.uNight.value = sky.night;
  uniforms.uHaze.value = sky.haze;
}

/** Cheap value noise and fbm, shared by clouds, foam and sand. */
export const NOISE_GLSL = /* glsl */ `
  float roomateHash2(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float roomateNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 u = fract(p);
    u = u * u * (3.0 - 2.0 * u);
    float a = roomateHash2(i);
    float b = roomateHash2(i + vec2(1.0, 0.0));
    float c = roomateHash2(i + vec2(0.0, 1.0));
    float d = roomateHash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
`;
