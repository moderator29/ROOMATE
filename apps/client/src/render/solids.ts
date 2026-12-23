/**
 * Many plain-coloured parts drawn as one.
 *
 * A baggage cart in five materials was five draws and as many passes through
 * three's state, for two dozen boxes. Here each corner carries its part's
 * colour, sheen and glow, and one material reads them: a whole cart, or a
 * whole food counter, in a single call. For parts with no picture on them.
 */

import {
  type BufferGeometry,
  Color,
  type ColorRepresentation,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  MeshStandardMaterial,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Finish {
  readonly colour: ColorRepresentation;
  readonly roughness?: number;
  readonly metalness?: number;
  /** Light of its own, already multiplied by its strength. */
  readonly glow?: ColorRepresentation;
  /** Takes the copy's own colour (`setColorAt`); the other parts keep theirs. */
  readonly tinted?: boolean;
}

/** What each corner carries, and how many numbers each is. */
const CHANNELS = ['color', 'aFinish', 'aGlow'] as const;

function valuesOf(finish: Finish): Readonly<Record<(typeof CHANNELS)[number], number[]>> {
  return {
    color: new Color(finish.colour).toArray(),
    aFinish: [finish.roughness ?? 1, finish.metalness ?? 0, finish.tinted === true ? 1 : 0],
    aGlow: new Color(finish.glow ?? 0).toArray(),
  };
}

/** One geometry out of parts and what each is made of. The parts are used up. */
export function fuseSolids(parts: readonly (readonly [BufferGeometry, Finish])[]): BufferGeometry {
  const ready = parts.map(([part, finish]) => {
    const geometry = part.index === null ? part : part.toNonIndexed();
    if (geometry !== part) part.dispose();
    geometry.deleteAttribute('uv');
    const corners = geometry.getAttribute('position').count;
    const values = valuesOf(finish);
    for (const name of CHANNELS) {
      const data = new Float32Array(corners * 3);
      for (let i = 0; i < data.length; i += 1) data[i] = values[name][i % 3] ?? 0;
      geometry.setAttribute(name, new Float32BufferAttribute(data, 3));
    }
    return geometry;
  });
  const fused = mergeGeometries(ready, false);
  for (const geometry of ready) geometry.dispose();
  return fused;
}

/** The same shape in many finishes, one for each copy of an instanced mesh. */
export function finishCopies(geometry: BufferGeometry, finishes: readonly Finish[]): void {
  const values = finishes.map(valuesOf);
  geometry.deleteAttribute('uv');
  for (const name of CHANNELS)
    geometry.setAttribute(
      name,
      new InstancedBufferAttribute(new Float32Array(values.flatMap((one) => one[name])), 3),
    );
}

/** The finish a plain material already has. */
export function finishFrom(material: MeshStandardMaterial): Finish {
  return {
    colour: material.color.clone(),
    roughness: material.roughness,
    metalness: material.metalness,
    glow: material.emissive.clone().multiplyScalar(material.emissiveIntensity),
  };
}

let made: MeshStandardMaterial | null = null;

/** The one material, for the life of the page. */
export function solidMaterial(): MeshStandardMaterial {
  if (made !== null) return made;
  const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  material.name = 'solids';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 aFinish;
attribute vec3 aGlow;
varying vec2 vSheen;
varying vec3 vGlow;`,
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
vColor.rgb = color * mix(vec3(1.0), instanceColor.rgb, aFinish.z);
#endif
vSheen = aFinish.xy;
vGlow = aGlow;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSheen;\nvarying vec3 vGlow;')
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = vSheen.x;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = vSheen.y;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;',
      );
  };
  material.customProgramCacheKey = () => 'solids';
  made = material;
  return material;
}
