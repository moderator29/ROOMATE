/**
 * One material per colour, shared by the whole flat.
 *
 * Every solid surface is a physical material that reflects the room it
 * stands in (`setPropEnvironment`, wave 57), as the floors and the raccoons
 * already do, so a mirror, a worktop and a glazed vase pick up the room
 * rather than a black void. Every painted light is an unlit one.
 * Materials are cached for the life of the page: the palette is a fixed list,
 * so the cache has a ceiling of a few dozen entries and nothing leaks.
 *
 * Two things move through these materials rather than through geometry, so
 * that the merged meshes stay merged and the draw call count does not grow:
 * the sway on leaves and curtains, and the dissolve that clears furniture
 * from between the camera and the player.
 */

import { INTERIOR_TEXTURES, type InteriorTextureId } from '@roomate/content';
import { dressInterior, OWN_UVS, worldMapped } from '../interiorTextures.ts';
import {
  Color,
  type Material,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  type Texture,
  Vector3,
} from 'three';
import { CUTAWAY, IDLE, LIGHT_POOL, PROP_SURFACES } from '@roomate/content';
import type { Surface } from './shapes.tsx';
import { labelSheet } from './food/labels.ts';
import { goodsPaper } from './goodsPaper.ts';
import { fadeNearCamera } from '../camera/wallFade.ts';
import { takeSeat } from '../seatDent.ts';
import { PIECE_ATTRIBUTE, pieceUniforms } from '../camera/pieceTable.ts';

/** Shared clock for every shader that moves. `SceneLife` advances it. */
export const swayTime = { value: 0 };

/**
 * Where the camera is, where the player is, and how wide a tube between them
 * is cleared of furniture. `Cutaway` writes these each frame; every solid
 * material in the flat reads them. A radius of zero turns the whole thing
 * off, which is the state before a raccoon exists to look at.
 */
export const cutaway = {
  uCutCamera: { value: new Vector3() },
  uCutFocus: { value: new Vector3() },
  uCutRadius: { value: 0 },
  uCutFloor: { value: CUTAWAY.floorKeep },
  uCutClearance: { value: CUTAWAY.clearance },
  uCutKeep: { value: CUTAWAY.keep },
  /**
   * 1 where the tube cuts furniture, 0 where whole pieces are cleared
   * instead (`camera/foregroundFade.ts`): under the low indoor camera. The
   * radius is left alone, because a raccoon in the way still fades by it.
   */
  uCutCuts: { value: 1 },
  /** How solid each merged piece is drawn, a texel a piece (`camera/pieceTable.ts`). */
  ...pieceUniforms,
};

const cache = new Map<string, Material>();

/** Every painted light pool, so the hour can dim them all at once. */
const pools: { readonly material: MeshBasicMaterial; readonly base: number }[] = [];

/**
 * How strongly the painted pools of warm light show, given how strong the
 * sun is. At noon a lamp's pool on the floor is nearly invisible; at night
 * it is the only warm thing in the room.
 */
export function setPoolStrength(sunIntensity: number): void {
  const day = Math.min(1, Math.max(0, sunIntensity / LIGHT_POOL.fullDaySun));
  poolStrength = LIGHT_POOL.byNight + (LIGHT_POOL.byDay - LIGHT_POOL.byNight) * day;
  applyPools();
}

let poolStrength = 1;
let poolsPainted = true;

/**
 * Whether the painted pools show at all. A scene lit by real lamps (the
 * home camera's style frames) turns them off: a real light already throws
 * its own pool, and a painted one on top is a pale disc on the floor.
 */
export function setPoolsPainted(painted: boolean): void {
  poolsPainted = painted;
  applyPools();
}

function applyPools(): void {
  for (const pool of pools) {
    pool.material.visible = poolsPainted;
    pool.material.opacity = Math.min(1, pool.base * poolStrength);
  }
}

const SWAY = `
  float swayHeight = clamp(transformed.y - 0.15, 0.0, 1.6);
  float swayPhase = uSwayTime * ${IDLE.swaySpeed.toFixed(3)} + transformed.x * 1.3 + transformed.z * 0.7;
  transformed.x += sin(swayPhase) * ${IDLE.swayAmplitude.toFixed(4)} * swayHeight;
  transformed.z += cos(swayPhase * 0.8) * ${(IDLE.swayAmplitude * 0.6).toFixed(4)} * swayHeight;
`;

/**
 * A clean cut-out: a surface in the way is either drawn or gone, with the
 * edge following the smooth tube below. It used to break up into an ordered
 * dither, a screen-door of holes that this game, with no temporal
 * anti-aliasing to blend it, showed as raw static; the founder circled it in
 * the airport shot on 14 December. Transparency would cost a sorted draw
 * call per prop; a clean edge costs nothing and never reads as noise.
 */
const CUTAWAY_FLARE = CUTAWAY.nearFlare.toFixed(3);
const CUTAWAY_LEAF = CUTAWAY.leafSolid.toFixed(3);
const CUTAWAY_CLEAR_FROM = CUTAWAY.clearFrom.toFixed(3);
const CUTAWAY_CLEAR_BY = CUTAWAY.clearBy.toFixed(3);

/**
 * Where a solid surface starts to break up, as a fraction of the tube's
 * radius. It was 0.45, which left the kitchen counter with a hard-edged
 * rectangle of stipple cut out of it near the camera; a smaller number
 * spreads the same falloff over three times the distance, so what the player
 * sees is a surface thinning out rather than a hole with a border.
 */
const CUTAWAY_SOLID = '0.12';

/**
 * How far along the line from the camera to the raccoon a surface has to be
 * before any of it is left standing. Nearer than the first of these it goes
 * completely; by the second it keeps the full ghost.
 */
const CUTAWAY_FOREGROUND_END = '0.18';
const CUTAWAY_MIDGROUND = '0.5';

/**
 * `thin` is the leaf version: no ghost left standing and a hard edge, so a
 * plant in the way disappears instead of filling with holes.
 */
const cutBody = (thin: boolean): string => `
  // The whole piece on its way out or back: a dither for a fifth of a second, then nothing.
  if (vPieceSolid < 0.999) {
    ivec2 pq = ivec2(mod(gl_FragCoord.xy, 4.0));
    int pm[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    if (vPieceSolid <= (float(pm[pq.x + pq.y * 4]) + 0.5) / 16.0) discard;
  }
  if (uCutCuts * uCutRadius > 0.0 && vCutWorld.y > uCutFloor) {
    vec3 cutAxis = uCutFocus - uCutCamera;
    float cutSpan = length(cutAxis);
    vec3 cutDir = cutAxis / max(cutSpan, 0.001);
    float along = dot(vCutWorld - uCutCamera, cutDir);
    if (along > 0.0 && along < cutSpan - uCutClearance) {
      float radial = length((vCutWorld - uCutCamera) - cutDir * along);
      // A cone, not a cylinder: widest where it leaves the camera.
      float reach = uCutRadius *
        (1.0 + ${CUTAWAY_FLARE} * (1.0 - clamp(along / max(cutSpan, 0.001), 0.0, 1.0)));
      // Right in front of the raccoon a solid surface cuts like a leaf: a
      // clean hole, never a screen of dots drawn across him.
      float nearRaccoon = ${thin ? '1.0' : `smoothstep(${CUTAWAY_CLEAR_FROM}, ${CUTAWAY_CLEAR_BY}, along / max(cutSpan, 0.001))`};
      float inner = reach * mix(${CUTAWAY_SOLID}, ${CUTAWAY_LEAF}, nearRaccoon);
      float gone = 1.0 - smoothstep(inner, reach, radial);
      // Ease in off the floor, so a dissolve never cuts a hard waterline.
      ${thin ? '' : 'gone *= clamp((vCutWorld.y - uCutFloor) / 0.3, 0.0, 1.0);'}
      // The ghost that is left standing is right in the middle distance and
      // wrong in the foreground: the kitchen counter sits a metre from the
      // camera and filled the bottom of a phone with a hard rectangle of
      // stipple. Close to the camera the keep fades out and the surface goes
      // all the way, which is what the screen-space cutaway was always for.
      ${
        thin
          ? ''
          : `gone *= 1.0 - uCutKeep * (1.0 - nearRaccoon) *
               smoothstep(${CUTAWAY_FOREGROUND_END}, ${CUTAWAY_MIDGROUND}, along / max(cutSpan, 0.001));`
      }
      // Drawn or gone, never stippled: the edge is where the smooth tube
      // crosses one half.
      if (gone > 0.5) discard;
    }
  }
`;

/**
 * Leaves and curtain hems drift. The geometry is already baked into world
 * space, so the vertex position is the world position: the sway can be
 * scaled by how high off the floor a leaf is and the whole room's foliage
 * still draws in one call.
 */
/** The vertex and fragment edits that make a shader take part in the cutaway. */
function cut(shader: { vertexShader: string; fragmentShader: string }, sway: boolean): void {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
       varying vec3 vCutWorld;
       attribute float ${PIECE_ATTRIBUTE};
       uniform sampler2D uPieces;
       varying float vPieceSolid;
       ${sway ? 'uniform float uSwayTime;' : ''}`,
    )
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway ? SWAY : ''}`)
    .replace(
      '#include <project_vertex>',
      `vCutWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
       vPieceSolid = ${PIECE_ATTRIBUTE} < 0.5
         ? 1.0
         : texelFetch(uPieces, ivec2(int(${PIECE_ATTRIBUTE} + 0.5), 0), 0).r;
       #include <project_vertex>`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
       varying vec3 vCutWorld;
       varying float vPieceSolid;
       uniform float uCutCuts;
       uniform vec3 uCutCamera;
       uniform vec3 uCutFocus;
       uniform float uCutRadius;
       uniform float uCutFloor;
       uniform float uCutClearance;
       uniform float uCutKeep;`,
    )
    .replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>\n${cutBody(sway)}`,
    );
}

/**
 * Which compiled program a material wants.
 *
 * three.js keys its program cache on the material's own properties, and a
 * shader edited in `onBeforeCompile` is invisible to that key: two Lambert
 * materials that differ only in the source injected here are handed the same
 * compiled program, whichever compiled first. That is exactly the leaf and
 * the solid pair — so every plant in the flat was drawn with the solid
 * shader, dithered into a sieve by the cutaway instead of going cleanly, and
 * no amount of tuning the leaf branch changed anything because the leaf
 * branch was never running. Naming the two keys apart is the whole fix.
 */
const cacheKey = (sway: boolean): string => (sway ? 'roomate-leaf' : 'roomate-solid');

const depthCache = new Map<string, MeshDepthMaterial>();

/**
 * The depth material a dissolving prop is drawn with into the shadow map.
 *
 * Without it a wardrobe the camera has cleared away still casts its full
 * shadow, and the player stands in the shade of something they cannot see.
 * It carries exactly the same cut as the surface itself, so the shadow
 * goes in step with the prop.
 */
export function cutDepthMaterial(sway: boolean): MeshDepthMaterial {
  const key = sway ? 'leaf' : 'solid';
  const found = depthCache.get(key);
  if (found) return found;
  const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  material.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(cutaway)) shader.uniforms[name] = uniform;
    if (sway) shader.uniforms['uSwayTime'] = swayTime;
    cut(shader, sway);
  };
  material.customProgramCacheKey = () => cacheKey(sway);
  depthCache.set(key, material);
  return material;
}

/**
 * A loaded model's own material made to take part in the cutaway, like every
 * painted prop: a real sofa between the camera and the player clears away
 * the same as a built one did. Its program is keyed apart from the painted
 * ones, so the injected cut is never shared with a shader that lacks it.
 */
export function takeCutaway(material: Material): void {
  material.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(cutaway)) shader.uniforms[name] = uniform;
    cut(shader, false);
  };
  material.customProgramCacheKey = () => 'roomate-model';
}

/** Every physical prop material, so the room can be handed to all of them. */
const reflective: MeshStandardMaterial[] = [];
let environment: Texture | null = null;

/**
 * The room every prop reflects: set once the renderer exists (the scene's
 * `PropEnvironment`), and handed to every material made before or after.
 */
export function setPropEnvironment(texture: Texture | null): void {
  if (texture === environment) return;
  environment = texture;
  for (const material of reflective) {
    material.envMap = texture;
    material.needsUpdate = true;
  }
}

function physical(
  colour: string,
  kind: keyof typeof PROP_SURFACES,
  vertexColors: boolean,
): MeshStandardMaterial {
  const look = PROP_SURFACES[kind];
  const glass = kind === 'glass' || kind === 'pane';
  const material = new MeshStandardMaterial({
    color: new Color(colour),
    vertexColors,
    roughness: look.roughness,
    metalness: 0,
    envMap: environment,
    envMapIntensity: look.env,
    transparent: glass,
    opacity: kind === 'glass' || kind === 'pane' ? PROP_SURFACES[kind].opacity : 1,
    depthWrite: !glass,
  });
  reflective.push(material);
  return material;
}

/** A surface with a highlight on it: a worktop, a mirror, a pane of glass. */
function polished(
  colour: string,
  kind: 'gloss' | 'glass' | 'pane',
  vertexColors = false,
): MeshStandardMaterial {
  const glass = kind !== 'gloss';
  const material = physical(colour, kind, vertexColors);
  material.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(cutaway)) shader.uniforms[name] = uniform;
    cut(shader, false);
  };
  material.customProgramCacheKey = () => (glass ? 'roomate-glass' : 'roomate-gloss');
  return material;
}

/** The edge of a clear thing seen side on: how it is tinted, how solid it gets, and how thin it is. */
export interface GlassEdge {
  readonly colour: string;
  readonly opacity: number;
  readonly power: number;
}

/**
 * Clear plastic with an edge to it. Glass alone is one faint tint all over,
 * and an empty bottle in front of a shirt was not there; real plastic is
 * seen by its sides, where one looks along it and not through.
 */
export function edgedGlass(edge: GlassEdge): MeshStandardMaterial {
  const material = polished(UNPAINTED, 'glass', true);
  const plain = material.onBeforeCompile.bind(material);
  const tint = { value: new Color(edge.colour) };
  material.onBeforeCompile = (shader, renderer) => {
    plain(shader, renderer);
    shader.uniforms['uEdge'] = tint;
    shader.fragmentShader = `uniform vec3 uEdge;\n${shader.fragmentShader}`.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
  float edge = pow(1.0 - min(abs(dot(normal, normalize(vViewPosition))), 1.0), ${edge.power.toFixed(2)});
  diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, edge);
  diffuseColor.a = mix(diffuseColor.a, ${edge.opacity.toFixed(2)}, edge);`,
    );
  };
  material.customProgramCacheKey = () =>
    `roomate-edged-glass|${String(edge.power)}|${String(edge.opacity)}`;
  return material;
}

function light(colour: string, sway: boolean, vertexColors = false): MeshStandardMaterial {
  const material = physical(colour, 'matte', vertexColors);
  material.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(cutaway)) shader.uniforms[name] = uniform;
    if (sway) shader.uniforms['uSwayTime'] = swayTime;
    cut(shader, sway);
  };
  material.customProgramCacheKey = () => cacheKey(sway);
  return material;
}

/** How far a flame's tip strays and stretches, in metres. */
const FLAME = { stray: 0.012, stretch: 0.03 } as const;

/** Fire, moved in the shader: each flame is held at its foot (v = 0) and wanders at its tip. */
function burning(): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms['uSwayTime'] = swayTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSwayTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float lick = uv.y * uv.y;
         float seed = floor(position.x * 14.0) + floor(position.z * 40.0) * 0.7;
         transformed.x += lick * ${FLAME.stray.toFixed(3)} *
           (sin(uSwayTime * 8.3 + seed * 2.1) + 0.6 * sin(uSwayTime * 13.7 + seed));
         transformed.y += lick * ${FLAME.stretch.toFixed(3)} *
           (sin(uSwayTime * 6.1 + seed * 1.7) + 0.5 * sin(uSwayTime * 11.3 + seed * 3.0));`,
      );
  };
  material.customProgramCacheKey = () => 'roomate-flame';
  return material;
}

/** White, so a vertex colour multiplied by it comes out as itself. */
const UNPAINTED = '#ffffff';

/**
 * A wall in a real surface: the set's maps tiled in world metres, the
 * part's own colour multiplied in, lit physically so the plaster's tooth
 * and the slats' grooves catch the light. It takes part in the cutaway.
 * Velvet and leather are worn by curved things, which bring UVs of their own.
 */
function textured(id: InteriorTextureId): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    metalness: 0,
    envMap: environment,
    envMapIntensity: PROP_SURFACES.matte.env,
  });
  reflective.push(material);
  dressInterior(material, id);
  material.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(cutaway)) shader.uniforms[name] = uniform;
    cut(shader, false);
    if (!OWN_UVS.has(id)) worldMapped(shader, INTERIOR_TEXTURES[id].metres);
  };
  material.customProgramCacheKey = () => `roomate-${id}`;
  return material;
}

/**
 * A lit screen goes with the thing it is part of: the tube took a laptop's
 * body from in front of him and left its screen hanging there.
 */
function clearsWithItsPiece(lit: MeshBasicMaterial): MeshBasicMaterial {
  lit.onBeforeCompile = (shader) => {
    for (const [name, uniform] of Object.entries(cutaway)) shader.uniforms[name] = uniform;
    cut(shader, false);
  };
  lit.customProgramCacheKey = () => 'roomate-clears';
  return lit;
}

/**
 * The material a `paintParts` mesh is drawn with: one per surface, whatever
 * the palette, because the colour arrives in the vertices.
 *
 * Opacity is only read for `pool`, which the hour dims; `soft` carries its
 * own alpha per vertex and every other surface ignored opacity before this
 * existed and ignores it still.
 */
export function paintedMaterialFor(surface: Surface, opacity: number, wall = false): Material {
  /* Decals and light are never a wall: they keep the shared material. */
  const fades =
    wall && surface !== 'glow' && surface !== 'flame' && surface !== 'soft' && surface !== 'pool';
  const key = `painted|${surface}|${surface === 'pool' ? opacity : 1}${fades ? '|wall' : ''}`;
  const found = cache.get(key);
  if (found) return found;

  let material: Material;
  if (surface === 'glow') {
    material = clearsWithItsPiece(new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  } else if (surface === 'flame') {
    material = burning();
  } else if (surface === 'gloss' || surface === 'glass' || surface === 'pane') {
    material = polished(UNPAINTED, surface, true);
  } else if (surface === 'print' || surface === 'goods-print') {
    /* The same lit paper for both sheets, so the second costs no new program. */
    const printed = light(UNPAINTED, false, true);
    printed.map = surface === 'print' ? labelSheet() : (goodsPaper()?.texture ?? null);
    material = printed;
  } else if (
    surface === 'plaster' ||
    surface === 'oak-slats' ||
    surface === 'old-brick' ||
    surface === 'timber'
  ) {
    material = textured(surface);
  } else if (surface === 'cloth') {
    material = textured('velvet');
    takeSeat(material);
  } else if (surface === 'leather') {
    material = textured('leather');
    takeSeat(material);
  } else if (surface === 'soft' || surface === 'pool') {
    const flat = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: surface === 'pool' ? opacity : 1,
      depthWrite: false,
      toneMapped: false,
    });
    if (surface === 'pool') {
      pools.push({ material: flat, base: opacity });
      flat.visible = poolsPainted;
    }
    /* A contact shadow leaves with what casts it. */
    material = clearsWithItsPiece(flat);
  } else {
    material = light(UNPAINTED, surface === 'leaf', true);
  }
  /* A wall fades near the low indoor camera, after its cutaway patch. */
  if (fades) fadeNearCamera(material);
  cache.set(key, material);
  return material;
}

export function materialFor(surface: Surface, colour: string, opacity: number): Material {
  const key = `${surface}|${colour}|${opacity}`;
  const found = cache.get(key);
  if (found) return found;

  let material: Material;
  if (surface === 'glow') {
    material = clearsWithItsPiece(
      new MeshBasicMaterial({ color: new Color(colour), toneMapped: false }),
    );
  } else if (surface === 'gloss' || surface === 'glass' || surface === 'pane') {
    material = polished(colour, surface);
  } else if (surface === 'soft' || surface === 'pool') {
    const flat = new MeshBasicMaterial({
      color: new Color(colour),
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
    });
    if (surface === 'pool') {
      pools.push({ material: flat, base: opacity });
      flat.visible = poolsPainted;
    }
    material = flat;
  } else {
    material = light(colour, surface === 'leaf');
  }
  cache.set(key, material);
  return material;
}
