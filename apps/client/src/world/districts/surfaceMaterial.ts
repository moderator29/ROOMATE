/**
 * A district surface: a CC0 PBR set laid on by world position, in metres.
 *
 * The districts are built from instanced and merged pieces of every size, so
 * a texture on a mesh's own UVs would stretch: a 40 m road and a 0.1 m kerb
 * would wear one tile each. Instead the maps are projected from the world
 * along whichever axis the surface faces (a box projection), at the set's
 * real size (`DISTRICT_SURFACES[id].metresPerTile`). A road, a kerb and a
 * wall of one set therefore read at one scale, and the same material serves
 * every piece of it in one draw call.
 *
 * A slow macro variation in the albedo (two octaves of value noise, a few
 * tens of metres across) breaks the repeat that a tiled set shows from a
 * height: the "no distracting texture repetition" gate in GRAPHICS.md §9.
 *
 * Until the maps arrive (they stream once the district opens) the material
 * is its tint alone, so nothing is ever drawn missing.
 */

import {
  Color,
  DataTexture,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import {
  DISTRICT_SURFACES,
  SEED_DISTRICT,
  firstCopyOf,
  firstSetOf,
  type DistrictSurfaceId,
} from '@roomate/content';
import { openedPicture } from '../../render/openingPicture.ts';

/** Where `tools/textures/bake-districts.ts` writes the sets. */
export const DISTRICT_TEXTURE_BASE = '/assets/districts/textures';

interface SurfaceMaps {
  readonly color: Texture;
  readonly normal: Texture;
  readonly orm: Texture;
}

const cache = new Map<DistrictSurfaceId, Promise<SurfaceMaps>>();
const loader = new TextureLoader();
const ROW_FIRST = firstSetOf(SEED_DISTRICT);

function prepare(texture: Texture, colour: boolean): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (colour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Fetches a set once, however many materials wear it. */
export function loadSurface(id: DistrictSurfaceId): Promise<SurfaceMaps> {
  const held = cache.get(id);
  if (held !== undefined) return held;
  const map = (name: string): Promise<Texture> => {
    const url = `${DISTRICT_TEXTURE_BASE}/${id}/${name}.webp`;
    /* The Row opens on small copies of the two it wears; any other set comes whole. */
    return ROW_FIRST.includes(firstCopyOf(url))
      ? openedPicture(url, ROW_FIRST)
      : loader.loadAsync(url);
  };
  const made = Promise.all([map('color'), map('normal'), map('orm')]).then(
    ([color, normal, orm]) => ({
      color: prepare(color, true),
      normal: prepare(normal, false),
      orm: prepare(orm, false),
    }),
  );
  cache.set(id, made);
  return made;
}

export interface SurfaceOptions {
  /** Multiplies the albedo: one set, many colours. */
  readonly tint?: string;
  /** Multiplies the set's own roughness. */
  readonly roughness?: number;
  readonly metalness?: number;
  /** Strength of the normal map. */
  readonly normalScale?: number;
  /** Scale on the set's real tile size (2 = tiles twice as large). */
  readonly scale?: number;
  /** 0..1: how strongly the slow albedo variation shows. */
  readonly macro?: number;
  /** Ambient occlusion strength from the set's AO map. */
  readonly ao?: number;
  /** Multiply each piece's own colour in (merged batches, `batch.ts`). */
  readonly vertexColors?: boolean;
}

const VERTEX_PARS = /* glsl */ `
varying vec3 vDistrictWorld;
varying vec3 vDistrictNormal;
`;

const VERTEX_MAIN = /* glsl */ `
{
  vec4 dw = vec4(transformed, 1.0);
  vec3 dn = objectNormal;
  #ifdef USE_INSTANCING
    dw = instanceMatrix * dw;
    dn = mat3(instanceMatrix) * dn;
  #endif
  dw = modelMatrix * dw;
  vDistrictWorld = dw.xyz;
  vDistrictNormal = normalize(mat3(modelMatrix) * dn);
}
`;

const FRAGMENT_PARS = /* glsl */ `
varying vec3 vDistrictWorld;
varying vec3 vDistrictNormal;
uniform float uDistrictTile;
uniform float uDistrictMacro;
vec2 dUv;
float districtHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float districtNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(districtHash(i), districtHash(i + vec2(1.0, 0.0)), u.x),
    mix(districtHash(i + vec2(0.0, 1.0)), districtHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
/* A graphics card reads a map's size off a block of two by two pixels. Where a
   curved piece turns from one axis to the next, pixels of one block chose
   differently and left a broken line of stray pixels along the turn: all four
   choose by the normal at the middle of their block. */
vec3 districtFacing() {
  vec2 side = mod(floor(gl_FragCoord.xy), 2.0) - 0.5;
  return vDistrictNormal - side.x * dFdx(vDistrictNormal) - side.y * dFdy(vDistrictNormal);
}
vec2 districtUv() {
  vec3 facing = districtFacing();
  vec3 n = abs(facing);
  vec2 p;
  if (n.y >= n.x && n.y >= n.z) p = vec2(vDistrictWorld.x, -vDistrictWorld.z);
  else if (n.x >= n.z) p = vec2(vDistrictWorld.z * sign(facing.x), vDistrictWorld.y);
  else p = vec2(-vDistrictWorld.x * sign(facing.z), vDistrictWorld.y);
  return p * uDistrictTile;
}
`;

const MACRO = /* glsl */ `
#include <map_fragment>
{
  vec2 mp = vDistrictWorld.xz;
  float m = districtNoise(mp * 0.045) * 0.65 + districtNoise(mp * 0.19) * 0.35;
  diffuseColor.rgb *= mix(1.0, 0.82 + m * 0.36, uDistrictMacro);
}
`;

/** The varyings three samples a standard material's maps with, and the switch that declares each. */
const MAP_UVS = {
  vMapUv: 'USE_MAP',
  vNormalMapUv: 'USE_NORMALMAP',
  vRoughnessMapUv: 'USE_ROUGHNESSMAP',
  vMetalnessMapUv: 'USE_METALNESSMAP',
  vAoMapUv: 'USE_AOMAP',
} as const;

/*
 * Every map is read where the point is in the world. Told to the compiler,
 * just after three declares the names, and not done by searching the text:
 * this runs before three writes its `#include` lines out, so a search of
 * main() found none of them and every face wore one whole tile whatever its
 * size (until 22 December). The lines themselves stay, because other patches
 * look for them (`winter/snowCover.ts`).
 */
const SAMPLE_BY_WORLD = Object.entries(MAP_UVS)
  .map(([name, on]) => `#ifdef ${on}\n#define ${name} dUv\n#endif`)
  .join('\n');

/** Exported for its test: what every material here does to three's shader. */
export function patch(
  shader: Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>,
  tile: { value: number },
  macro: { value: number },
): void {
  shader.uniforms['uDistrictTile'] = tile;
  shader.uniforms['uDistrictMacro'] = macro;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
    .replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX_MAIN}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
    .replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>\n${SAMPLE_BY_WORLD}`)
    .replace('void main() {', 'void main() {\n  dUv = districtUv();')
    .replace('#include <map_fragment>', MACRO);
}

/** True for a material whose maps belong to the shared cache. */
export function hasSharedMaps(material: MeshStandardMaterial): boolean {
  return material.userData['sharedMaps'] === true;
}

/**
 * A material wearing one of the district sets. The maps attach themselves
 * when they arrive; dispose the material as usual (the maps are shared and
 * stay cached for the next visit).
 */

export function surfaceMaterial(
  id: DistrictSurfaceId,
  options: SurfaceOptions = {},
): MeshStandardMaterial {
  const look = DISTRICT_SURFACES[id];
  const material = new MeshStandardMaterial({
    color: new Color(options.tint ?? '#ffffff'),
    roughness: options.roughness ?? 1,
    metalness: options.metalness ?? 0,
    vertexColors: options.vertexColors ?? false,
  });
  const tile = { value: 1 / (look.metresPerTile * (options.scale ?? 1)) };
  const macro = { value: options.macro ?? 0.6 };
  material.onBeforeCompile = (shader) => {
    patch(shader, tile, macro);
  };
  material.customProgramCacheKey = () => 'district-surface';
  /* Its maps are cached for every material and every visit: never dispose them with it. */
  material.userData['sharedMaps'] = true;
  void loadSurface(id)
    .then((maps) => {
      material.map = maps.color;
      material.normalMap = maps.normal;
      const strength = options.normalScale ?? 1;
      material.normalScale.set(strength, strength);
      material.roughnessMap = maps.orm;
      material.aoMap = maps.orm;
      material.aoMapIntensity = options.ao ?? 0.8;
      material.needsUpdate = true;
    })
    /* Without the maps the surface keeps its tint: plainer, never missing. */
    .catch(() => undefined);
  return material;
}

/** One white pixel: a map that changes nothing. */
const PLAIN = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
PLAIN.needsUpdate = true;

/**
 * A material wearing maps made in code (the kit's brick), projected in
 * world metres the same way the baked sets are, so a wall built from many
 * merged pieces carries one unbroken bond.
 */
export function projectedMaterial(
  maps: { readonly color: Texture; readonly normal: Texture | null },
  metresPerTile: number,
  options: SurfaceOptions = {},
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: new Color(options.tint ?? '#ffffff'),
    roughness: options.roughness ?? 1,
    metalness: options.metalness ?? 0,
    vertexColors: options.vertexColors ?? false,
    map: maps.color,
    normalMap: maps.normal,
    /* These say nothing here. They are worn so that it shares the baked sets' shader. */
    roughnessMap: PLAIN,
    aoMap: PLAIN,
  });
  const strength = options.normalScale ?? 1;
  material.normalScale.set(strength, strength);
  const tile = { value: 1 / (metresPerTile * (options.scale ?? 1)) };
  const macro = { value: options.macro ?? 0.6 };
  material.onBeforeCompile = (shader) => {
    patch(shader, tile, macro);
  };
  material.customProgramCacheKey = () => 'district-surface';
  material.userData['sharedMaps'] = true;
  return material;
}
