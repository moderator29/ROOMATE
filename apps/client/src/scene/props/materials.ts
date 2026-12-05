/**
 * One material per colour, shared by the whole flat.
 *
 * The references have no gloss, no metal and no reflections, so every solid
 * surface is a Lambert material and every painted light is an unlit one.
 * Materials are cached for the life of the page: the palette is a fixed list,
 * so the cache has a ceiling of a few dozen entries and nothing leaks.
 */

import { Color, type Material, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { IDLE } from '@roomate/content';
import type { Surface } from './shapes.tsx';

/** Shared clock for every shader that moves. `SceneLife` advances it. */
export const swayTime = { value: 0 };

const cache = new Map<string, Material>();

/**
 * Leaves and curtain hems drift. The geometry is already baked into world
 * space, so the vertex position is the world position: the sway can be
 * offset by where a leaf stands and scaled by how high off the floor it is,
 * and the whole room's foliage still draws in one call.
 */
function addSway(material: MeshLambertMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms['uSwayTime'] = swayTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uSwayTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float swayHeight = clamp(transformed.y - 0.15, 0.0, 1.6);
         float swayPhase = uSwayTime * ${IDLE.swaySpeed.toFixed(3)} + transformed.x * 1.3 + transformed.z * 0.7;
         transformed.x += sin(swayPhase) * ${IDLE.swayAmplitude.toFixed(4)} * swayHeight;
         transformed.z += cos(swayPhase * 0.8) * ${(IDLE.swayAmplitude * 0.6).toFixed(4)} * swayHeight;`,
      );
  };
}

export function materialFor(surface: Surface, colour: string, opacity: number): Material {
  const key = `${surface}|${colour}|${opacity}`;
  const found = cache.get(key);
  if (found) return found;

  let material: Material;
  if (surface === 'glow') {
    material = new MeshBasicMaterial({ color: new Color(colour), toneMapped: false });
  } else if (surface === 'soft') {
    material = new MeshBasicMaterial({
      color: new Color(colour),
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
    });
  } else {
    const lambert = new MeshLambertMaterial({ color: new Color(colour) });
    if (surface === 'leaf') addSway(lambert);
    material = lambert;
  }
  cache.set(key, material);
  return material;
}
