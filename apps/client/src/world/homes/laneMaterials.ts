/**
 * What a Leafy Modern lane is surfaced in: real CC0 maps, never flat colour
 * (`docs/HIGH-GEN-UPGRADE.md` item 1).
 *
 * - Tarmac and paving: the approved Poly Haven `clean_asphalt` and
 *   `concrete_pavement_02` (KTX2, `ROAD_ASSETS`), the sets Market Row's road
 *   uses, so a lane and a high street are laid from the same stock.
 * - Kerbs: the paving set again, pale and fine, as a sawn stone kerb is.
 * - Grass: ambientCG `Grass004` (CC0), cut to 1k WebP, for verges and lawns.
 *
 * All of it loads with the lane, never on first load. Until the maps land
 * the materials draw in their tints, so the lane is never missing.
 */

import {
  CanvasTexture,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { ROAD_ASSETS } from '@roomate/content';
import { roll } from '@roomate/world';

export interface LaneMaterials {
  readonly road: MeshStandardMaterial;
  readonly kerb: MeshStandardMaterial;
  readonly paving: MeshStandardMaterial;
  readonly grass: MeshStandardMaterial;
  /** The open ground past the gardens: the grass colour only, matte, so no far sheen. */
  readonly field: MeshStandardMaterial;
  readonly wear: MeshStandardMaterial;
}

const GRASS = {
  path: '/assets/textures/surfaces/grass/',
  metres: 2.4,
} as const;

/** The field's grass tile, metres: coarse, so its repeat does not read from the air. */
const FIELD_METRES = 9;

let made: LaneMaterials | null = null;
let streaming: Promise<void> | null = null;

function tiled(texture: Texture, colour: boolean, metres: number): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.repeat.set(1 / metres, 1 / metres);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Tyre tracks, patches and a sealed seam, painted once: the lived-in road of
 * the leafy suburb reference. u runs along the whole lane, v across it.
 */
function wearMap(length: number, seed: string): CanvasTexture {
  const width = 2048;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g === null) return new CanvasTexture(canvas);
  g.clearRect(0, 0, width, height);
  const perMetre = width / length;
  /* Wheel paths: two darker, polished bands each way, a little uneven. */
  for (const v of [0.2, 0.36, 0.64, 0.8]) {
    for (let x = 0; x < width; x += 4) {
      const wobble = Math.sin(x * 0.013 + v * 9) * 2.2 + Math.sin(x * 0.041) * 1.1;
      const strength = 0.1 + 0.06 * Math.sin(x * 0.007 + v * 3);
      g.fillStyle = `rgba(18, 18, 20, ${strength.toFixed(3)})`;
      g.fillRect(x, v * height + wobble - 5, 4, 10);
    }
  }
  /* Repairs: dark rectangles of newer tarmac, some across a lane. */
  for (let k = 0; k < Math.round(length / 18); k += 1) {
    const key = `${seed}-patch-${k}`;
    const x = roll(`${key}:x`) * width;
    const w = (1.6 + roll(`${key}:w`) * 4.5) * perMetre;
    const v = roll(`${key}:v`) < 0.5 ? 0.06 : 0.52;
    const h = (0.32 + roll(`${key}:h`) * 0.12) * height;
    g.fillStyle = 'rgba(22, 23, 26, 0.32)';
    g.fillRect(x, v * height, w, h);
    g.strokeStyle = 'rgba(12, 12, 14, 0.4)';
    g.lineWidth = 1.5;
    g.strokeRect(x, v * height, w, h);
  }
  /* A sealed crack along the middle, and a few hairline ones off it. */
  g.strokeStyle = 'rgba(14, 14, 16, 0.45)';
  g.lineWidth = 1.2;
  g.beginPath();
  for (let x = 0; x <= width; x += 6) {
    const y = height * 0.5 + Math.sin(x * 0.05) * 1.5 + Math.sin(x * 0.17) * 0.8;
    if (x === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/*
 * Grass is never one green: two scales of value noise over world position
 * move it between lush, yellowed and worn, the way a mown verge is patched
 * by shade, feet and dry spells. The tile repeat disappears under it.
 */
const MOTTLE_DECLARE = /* glsl */ `
varying vec2 vMottle;
`;
const MOTTLE_NOISE = /* glsl */ `
varying vec2 vMottle;
float mottleHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mottleNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mottleHash(i), mottleHash(i + vec2(1.0, 0.0)), u.x),
    mix(mottleHash(i + vec2(0.0, 1.0)), mottleHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;
const MOTTLE_APPLY = /* glsl */ `
#include <map_fragment>
float broad = mottleNoise(vMottle * 0.11);
float fine = mottleNoise(vMottle * 0.9 + 17.0);
float dry = smoothstep(0.62, 0.9, mottleNoise(vMottle * 0.23 + 41.0));
vec3 lush = vec3(0.78, 0.94, 0.7);
vec3 pale = vec3(1.0, 0.98, 0.78);
diffuseColor.rgb *= mix(lush, pale, broad * 0.75 + fine * 0.25);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.05, 0.72), dry * 0.55);
diffuseColor.rgb *= 0.88 + fine * 0.2;
`;

function mottled(material: MeshStandardMaterial, key: string): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${MOTTLE_DECLARE}`)
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvMottle = (modelMatrix * vec4(transformed, 1.0)).xz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MOTTLE_NOISE}`)
      .replace('#include <map_fragment>', MOTTLE_APPLY);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

/** The lane's materials, made once per page; the maps stream in behind them. */
export function laneMaterials(length: number, seed: string): LaneMaterials {
  if (made !== null) return made;
  made = {
    road: new MeshStandardMaterial({ color: '#7d7f83', roughness: 0.92 }),
    kerb: new MeshStandardMaterial({ color: '#d2d0ca', roughness: 0.85 }),
    paving: new MeshStandardMaterial({ color: '#c3c0b9', roughness: 0.9 }),
    grass: mottled(new MeshStandardMaterial({ color: '#b8cca2', roughness: 1 }), 'lane-grass'),
    field: mottled(
      new MeshStandardMaterial({ color: '#c9d8b6', roughness: 1, envMapIntensity: 0.6 }),
      'lane-field',
    ),
    wear: new MeshStandardMaterial({
      map: wearMap(length, seed),
      transparent: true,
      depthWrite: false,
      roughness: 0.75,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  };
  return made;
}

/** Stream the real maps onto the lane's materials, once per page. */
export function streamLaneMaps(renderer: WebGLRenderer, materials: LaneMaterials): Promise<void> {
  if (streaming !== null) return streaming;
  const ktx = new KTX2Loader()
    .setTranscoderPath(ROAD_ASSETS.transcoderPath)
    .detectSupport(renderer);
  const ktxLoad = (file: string): Promise<Texture> => ktx.loadAsync(`${ROAD_ASSETS.path}${file}`);
  const webp = new TextureLoader();
  const dress = async (
    material: MeshStandardMaterial,
    files: readonly [Promise<Texture>, Promise<Texture>, Promise<Texture>],
    metres: number,
    normalScale: number,
  ): Promise<void> => {
    const [map, rough, normal] = await Promise.all(files);
    material.map = tiled(map, true, metres);
    material.roughnessMap = tiled(rough, false, metres);
    material.normalMap = tiled(normal, false, metres);
    material.normalScale.set(normalScale, normalScale);
    material.roughness = 1;
    material.needsUpdate = true;
  };
  /* The asphalt scan is a dark, fresh black top; the lane's is weathered to mid grey. */
  const weathered = (): void => void materials.road.color.setRGB(1.05, 1.05, 1.07);
  const road = ROAD_ASSETS.sets.asphalt;
  const paving = ROAD_ASSETS.sets.paving;
  const roadFiles = [ktxLoad(road.color), ktxLoad(road.rough), ktxLoad(road.normal)] as const;
  const pavingFiles = [
    ktxLoad(paving.color),
    ktxLoad(paving.rough),
    ktxLoad(paving.normal),
  ] as const;
  const kerbFiles = [ktxLoad(paving.color), ktxLoad(paving.rough), ktxLoad(paving.normal)] as const;
  const grassFiles = [
    webp.loadAsync(`${GRASS.path}color.webp`),
    webp.loadAsync(`${GRASS.path}rough.webp`),
    webp.loadAsync(`${GRASS.path}normal.webp`),
  ] as const;
  streaming = Promise.all([
    dress(materials.road, roadFiles, road.metres, 0.8).then(weathered),
    dress(materials.paving, pavingFiles, paving.metres, 0.7),
    dress(materials.kerb, kerbFiles, 0.6, 0.5),
    dress(materials.grass, grassFiles, GRASS.metres, 0.45).then(() => {
      /* Grass is matte: the scan's roughness let lone blades glint white under lamps and sun. */
      materials.grass.roughnessMap = null;
      materials.grass.envMapIntensity = 0.7;
      materials.grass.needsUpdate = true;
      const far = materials.grass.map?.clone();
      if (far === undefined) return;
      far.repeat.set(1 / FIELD_METRES, 1 / FIELD_METRES);
      far.needsUpdate = true;
      materials.field.map = far;
      materials.field.needsUpdate = true;
    }),
  ])
    .then(() => undefined)
    /* Without the maps the lane keeps its tints: plainer, never broken. */
    .catch(() => undefined);
  return streaming;
}
