/**
 * One material for everything at the airport that is a plain colour: painted
 * steel, dark rubber, white panels, lamps, glazing, leaves, bodies.
 *
 * Each of these had a material and so a draw of its own, and a baggage tug was
 * seven of them. Here how metallic, how rough and how lit a surface is goes
 * with its points, so they are the same surfaces, drawn in one go. What is
 * laid with a photographed surface keeps its own material.
 */

import {
  BufferAttribute,
  Color,
  MeshStandardMaterial,
  type BufferGeometry,
  type IUniform,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StructureSlot } from './structure.ts';

interface Finish {
  readonly colour: string;
  readonly metal: number;
  readonly rough: number;
  /** How much of its own colour it gives off. */
  readonly glows?: number;
  /** Glazing gives off what is behind it, by the hour; a body is tinted by the vehicle it is on. */
  readonly kind?: 'none' | 'glazing' | 'body';
}

export const PLAIN = {
  glass: { colour: '#3d5866', metal: 0.85, rough: 0.05, kind: 'glazing' },
  steel: { colour: '#59606a', metal: 0.65, rough: 0.42 },
  dark: { colour: '#25292e', metal: 0.2, rough: 0.6 },
  white: { colour: '#e6e8e9', metal: 0.1, rough: 0.45 },
  lit: { colour: '#fff4dc', metal: 0, rough: 1, glows: 1.4 },
  foliage: { colour: '#4d6b39', metal: 0, rough: 0.9 },
  bark: { colour: '#6a563f', metal: 0, rough: 0.95 },
  paint: { colour: '#ffffff', metal: 0.25, rough: 0.42, kind: 'body' },
  hivis: { colour: '#d4e04a', metal: 0, rough: 0.5, glows: 0.036 },
} as const satisfies Partial<Record<StructureSlot, Finish>>;

export type PlainSlot = keyof typeof PLAIN;

export const isPlain = (slot: StructureSlot): slot is PlainSlot => slot in PLAIN;

const KIND = { none: 0, glazing: 1, body: 2 } as const;

/** Whatever of these is plain, as one geometry that carries its own finish. The parts are used up. */
export function inOneFinish(
  parts: Iterable<readonly [PlainSlot, BufferGeometry]>,
): BufferGeometry | null {
  const pieces = [...parts].map(([slot, geometry]) => {
    const { colour, metal, rough, glows = 0, kind = 'none' }: Finish = PLAIN[slot];
    const count = geometry.getAttribute('position').count;
    const { r, g, b } = new Color(colour);
    const colours = new Float32Array(count * 3);
    const finish = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      colours.set([r, g, b], i * 3);
      finish.set([metal, rough, glows, KIND[kind]], i * 4);
    }
    geometry.deleteAttribute('uv');
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
    geometry.setAttribute('finish', new BufferAttribute(finish, 4));
    return geometry;
  });
  if (pieces.length === 0) return null;
  const whole = mergeGeometries(pieces, false);
  for (const piece of pieces) piece.dispose();
  return whole;
}

const GLAZING_BY_DAY = '#0b1418';

/** What the glazing gives off now: `setGlazing`. */
const glazing: IUniform<Color> = { value: new Color(GLAZING_BY_DAY) };

export function setGlazing(colour: string | null, strength = 1): void {
  glazing.value.set(colour ?? GLAZING_BY_DAY).multiplyScalar(strength);
}

export function oneFinish(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms['uGlazing'] = glazing;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 finish;\nvarying vec4 vFinish;',
      )
      .replace(
        '#include <color_vertex>',
        /* Only a body wears its vehicle's paint. */
        `#include <color_vertex>
        vFinish = finish;
        #ifdef USE_INSTANCING_COLOR
          if (finish.w < 1.5) vColor.rgb = color;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vFinish;\nuniform vec3 uGlazing;',
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.x;')
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance = vFinish.w > 0.5 && vFinish.w < 1.5
          ? uGlazing
          : diffuseColor.rgb * vFinish.z;`,
      );
  };
  material.customProgramCacheKey = () => 'airport-one-finish';
  return material;
}
