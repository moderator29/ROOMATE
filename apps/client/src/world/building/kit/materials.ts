/**
 * One material per kit family, shared by every building.
 *
 * The facade sets are physically based: a CC0 grain (luminance, mean
 * mid-grey) multiplied into the vertex tint, a normal map and a roughness
 * map, tiled in metres. Until the maps arrive a set draws as its plain tint,
 * so the first frame never waits on a download. Glass reflects the sky and
 * lets the room behind it through; the far family draws a window grid on a
 * plain box so a tower two kilometres away still reads as a tower.
 */

import {
  Color,
  CustomBlending,
  DoubleSide,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  OneFactor,
  OneMinusSrcAlphaFactor,
  RepeatWrapping,
  type Texture,
  TextureLoader,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { FACADE_SETS, type FacadeSetId, type KitFamily } from '@roomate/content';
import { hedgeTexture, lawnTexture } from './leafTexture.ts';
import { interiorMaterial } from './interiorMaterial.ts';

/** Where `tools/textures/bake-building.ts` writes the facade sets. */
const TEXTURE_BASE = '/assets/textures/building';

/** Uniforms every lit-at-night family reads. Written by `setKitTime`. */
const night = { value: 0 };
const hour = { value: 12 };
/** How much daylight still reaches into rooms: 1 at noon, 0.08 deep in the night. */
const daylight = { value: 1 };

const loader = new TextureLoader();

function tiled(texture: Texture, metres: number): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = 8;
  texture.repeat.set(1 / metres, 1 / metres);
  texture.needsUpdate = true;
  return texture;
}

/** A facade set's material: plain tint at once, grain and relief when the maps land. */
function facadeMaterial(set: FacadeSetId, roughness: number): MeshStandardMaterial {
  const look = FACADE_SETS[set];
  const material = new MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 });
  material.name = `kit-${set}`;
  const base = `${TEXTURE_BASE}/${set}`;
  let waiting = 3;
  const landed = (): void => {
    waiting -= 1;
    if (waiting > 0) return;
    /* The grain's mean is mid-grey: double it back so the tint comes through. */
    material.color.setScalar(2);
    material.needsUpdate = true;
  };
  /*
   * Two touches that stop a facade reading as one flat colour (Lane 9's
   * research): each board or course gets its own slight tone, from a hash of
   * its row and the face it is on, and the bottom half-metre of every wall
   * darkens a little where rain splashes and the ground shades it.
   */
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms): void => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vKitWorld;\nvarying vec3 vKitNormal;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvKitWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvKitNormal = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vKitWorld;
varying vec3 vKitNormal;
float kitHash(vec2 p) { return fract(sin(dot(mod(p, 1000.0), vec2(41.3, 289.1))) * 43758.5453); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 n = normalize(vKitNormal);
  if (abs(n.y) < 0.5) {
    float along = dot(vKitWorld.xz, vec2(n.z, -n.x));
    float row = floor(${look.boards === 'across' ? 'vKitWorld.y' : 'along'} / ${look.board.toFixed(3)});
    float panel = floor(${look.boards === 'across' ? 'along / 2.4' : 'vKitWorld.y / 3.0'});
    float tone = kitHash(vec2(row * 1.7 + panel * 0.31, floor(dot(n.xz, vec2(3.0, 7.0)))));
    diffuseColor.rgb *= 0.95 + tone * 0.1;
    diffuseColor.rgb *= mix(0.78, 1.0, smoothstep(0.0, 0.55, vKitWorld.y));
  }
}`,
      );
  };
  /* The shader text differs per set, the function's source does not: key the program by set. */
  material.customProgramCacheKey = (): string => `kit-facade-${set}`;
  loader.load(`${base}/grain.webp`, (t) => {
    material.map = tiled(t, look.metresPerTile);
    landed();
  });
  loader.load(`${base}/normal.webp`, (t) => {
    material.normalMap = tiled(t, look.metresPerTile);
    material.normalScale.set(look.normalScale, look.normalScale);
    landed();
  });
  loader.load(`${base}/rough.webp`, (t) => {
    material.roughnessMap = tiled(t, look.metresPerTile);
    material.roughness = 1;
    landed();
  });
  return material;
}

function leafyMaterial(kind: 'hedge' | 'foliage' | 'lawn'): MeshStandardMaterial {
  const leaves = kind === 'lawn' ? lawnTexture() : hedgeTexture();
  const metres = kind === 'lawn' ? 1.6 : kind === 'hedge' ? 1.1 : 1.4;
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
    map: tiled(leaves.grain.clone(), metres),
    normalMap: tiled(leaves.normal.clone(), metres),
  });
  material.color.setScalar(kind === 'lawn' ? 1.9 : 1.8);
  material.name = `kit-${kind}`;
  return material;
}

/**
 * Glass that reflects at full strength and lets the room through.
 *
 * Blended as `one, one-minus-alpha`: what the glass reflects is added whole,
 * and the room behind it is dimmed by the pane's own alpha. Ordinary alpha
 * blending would dim the reflection too, and a window in daylight is mostly
 * reflection.
 */
function glassMaterial(): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    transparent: true,
    roughness: 0.04,
    metalness: 0,
    ior: 1.9,
    envMapIntensity: 1.6,
    side: DoubleSide,
    depthWrite: false,
  });
  material.blending = CustomBlending;
  material.blendSrc = OneFactor;
  material.blendDst = OneMinusSrcAlphaFactor;
  /* The tint is how dark the glass is; it should colour, not light up. */
  material.color = new Color(0.035, 0.038, 0.042);
  material.name = 'kit-glass';
  return material;
}

/** Lamp heads and strip lights: pale by day, lit by night. */
function lampMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.4,
    emissive: new Color('#ffeedd'),
    /* The night is in the shader below, which multiplies this: at nought no lamp ever lit. */
    emissiveIntensity: 1,
  });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms): void => {
    shader.uniforms['uKitNight'] = night;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uKitNight;')
      .replace(
        '#include <emissivemap_fragment>',
        /* The tint is the light's colour: warm white for lamps, the nightlife bands their own hue. */
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance = emissive * vColor.rgb * (0.05 + uKitNight * 2.4);',
      );
  };
  material.name = 'kit-lamp';
  return material;
}

/**
 * A whole building at distance: the window grid drawn on its walls.
 *
 * Each vertex carries its building's bay width, storey height, glazed share
 * and ground-floor height (`aGrid`). The shader cuts windows into the wall
 * colour where they fall, makes them glossy so they reflect the sky, and at
 * night lights a share of them with each pane keeping its own hours.
 */
function farMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms): void => {
    shader.uniforms['uKitNight'] = night;
    shader.uniforms['uKitHour'] = hour;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 aGrid;\nvarying vec4 vGrid;\nvarying vec3 vFarWorld;\nvarying vec3 vFarNormal;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvGrid = aGrid;\nvFarWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFarNormal = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uKitNight;
uniform float uKitHour;
varying vec4 vGrid;
varying vec3 vFarWorld;
varying vec3 vFarNormal;
float farWin = 0.0;
float farCell = 0.0;
float farHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 n = normalize(vFarNormal);
  if (abs(n.y) < 0.5) {
    vec3 t = vec3(n.z, 0.0, -n.x);
    float u = dot(vFarWorld, t);
    float y = vFarWorld.y - vGrid.w;
    float fu = fract(u / vGrid.x);
    float fy = fract(y / vGrid.y);
    float half_ = vGrid.z * 0.5;
    float curtain = step(0.85, vGrid.z);
    float across = curtain > 0.5 ? step(0.03, fu) * step(fu, 0.97) : step(0.5 - half_, fu) * step(fu, 0.5 + half_);
    float up = curtain > 0.5 ? step(0.26, fy) * step(fy, 0.98) : step(0.3, fy) * step(fy, 0.86);
    farWin = across * up * step(0.0, y) * step(0.01, vGrid.z);
    farCell = farHash(vec2(floor(u / vGrid.x), floor(y / vGrid.y)));
    /* Metallic, so the pane's colour tints what it reflects: keep it light enough to show the sky. */
    vec3 glass = mix(vec3(0.2, 0.25, 0.3), vec3(0.36, 0.42, 0.48), farCell);
    diffuseColor.rgb = mix(diffuseColor.rgb, glass, farWin);
  }
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06 + farCell * 0.1, farWin);',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.7, farWin);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  float late = uKitHour > 22.0 || uKitHour < 6.0 ? 0.25 : 0.55;
  float on = step(farCell, late) * farWin;
  totalEmissiveRadiance += on * uKitNight * mix(vec3(1.0, 0.78, 0.5), vec3(0.85, 0.9, 1.0), step(0.5, fract(farCell * 7.0))) * 1.1;
}`,
      );
  };
  material.name = 'kit-far';
  return material;
}

function build(family: KitFamily): Material {
  switch (family) {
    case 'cladding':
      return facadeMaterial('cladding', 0.8);
    case 'stone':
      return facadeMaterial('stone', 0.9);
    case 'concrete':
      return facadeMaterial('concrete', 0.9);
    case 'timber':
      return facadeMaterial('timber', 0.75);
    case 'plain':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, name: 'kit-plain' });
    case 'metal':
      return new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.42,
        metalness: 0.45,
        name: 'kit-metal',
      });
    case 'steel':
      return new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.28,
        metalness: 0.9,
        name: 'kit-steel',
      });
    case 'glass':
      return glassMaterial();
    case 'interior':
      return interiorMaterial(night, hour, daylight);
    case 'hedge':
    case 'foliage':
    case 'lawn':
      return leafyMaterial(family);
    case 'paint':
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, name: 'kit-paint' });
    case 'lamp':
      return lampMaterial();
    case 'water': {
      const water = new MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.03,
        ior: 1.33,
        transparent: true,
        opacity: 0.88,
        name: 'kit-water',
      });
      water.blending = CustomBlending;
      water.blendSrc = OneFactor;
      water.blendDst = OneMinusSrcAlphaFactor;
      return water;
    }
    case 'far':
      return farMaterial();
  }
}

const cache = new Map<KitFamily, Material>();

/** The shared material for a family. */
export function kitMaterial(family: KitFamily): Material {
  let material = cache.get(family);
  if (material === undefined) {
    material = build(family);
    cache.set(family, material);
  }
  return material;
}

/** The hour and how far up the night is: lamps, lit rooms and far windows read them. */
export function setKitTime(nightLevel: number, hourOfDay: number): void {
  night.value = nightLevel;
  hour.value = hourOfDay;
  daylight.value = 1 - nightLevel * 0.92;
}

/** Every family that needs the sky's reflection when the scene supplies none. */
export const REFLECTIVE: readonly KitFamily[] = ['glass', 'metal', 'steel', 'water', 'far'];
