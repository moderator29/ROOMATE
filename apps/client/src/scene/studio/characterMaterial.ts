/**
 * Fur, cloth, gold and glass out of one material.
 *
 * Every generated raccoon arrived as a single mesh with a single material:
 * one baked colour texture, metalness zero, roughness 0.55 everywhere. That
 * is why the chain and the sunglasses read as flat at phone size — they were
 * being shaded as if they were fur.
 *
 * The models cannot be split without regenerating them, but the baked
 * texture already tells us what each pixel is: the chain is the only
 * saturated gold in it and the lenses are the only near-black. So roughness
 * and metalness are worked out per pixel from the colour that was baked, in
 * the shader, at no cost in file size, draw calls or load time.
 *
 * Metal needs something to reflect or it renders black, so the stage builds
 * a tiny environment once and hands it over with the material.
 */

import {
  Mesh,
  MeshStandardMaterial,
  type Material,
  type Object3D,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { CHARACTER_LIGHT, STAGE_LIGHTS, STAGE_MATERIAL } from '@roomate/content';
import { createStudioEnvironment } from './studioEnvironment.ts';

const { gold, lens } = STAGE_MATERIAL;

const n = (value: number): string => value.toFixed(5);

/** Hue, saturation and value of a baked colour. Declared beside the chunks. */
const HSV = /* glsl */ `
  vec3 roomateHsv(vec3 rgb) {
    float high = max(rgb.r, max(rgb.g, rgb.b));
    float low = min(rgb.r, min(rgb.g, rgb.b));
    float span = high - low;
    float hue = 0.0;
    if (span > 0.00001) {
      if (high == rgb.r) hue = mod((rgb.g - rgb.b) / span, 6.0);
      else if (high == rgb.g) hue = (rgb.b - rgb.r) / span + 2.0;
      else hue = (rgb.r - rgb.g) / span + 4.0;
      hue /= 6.0;
    }
    return vec3(hue, high <= 0.00001 ? 0.0 : span / high, high);
  }
`;

/**
 * Replaces the standard material's roughness and metalness lookups. Both
 * chunks declare the factor the lighting model then reads, so this declares
 * them itself and the originals are dropped.
 */
const sort = (wearsGold: boolean, wearsShades: boolean): string => /* glsl */ `
  vec3 roomateHsvHere = roomateHsv(diffuseColor.rgb);
  float roomateSoft = ${n(STAGE_MATERIAL.softness)};

  // The chain: the one saturated gold in the bake.
  float roomateGold =
    smoothstep(${n(gold.hueMin)} - roomateSoft, ${n(gold.hueMin)}, roomateHsvHere.x) *
    (1.0 - smoothstep(${n(gold.hueMax)}, ${n(gold.hueMax)} + roomateSoft, roomateHsvHere.x)) *
    smoothstep(${n(gold.saturationMin)} - roomateSoft, ${n(gold.saturationMin)}, roomateHsvHere.y) *
    smoothstep(${n(gold.valueMin)} - roomateSoft, ${n(gold.valueMin)}, roomateHsvHere.z);

  roomateGold *= ${wearsGold ? '1.0' : '0.0'};

  // The lenses: the one near-black, near-grey in the bake.
  float roomateLens =
    (1.0 - smoothstep(${n(lens.valueMax)}, ${n(lens.valueMax)} + roomateSoft, roomateHsvHere.z)) *
    (1.0 - smoothstep(${n(lens.saturationMax)}, ${n(lens.saturationMax)} + roomateSoft, roomateHsvHere.y));
  roomateLens *= (1.0 - roomateGold) * ${wearsShades ? '1.0' : '0.0'};

  float roughnessFactor = ${n(STAGE_MATERIAL.furRoughness)};
  roughnessFactor = mix(roughnessFactor, ${n(gold.roughness)}, roomateGold);
  roughnessFactor = mix(roughnessFactor, ${n(lens.roughness)}, roomateLens);

  float metalnessFactor = 0.0;
  metalnessFactor = mix(metalnessFactor, ${n(gold.metalness)}, roomateGold);
  metalnessFactor = mix(metalnessFactor, ${n(lens.metalness)}, roomateLens);
`;

const { key, rim } = CHARACTER_LIGHT;
const rad = Math.PI / 180;
/** The key's direction in view space: x right, y up, z towards the camera. */
const KEY_DIR = [
  -Math.sin(key.azimuthDeg * rad) * Math.cos(key.elevationDeg * rad),
  Math.sin(key.elevationDeg * rad),
  Math.cos(key.azimuthDeg * rad) * Math.cos(key.elevationDeg * rad),
] as const;
const vec3 = (v: readonly number[]): string => `vec3(${v.map(n).join(', ')})`;

/**
 * The character light (CH-23, `CHARACTER_LIGHT`): a wrapped key from beside
 * the lens and a fresnel rim, added to what the scene's own lights gave, so
 * a raccoon never goes to silhouette against a bright background.
 */
const CHARACTER_LIGHT_CHUNK = /* glsl */ `
  {
    vec3 roomateN = normalize(normal);
    vec3 roomateV = normalize(vViewPosition);
    vec3 roomateKey = normalize(${vec3(KEY_DIR)});
    float roomateWrap = ${n(key.wrap)};
    float roomateLit = max(0.0, (dot(roomateN, roomateKey) + roomateWrap) / (1.0 + roomateWrap));
    outgoingLight += diffuseColor.rgb * ${vec3(key.colour)} * roomateLit * ${n(key.intensity)};
    float roomateEdge = pow(1.0 - clamp(dot(roomateN, roomateV), 0.0, 1.0), ${n(rim.power)});
    float roomateSide = mix(1.0, clamp(dot(roomateN.xy, normalize(roomateKey.xy)) * 0.5 + 0.5, 0.0, 1.0), ${n(rim.keySide)});
    outgoingLight += ${vec3(rim.colour)} * roomateEdge * roomateSide * ${n(rim.intensity)} * (0.35 + 0.65 * diffuseColor.rgb);
  }
  #include <opaque_fragment>
`;

/** One environment for the page: it is the same studio wherever a raccoon stands. */
let environment: Texture | null = null;

function studioEnvironment(renderer: WebGLRenderer): Texture {
  environment ??= createStudioEnvironment(renderer);
  return environment;
}

/**
 * What a raccoon is standing in. The studio is a dark violet booth; the flat
 * is a green room in daylight, and a raccoon lit for the booth reads as a
 * silhouette in it.
 */
export interface CharacterLighting {
  readonly environment: Texture;
  readonly intensity: number;
}

/** Materials already tuned. The GLB cache shares them between every mount. */
const tuned = new WeakSet<MeshStandardMaterial>();

/** What the tuning put on each material, so a copy can be given it too. */
const hooks = new WeakMap<
  Material,
  { readonly key: () => string; readonly compile: MeshStandardMaterial['onBeforeCompile'] }
>();

/**
 * Gives a copied material the tuning of the one it was copied from. three's
 * `clone` leaves shader hooks behind, and every raccoon in the game wears a
 * copy, so from 10 to 22 December the chain was plastic, the lenses were
 * matt and nobody had the character light outside the studio.
 */
export function carryTuning(from: Material, to: Material): void {
  const tuning = hooks.get(from);
  if (tuning === undefined) return;
  to.customProgramCacheKey = tuning.key;
  to.onBeforeCompile = tuning.compile;
  hooks.set(to, tuning);
}

/**
 * Sorts every standard material under `root` into fur, gold and glass, and
 * gives it something to reflect. Safe to call on every mount: the work is
 * done once per material, not once per raccoon on screen.
 */
export function tuneCharacterMaterials(
  root: Object3D,
  renderer: WebGLRenderer,
  characterId: string,
  lighting?: CharacterLighting,
): void {
  const env = lighting?.environment ?? studioEnvironment(renderer);
  const intensity = lighting?.intensity ?? STAGE_LIGHTS.env.intensity;
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const material: unknown = child.material;
    if (!(material instanceof MeshStandardMaterial)) return;
    material.envMap = env;
    material.envMapIntensity = intensity;
    if (tuned.has(material)) return;
    tuned.add(material);
    const body = sort(
      STAGE_MATERIAL.wearsGold[characterId] === true,
      STAGE_MATERIAL.wearsShades[characterId] === true,
    );
    // Three keys its program cache on the text of `onBeforeCompile`, which
    // is the same function for every raccoon: without a key of our own, the
    // first character compiled would lend its shader to the other two and
    // the Freeloader's cotton T-shirt would come out as sheet gold.
    const key = (): string => `roomate-character-${characterId}`;
    const compile: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${HSV}`)
        .replace('#include <roughnessmap_fragment>', body)
        .replace('#include <metalnessmap_fragment>', '')
        .replace('#include <opaque_fragment>', CHARACTER_LIGHT_CHUNK);
    };
    material.customProgramCacheKey = key;
    material.onBeforeCompile = compile;
    hooks.set(material, { key, compile });
    material.needsUpdate = true;
  });
}
