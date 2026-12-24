/**
 * The road kit's materials, and the one hook Lane 2's material sets come in by.
 *
 * Seven materials draw every road in the city: asphalt, paving, kerb stone,
 * tactile paving, the gutter, the verge, and paint. Each is a
 * `MeshStandardMaterial` (real PBR: albedo, roughness and normal maps, the
 * environment in its reflections) with one shader patch on top that every
 * road surface shares:
 *
 * - **variation in world space**: large slow changes of tone, so two lanes
 *   never match and a tile never repeats where a player can see it;
 * - **asphalt only**: patches of newer, darker surface with sealed seams,
 *   wheel tracks polished smoother, oil down the middle of a lane;
 * - **paint**: worn through to the asphalt by the class's wear, in world
 *   space, so no two dashes wear alike;
 * - **wet**: one shared `wetness` (`docs/design/WEATHER.md` §6) darkens the
 *   porous surfaces, drops their roughness, and fills puddles where the
 *   noise and the camber put water; a puddle is a mirror of the sky;
 * - **light on the ground**: up to `ROAD_LIGHTS.maxLights` lamps and signal
 *   heads light the road through three's own physical lighting function, so
 *   a streetlamp throws a pool and the wet road under it shows the lamp's
 *   reflection stretched toward the camera, without a light per lamp in the
 *   scene. All the road's materials share these uniforms: one update a frame.
 *
 * **The hook.** `setRoadMaterialSet` takes Lane 2's CC0 sets (KTX2, streamed)
 * when they land. Until then the kit uses its generated maps
 * (`roadTextures.ts`). Nothing else in the kit knows which it is drawing with.
 */

import {
  Color,
  MeshStandardMaterial,
  type Texture,
  Vector3,
  Vector4,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import {
  ASPHALT,
  GUTTER,
  KERB_STONE,
  PAVING,
  ROAD_LIGHTS,
  SLEET,
  WET,
  WINTER,
} from '@roomate/content';

/** A colour as a GLSL vec3, in the working (linear) space. */
function glsl(hex: string): string {
  const c = new Color(hex);
  return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
}
import {
  asphaltPixels,
  coverPixels,
  gratePixels,
  kerbStonePixels,
  pavingPixels,
  plainPixels,
  surfaceMaps,
  tactilePixels,
  toTexture,
  vergePixels,
  worldNoisePixels,
  type SurfaceMaps,
} from './roadTextures.ts';

export type RoadSurfaceId = 'asphalt' | 'paving' | 'kerb' | 'tactile' | 'verge';

/** What Lane 2 hands over: maps for each surface, in metres per tile. */
export type RoadMaterialSet = Readonly<Record<RoadSurfaceId, SurfaceMaps>>;

let override: Partial<RoadMaterialSet> = {};
let generated: RoadMaterialSet | null = null;

/** The two surfaces with real pictures of their own (`roadAssets.ts`). */
type StreamedId = 'asphalt' | 'paving';

/** Which of the kit's materials draw with each surface's maps. */
const USES: Readonly<Record<RoadSurfaceId, readonly (keyof RoadMaterials)[]>> = {
  asphalt: ['asphalt'],
  paving: ['paving'],
  kerb: ['kerb', 'gutter'],
  tactile: ['tactile'],
  verge: ['verge'],
};

/**
 * Replace some or all of the generated maps with a real material set
 * (Lane 2's, or the approved CC0 sets in `roadAssets.ts`). Materials already
 * drawn take the new maps in place, so a street loaded on the generated maps
 * sharpens when the real ones stream in, without a redraw.
 */
export function setRoadMaterialSet(set: Partial<RoadMaterialSet>): void {
  wear(set);
  if (!cache || !set.asphalt) return;
  cache.asphalt.color.setScalar(ASPHALT.photo.lift);
  cache.asphalt.normalScale.setScalar(ASPHALT.photo.normal);
}

/**
 * The generated maps for a surface whose pictures did not come, or in a street
 * that never asks for them. Painting them is a tenth of a second of the page
 * standing still, so nobody waits for it who will not see it.
 */
export function paintRoadSurface(id: StreamedId): void {
  wear({
    [id]:
      id === 'asphalt'
        ? surfaceMaps(asphaltPixels(), ASPHALT.tile, ASPHALT.normalStrength)
        : surfaceMaps(pavingPixels(), PAVING.tile, PAVING.normalStrength),
  });
}

function wear(set: Partial<RoadMaterialSet>): void {
  override = { ...override, ...set };
  if (!cache) return;
  for (const id of Object.keys(set) as RoadSurfaceId[]) {
    const maps = set[id];
    if (!maps) continue;
    for (const name of USES[id]) {
      const material = cache[name];
      material.map = maps.map;
      material.roughnessMap = maps.roughnessMap;
      material.normalMap = maps.normalMap;
      material.needsUpdate = true;
    }
  }
}

function generatedSet(): RoadMaterialSet {
  generated ??= {
    /* Only their colour, until `roadAssets.ts` has their pictures or `paintRoadSurface` is asked. */
    asphalt: surfaceMaps(plainPixels(ASPHALT.base), ASPHALT.tile, ASPHALT.normalStrength),
    paving: surfaceMaps(plainPixels(PAVING.base), PAVING.tile, PAVING.normalStrength),
    kerb: surfaceMaps(kerbStonePixels(), KERB_STONE.tile, 0.6),
    tactile: surfaceMaps(tactilePixels(), 0.4, 1.2),
    verge: surfaceMaps(vergePixels(), 1.5, 0.8),
  };
  return generated;
}

/** Shared by every road material: one write a frame moves them all. */
export const roadUniforms = {
  uWetness: { value: 0 },
  /** Winter on the road, 0 to 1 (`WINTER`): slush on the carriageway, trodden snow on the stone. */
  uRoadSnow: { value: 0 },
  /**
   * Sleet on the road (`SLEET`): drops ringing the puddles, 0 to 1; the
   * clock they ring on, seconds; extra standing water; and the lamps'
   * reflections in the wet, times their usual strength.
   */
  uRoadRipple: { value: 0 },
  uRoadTime: { value: 0 },
  uRoadPuddleExtra: { value: 0 },
  uRoadGlint: { value: 1 },
  uRoadNoise: { value: null as Texture | null },
  uRoadLightCount: { value: 0 },
  uRoadLightPos: { value: Array.from({ length: ROAD_LIGHTS.maxLights }, () => new Vector3()) },
  /** rgb is colour times intensity; w is the cone's cosine, or -2 for all round. */
  uRoadLightColor: { value: Array.from({ length: ROAD_LIGHTS.maxLights }, () => new Vector4()) },
  uRoadLightRange: { value: Array.from({ length: ROAD_LIGHTS.maxLights }, () => 1) },
};

function noiseTexture(): Texture {
  if (roadUniforms.uRoadNoise.value) return roadUniforms.uRoadNoise.value;
  const size = 256;
  const texture = toTexture(worldNoisePixels(size), size, false, 1);
  texture.repeat.set(1, 1);
  roadUniforms.uRoadNoise.value = texture;
  return texture;
}

interface PatchOptions {
  readonly kind: 'asphalt' | 'paint' | 'stone';
  /** How much water darkens it: 1 porous, 0 sealed. */
  readonly porosity: number;
  /** Whether water stands on it. */
  readonly puddles: boolean;
  /** Large-scale tone variation, as a fraction. */
  readonly macro: number;
}

const COMMON_PARS = /* glsl */ `
uniform float uWetness;
uniform sampler2D uRoadNoise;
varying vec3 vRoadWorld;
varying vec2 vRoad;
float roadHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
/* The same squares on every phone: \`roadHash\` multiplies up what a float rounds off. */
float patchHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`;

const LIGHT_PARS = /* glsl */ `
uniform int uRoadLightCount;
uniform vec3 uRoadLightPos[ROAD_LIGHTS];
uniform vec4 uRoadLightColor[ROAD_LIGHTS];
uniform float uRoadLightRange[ROAD_LIGHTS];
`;

function patch(material: MeshStandardMaterial, options: PatchOptions): void {
  noiseTexture();
  const { kind } = options;
  /* The road takes its winter from this patch (`uRoadSnow`), not the lying-snow cover. */
  material.userData.roomateGround = kind;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, roadUniforms, {
      uPorosity: { value: options.porosity },
      uMacro: { value: options.macro },
    });
    shader.defines = {
      ...(shader.defines ?? {}),
      ROAD_LIGHTS: ROAD_LIGHTS.maxLights,
      ...(kind === 'asphalt' ? { ROAD_ASPHALT: 1 } : {}),
      ...(kind === 'paint' ? { ROAD_PAINT: 1 } : {}),
      ...(options.puddles ? { ROAD_PUDDLES: 1 } : {}),
    };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 aRoad;
varying vec3 vRoadWorld;
varying vec2 vRoad;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vRoadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
#ifdef USE_INSTANCING
vRoadWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
vRoad = aRoad;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${COMMON_PARS}
${LIGHT_PARS}
uniform float uPorosity;
uniform float uMacro;
uniform float uRoadSnow;
uniform float uRoadRipple;
uniform float uRoadTime;
uniform float uRoadPuddleExtra;
uniform float uRoadGlint;
/* Rings spreading on standing water: one drop a cell, each on its own beat
   (SLEET rippleRate and rippleCellM). The slope of the water, in world x and z. */
vec2 roadRipple(vec2 at, float time) {
  vec2 cellAt = at / ${SLEET.rippleCellM.toFixed(3)};
  vec2 base = floor(cellAt);
  vec2 slope = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      vec2 drop = cell + vec2(roadHash(cell + 0.17), roadHash(cell + 3.71)) * 0.8 + 0.1;
      float beat = fract(time * ${SLEET.rippleRate.toFixed(2)} * (0.7 + roadHash(cell + 9.3) * 0.6) + roadHash(cell + 5.1));
      vec2 away = cellAt - drop;
      float d = length(away);
      float ring = beat * 1.4;
      float wave = sin((d - ring) * 26.0) * smoothstep(0.22, 0.0, abs(d - ring)) * (1.0 - beat);
      slope += away / max(d, 0.001) * wave;
    }
  }
  return slope;
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec4 roadN = texture2D(uRoadNoise, vRoadWorld.xz / ${ASPHALT.macroScale.toFixed(1)});
vec4 roadFine = texture2D(uRoadNoise, vRoadWorld.xz / 4.0);
diffuseColor.rgb *= 1.0 + (roadN.r - 0.5) * 2.0 * uMacro + (roadFine.g - 0.5) * uMacro;
float roadTrack = 0.0;
#ifdef ROAD_ASPHALT
{
  /* Patches: a few cells of the road have been dug up and relaid. */
  vec2 cellAt = vRoadWorld.xz / ${ASPHALT.patch.cellM.toFixed(2)};
  vec2 pc = floor(cellAt);
  if (patchHash(pc) < ${(ASPHALT.patchDensity * 0.2).toFixed(3)} * vRoad.y) {
    vec2 size = mix(vec2(${ASPHALT.patch.minM.toFixed(2)}), vec2(${ASPHALT.patch.maxM.toFixed(2)}), vec2(patchHash(pc + 41.0), patchHash(pc + 59.0)));
    vec2 room = vec2(${(ASPHALT.patch.cellM - ASPHALT.patch.raggedM * 2).toFixed(2)}) - size;
    vec2 lo = ${ASPHALT.patch.raggedM.toFixed(2)} + room * vec2(patchHash(pc + 13.0), patchHash(pc + 27.0));
    vec2 f = (cellAt - pc) * ${ASPHALT.patch.cellM.toFixed(2)};
    vec2 toEdge = min(f - lo, lo + size - f);
    /* Cut by hand: the edge wanders, and its seal is worn through in places. */
    vec4 cut = texture2D(uRoadNoise, vRoadWorld.xz / 1.3);
    float edge = min(toEdge.x, toEdge.y) + (cut.r - 0.5) * ${(ASPHALT.patch.raggedM * 2).toFixed(2)};
    float patchIn = smoothstep(-0.02, 0.02, edge);
    float seam = patchIn * (1.0 - smoothstep(0.0, ${ASPHALT.patch.sealM.toFixed(2)}, edge)) * smoothstep(0.35, 0.6, cut.g);
    diffuseColor.rgb *= mix(1.0, 0.86 + roadFine.a * 0.1, patchIn) * (1.0 - seam * ${ASPHALT.patch.seal.toFixed(2)});
  }
  /* Wheel tracks either side of a lane's middle, oil down the middle. */
  if (vRoad.x < 50.0) {
    float lane = abs(vRoad.x);
    roadTrack = 1.0 - smoothstep(0.1, 0.55, abs(lane - 0.85));
    float stain = 1.0 - smoothstep(0.0, 0.5, lane);
    diffuseColor.rgb *= 1.0 - stain * ${ASPHALT.laneStain.toFixed(3)} * (0.5 + roadFine.g);
    diffuseColor.rgb *= 1.0 + roadTrack * 0.02 * roadFine.r;
  }
}
#endif
#ifdef ROAD_PAINT
{
  /* Paint worn through: fine world noise against the piece's own wear. */
  float erode = roadFine.b * 0.75 + roadFine.a * 0.25;
  if (erode < vRoad.x * 0.8) discard;
  diffuseColor.rgb *= 0.86 + 0.14 * roadN.b;
}
#endif
float roadWet = uWetness;
float roadPuddle = 0.0;
#ifdef ROAD_PUDDLES
{
  float rise = smoothstep(${WET.puddleFrom.toFixed(2)}, 1.0, roadWet);
  float field = clamp((roadN.g * 0.6 + roadFine.r * 0.4 - 0.3) / 0.4, 0.0, 1.0);
  float level = rise * (${WET.puddleCover.toFixed(3)} + uRoadPuddleExtra);
  roadPuddle = smoothstep(1.0 - level - 0.06, 1.0 - level + 0.05, field) * step(0.001, level);
}
#endif
diffuseColor.rgb *= mix(1.0, ${WET.darken.toFixed(3)}, roadWet * uPorosity);
diffuseColor.rgb *= 1.0 - roadPuddle * 0.25;
float roadSnow = 0.0;
#if defined(ROAD_ASPHALT)
{
  /*
   * A ploughed road (15 December, the founder's aerial: no camouflage
   * blotches): the wheel tracks run clear and wet, slush lies in a ridge
   * down the crown between them and along the lane edges, and the
   * junctions and parking bands carry it in looser drifts.
   */
  float field = roadFine.r * 0.6 + roadN.b * 0.4;
  float lie;
  if (vRoad.x < 50.0) {
    float lane = abs(vRoad.x);
    float crown = 1.0 - smoothstep(0.16, 0.4, lane);
    float edge = smoothstep(1.2, 1.6, lane);
    /* Follow-up 3, 16 December: the road is ploughed clear; slush keeps to the lane edges. */
    lie = max(crown * 0.25, edge) * smoothstep(0.2, 0.55, field + 0.12);
  } else {
    lie = smoothstep(0.55, 0.85, field) * 0.45;
  }
  /* Broken up along its length: tyres have cut through it here and there. */
  lie *= smoothstep(0.28, 0.62, roadFine.g * 0.55 + roadN.r * 0.45);
  roadSnow = lie * (1.0 - roadTrack) * ${WINTER.slush.toFixed(3)};
  /* The tracks themselves run dark and wet. */
  diffuseColor.rgb *= 1.0 - roadTrack * 0.18 * uRoadSnow;
}
diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(WINTER.slushColour)}, roadSnow * uRoadSnow);
#elif defined(ROAD_PAINT)
roadSnow = smoothstep(0.5, 0.8, roadFine.r) * ${(WINTER.slush * WINTER.paintSlush).toFixed(3)};
diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(WINTER.slushColour)}, roadSnow * uRoadSnow);
#else
roadSnow = smoothstep(0.14, 0.42, roadN.g * 0.5 + roadFine.b * 0.5) * ${WINTER.pavement.toFixed(3)};
diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(WINTER.coverColour)}, roadSnow * uRoadSnow);
#endif
roadSnow *= uRoadSnow * (1.0 - roadPuddle);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
#ifdef ROAD_ASPHALT
roughnessFactor -= roadTrack * ${ASPHALT.trackPolish.toFixed(3)};
#endif
roughnessFactor = mix(roughnessFactor, min(roughnessFactor, ${WET.roughness.toFixed(3)}), roadWet);
roughnessFactor = mix(roughnessFactor, ${WET.puddleRoughness.toFixed(3)}, roadPuddle);
roughnessFactor = mix(roughnessFactor, 0.6, roadSnow);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
normal = normalize(mix(normal, nonPerturbedNormal, max(max(roadPuddle, roadWet * 0.8), roadSnow)));
if (uRoadRipple > 0.001 && roadPuddle > 0.01) {
  vec2 rippleSlope = roadRipple(vRoadWorld.xz, uRoadTime) * 0.16 * uRoadRipple * roadPuddle;
  vec3 rippleUp = normalize(vec3(-rippleSlope.x, 1.0, -rippleSlope.y));
  normal = normalize(mix(normal, (viewMatrix * vec4(rippleUp, 0.0)).xyz, roadPuddle));
}`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
/* Dry, rough stone and asphalt shadow their own grazing reflections, so
   the sky only shows faintly; a wet surface mirrors it, a puddle most of all. */
radiance *= mix(${WET.dryReflection.toFixed(2)}, 1.0, roadWet);
radiance *= 1.0 + roadWet * ${(WET.envBoost - 1).toFixed(2)} + roadPuddle * ${WET.puddleSky.toFixed(2)};
{
  vec3 roadDown = normalize((viewMatrix * vec4(0.0, -1.0, 0.0, 0.0)).xyz);
  for (int i = 0; i < ROAD_LIGHTS; i++) {
    if (i >= uRoadLightCount) break;
    vec3 lv = uRoadLightPos[i] - geometryPosition;
    float d = max(length(lv), 0.05);
    vec4 lc = uRoadLightColor[i];
    vec3 dir = lv / d;
    float range = uRoadLightRange[i];
    /* The pool on the ground ends at the lamp's range; its reflection in
       the wet carries much further, as a streak towards the viewer. */
    float pool = pow(saturate(1.0 - pow(d / range, 4.0)), 2.0);
    float glint = pow(saturate(1.0 - pow(d / (range * ${WET.reflectionReach.toFixed(1)}), 4.0)), 2.0);
    float cone = lc.a > -1.0 ? smoothstep(lc.a, min(1.0, lc.a + 0.4), dot(-dir, roadDown)) : 1.0;
    vec3 roadIrr = saturate(dot(geometryNormal, dir)) * lc.rgb * cone / max(d * d, 1.0);
    reflectedLight.directDiffuse += roadIrr * pool * BRDF_Lambert(material.diffuseContribution);
    reflectedLight.directSpecular += roadIrr * glint * uRoadGlint * BRDF_GGX(dir, geometryViewDir, geometryNormal, material) * material.multiScatteringCompensation;
  }
}`,
      );
  };
  material.customProgramCacheKey = () => `road-${kind}-${options.puddles ? 'p' : 'n'}`;
}

/** Every material the kit draws with. */
export interface RoadMaterials {
  readonly asphalt: MeshStandardMaterial;
  readonly paving: MeshStandardMaterial;
  readonly kerb: MeshStandardMaterial;
  readonly tactile: MeshStandardMaterial;
  readonly gutter: MeshStandardMaterial;
  readonly verge: MeshStandardMaterial;
  readonly paint: MeshStandardMaterial;
  /** Cast iron set into the road: a gully grate, a manhole cover. */
  readonly grate: MeshStandardMaterial;
  readonly cover: MeshStandardMaterial;
}

let cache: RoadMaterials | null = null;

function surface(maps: SurfaceMaps, roughness: number, colour = '#ffffff'): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: new Color(colour),
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    roughness,
    metalness: 0,
  });
}

/** The kit's materials, built once and shared by every road in the scene. */
export function roadMaterials(): RoadMaterials {
  if (cache) return cache;
  const set: RoadMaterialSet = { ...generatedSet(), ...override };
  const asphalt = surface(set.asphalt, 1);
  patch(asphalt, { kind: 'asphalt', porosity: 1, puddles: true, macro: ASPHALT.macroStrength });
  const paving = surface(set.paving, 1);
  patch(paving, { kind: 'stone', porosity: 0.9, puddles: true, macro: 0.1 });
  const kerb = surface(set.kerb, 1);
  patch(kerb, { kind: 'stone', porosity: 0.6, puddles: false, macro: 0.06 });
  const tactile = surface(set.tactile, 1);
  patch(tactile, { kind: 'stone', porosity: 0.8, puddles: false, macro: 0.05 });
  const gutter = surface(set.kerb, GUTTER.roughness, GUTTER.base);
  patch(gutter, { kind: 'stone', porosity: 0.9, puddles: true, macro: 0.12 });
  const verge = surface(set.verge, 1);
  patch(verge, { kind: 'stone', porosity: 0.3, puddles: false, macro: 0.2 });
  const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  patch(paint, { kind: 'paint', porosity: 0.35, puddles: true, macro: 0.05 });
  paint.polygonOffset = true;
  paint.polygonOffsetFactor = -2;
  paint.polygonOffsetUnits = -2;
  const iron = (maps: SurfaceMaps): MeshStandardMaterial => {
    const m = new MeshStandardMaterial({
      map: maps.map,
      roughnessMap: maps.roughnessMap,
      normalMap: maps.normalMap,
      roughness: 1,
      metalness: 0.55,
    });
    patch(m, { kind: 'stone', porosity: 0.3, puddles: false, macro: 0.04 });
    return m;
  };
  /* One texture tile is one grate or one cover: their UVs run 0 to 1. */
  const grate = iron(surfaceMaps(gratePixels(), 1, 1.4));
  const cover = iron(surfaceMaps(coverPixels(), 1, 1.0));
  cache = { asphalt, paving, kerb, tactile, gutter, verge, paint, grate, cover };
  return cache;
}

/** Set the street's one wetness, 0 dry to 1 soaked (`docs/design/WEATHER.md` §6). */
export function setRoadWetness(wetness: number): void {
  roadUniforms.uWetness.value = Math.max(0, Math.min(1, wetness));
}

/** GPU bytes held by the road's textures, mipmaps included. */
export function roadTextureBytes(): number {
  const set: RoadMaterialSet = { ...generatedSet(), ...override };
  let bytes = 0;
  const seen = new Set<Texture>();
  const noise = noiseTexture();
  for (const maps of [
    ...Object.values(set),
    { map: noise, roughnessMap: noise, normalMap: noise },
  ]) {
    for (const t of [maps.map, maps.roughnessMap, maps.normalMap]) {
      if (seen.has(t)) continue;
      seen.add(t);
      const image = t.image as { width?: number; height?: number } | null;
      /* A GPU-compressed texture holds about a byte a texel, a raw one four. */
      const perTexel = 'isCompressedTexture' in t ? 1 : 4;
      bytes += (image?.width ?? 0) * (image?.height ?? 0) * perTexel * (4 / 3);
    }
  }
  return bytes;
}
