/**
 * The quarter's ground: asphalt, raised pavements of dark slabs with stone
 * kerbs, the markings, and at night the wet road.
 *
 * Wet asphalt is the hero material at night (`docs/research/nightlife.md`
 * §1): every light is doubled in a long streak stretched towards the eye.
 * The shader does it analytically. For each light in `sources.ts` it asks
 * how close the ray from the eye, bounced off the road, passes to that
 * light, with a lobe narrow across and long along the view: a rough wet
 * surface's reflection. Puddles (a value noise) are wetter and sharper.
 * Each lamp and bollard also throws its pool of light on the ground. Two
 * draw calls for the whole street, no texture, no extra render.
 */

import { BoxGeometry, PlaneGeometry, ShaderMaterial, Vector4, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { QUARTER_STREET } from '@roomate/content';
import { GLSL_COMMON } from './glsl.ts';
import type { QuarterMood, QuarterTier } from './mood.ts';
import type { LightSource } from './sources.ts';

/** The most light sources the shader reads. */
export const MAX_SOURCES = 80;

/** How many sources each tier reflects: none on low, every one on high. */
const REFLECT_BY_TIER: Readonly<Record<QuarterTier, number>> = { low: 0, mid: 56, high: 80 };

const S = QUARTER_STREET;

/** A raised slab between two x and two z, as a box sitting on the road. */
function slab(x0: number, x1: number, z0: number, z1: number): BufferGeometry {
  const box = new BoxGeometry(x1 - x0, S.kerbHeight, z1 - z0);
  box.translate((x0 + x1) / 2, S.kerbHeight / 2, (z0 + z1) / 2);
  return box;
}

/** The pavements, as raised slabs; they run under the buildings, which hide it. */
export function buildPavements(): BufferGeometry {
  const far = 260;
  const pieces = [
    /* The Parade's north pavement, either side of the lane's carriageway. */
    slab(-far, S.laneWestKerb, -S.paradeFacade - 4, -S.paradeKerb),
    slab(S.laneEastKerb, far, -S.paradeFacade - 4, -S.paradeKerb),
    /* The south pavement, whole. */
    slab(-far, far, S.paradeKerb, S.paradeFacade + 4),
    /* Late Lane's two pavements, the west one wide for the queue. */
    slab(S.laneWestFacade - 4, S.laneWestKerb, S.laneTo - 40, -S.paradeKerb),
    slab(S.laneEastKerb, S.laneEastFacade + 4, S.laneTo - 40, -S.paradeKerb),
  ];
  const merged = mergeGeometries(pieces, false);
  for (const piece of pieces) piece.dispose();
  return merged;
}

/** The road: one big plane, every street drawn on it by the shader. */
export function buildRoad(): BufferGeometry {
  const plane = new PlaneGeometry(560, 560, 1, 1);
  plane.rotateX(-Math.PI / 2);
  return plane;
}

const VERTEX = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 view = viewMatrix * world;
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

const FRAGMENT = /* glsl */ `
#define MAX_SOURCES ${String(MAX_SOURCES)}
uniform float uNight;
uniform float uWet;
uniform float uSurface;
uniform int uReflect;
uniform vec3 uSunDir;
uniform vec3 uSun;
uniform float uSunStrength;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
uniform float uHemiStrength;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uFog;
uniform float uFogDensity;
uniform vec4 uSource[MAX_SOURCES];
uniform vec4 uSourceColour[MAX_SOURCES];
uniform float uParadeKerb;
uniform float uLaneWest;
uniform float uLaneEast;
uniform float uLaneTo;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;
${GLSL_COMMON}

float band(float v, float centre, float half_) {
  float aa = fwidth(v) * 1.2;
  return 1.0 - smoothstep(half_, half_ + aa, abs(v - centre));
}

/* The paint on the road: centre line, parking lane, lane edges, two crossings. */
float markings(vec2 p) {
  float m = 0.0;
  bool onParade = abs(p.y) < uParadeKerb;
  bool onLane = p.x > uLaneWest && p.x < uLaneEast && p.y < -uParadeKerb && p.y > uLaneTo;
  if (onParade) {
    float dash = step(0.5, fract(p.x / 6.0));
    m = max(m, band(p.y, 0.0, 0.07) * dash);
    float parking = uParadeKerb - 2.4;
    m = max(m, band(abs(p.y), parking, 0.06));
    float bay = band(fract(p.x / 5.5) * 5.5, 0.0, 0.06) * step(parking, abs(p.y));
    m = max(m, bay);
    /* The zebra across the Parade, west of the corner. */
    if (p.x > -15.0 && p.x < -11.0) {
      m = max(m, step(0.5, fract(p.y / 1.1)) * (1.0 - band(abs(p.y), parking, 0.2)));
    }
  }
  if (onLane) {
    m = max(m, band(p.x, uLaneWest + 0.35, 0.06) + band(p.x, uLaneEast - 0.35, 0.06));
    /* The zebra across the mouth of the lane. */
    if (p.y > -10.4 && p.y < -7.2) m = max(m, step(0.5, fract(p.x / 1.1)));
    /* An arrow's worth of 'one way': a long bar up the middle, every 18 m. */
    float centre = (uLaneWest + uLaneEast) * 0.5;
    m = max(m, band(p.x, centre, 0.09) * step(0.78, fract(p.y / 18.0)));
  }
  return clamp(m, 0.0, 1.0);
}

void main() {
  vec3 n = normalize(vNormal);
  vec2 p = vWorld.xz;
  bool pavement = uSurface > 0.5;
  bool kerb = pavement && n.y < 0.5;
  float grain = qNoise(p * 2.3);
  float coarse = qNoise(p * 0.22);
  vec3 albedo;
  float wet = uWet;

  if (kerb) {
    albedo = vec3(0.52, 0.51, 0.48) * (0.85 + 0.2 * grain);
    wet *= 0.5;
  } else if (pavement) {
    vec2 tile = p / 0.6;
    vec2 f = abs(fract(tile) - 0.5);
    float aa = fwidth(tile.x) * 1.5;
    float joint = 1.0 - smoothstep(0.46, 0.46 + aa, max(f.x, f.y));
    float shade = 0.88 + 0.2 * qHash(floor(tile));
    albedo = vec3(0.3, 0.3, 0.3) * shade * mix(1.0, 0.7, 1.0 - joint);
    wet *= 0.55;
  } else {
    albedo = vec3(0.17, 0.17, 0.18) * (0.82 + 0.25 * grain) * (0.9 + 0.2 * coarse);
    float paint = markings(p) * (0.75 + 0.25 * qNoise(p * 4.0));
    albedo = mix(albedo, vec3(0.78, 0.78, 0.74), paint);
    wet *= 1.0 - 0.6 * paint;
  }

  /* Puddles: wetter and darker where the value noise pools. */
  float puddle = smoothstep(0.55, 0.72, qNoise(p * 0.16 + 3.1) * 0.7 + coarse * 0.3);
  float wetness = clamp(wet * (0.55 + 0.45 * puddle), 0.0, 1.0);
  albedo *= 1.0 - 0.45 * wetness;

  float ndl = max(dot(n, uSunDir), 0.0);
  vec3 hemi = mix(uHemiGround, uHemiSky, n.y * 0.5 + 0.5) * uHemiStrength;
  vec3 light = uSun * uSunStrength * ndl + hemi;

  vec3 eye = normalize(vWorld - cameraPosition);
  vec3 r = reflect(eye, n);
  vec3 reflected = vec3(0.0);
  float lobeAcross = mix(0.05, 0.012, wetness);
  float lobeAlong = mix(0.55, 0.22, puddle);
  for (int i = 0; i < MAX_SOURCES; i++) {
    vec4 s = uSource[i];
    vec4 c = uSourceColour[i];
    if (c.a <= 0.0) continue;
    vec3 toL = s.xyz - vWorld;
    float dist2 = dot(toL, toL);
    if (s.w > 0.0) {
      float d = length(toL.xz);
      float pool = exp(-(d * d) / (s.w * s.w)) * 1.2 / (1.0 + 0.04 * toL.y * toL.y);
      light += uNight * c.rgb * pool * c.a;
    }
    if (i < uReflect && !kerb) {
      vec3 l = toL * inversesqrt(dist2);
      float across = abs(r.x * l.z - r.z * l.x);
      float along = abs(r.y - l.y);
      float ahead = step(0.0, dot(r.xz, l.xz));
      float lobe = exp(-across * across / (lobeAcross * lobeAcross)) * exp(-along * along / (lobeAlong * lobeAlong));
      reflected += c.rgb * c.a * lobe * ahead * 0.9;
    }
  }
  vec3 sky = mix(uSkyHorizon, uSkyTop, clamp(r.y, 0.0, 1.0));
  float fresnel = 0.04 + 0.5 * pow(1.0 - clamp(dot(-eye, n), 0.0, 1.0), 5.0);
  vec3 colour = albedo * light;
  colour += uNight * reflected * wetness;
  colour += sky * fresnel * wetness * (0.35 + 0.3 * (1.0 - uNight));
  gl_FragColor = vec4(qFog(colour, vDepth, uFog, uFogDensity), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function packSources(sources: readonly LightSource[]): { at: Vector4[]; colour: Vector4[] } {
  const at: Vector4[] = [];
  const colour: Vector4[] = [];
  for (let i = 0; i < MAX_SOURCES; i += 1) {
    const source = sources[i];
    if (source === undefined) {
      at.push(new Vector4(0, -100, 0, 0));
      colour.push(new Vector4(0, 0, 0, 0));
      continue;
    }
    at.push(new Vector4(source.at.x, source.at.y, source.at.z, source.pool));
    colour.push(new Vector4(source.colour.r, source.colour.g, source.colour.b, source.strength));
  }
  return { at, colour };
}

export function groundMaterial(
  mood: QuarterMood,
  tier: QuarterTier,
  sources: readonly LightSource[],
  surface: 'road' | 'pavement',
): ShaderMaterial {
  const packed = packSources(sources);
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uNight: { value: mood.night },
      uWet: { value: mood.wetness },
      uSurface: { value: surface === 'pavement' ? 1 : 0 },
      uReflect: { value: mood.night > 0 ? REFLECT_BY_TIER[tier] : 0 },
      uSunDir: { value: mood.sunDirection.clone() },
      uSun: { value: mood.sun.clone() },
      uSunStrength: { value: mood.sunStrength },
      uHemiSky: { value: mood.hemiSky.clone() },
      uHemiGround: { value: mood.hemiGround.clone() },
      uHemiStrength: { value: mood.hemiStrength },
      uSkyTop: { value: mood.skyTop.clone() },
      uSkyHorizon: { value: mood.skyHorizon.clone() },
      uFog: { value: mood.fog.clone() },
      uFogDensity: { value: mood.fogDensity },
      uSource: { value: packed.at },
      uSourceColour: { value: packed.colour },
      uParadeKerb: { value: S.paradeKerb },
      uLaneWest: { value: S.laneWestKerb },
      uLaneEast: { value: S.laneEastKerb },
      uLaneTo: { value: S.laneTo },
    },
  });
}
