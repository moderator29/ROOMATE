/**
 * The shaders of ours that several materials share, by name.
 *
 * three builds a shader for every different `customProgramCacheKey`, and the
 * key is easy to fill with the wrong thing. It is about the *code*. Each
 * material keeps its own values whatever its key says, so a key with a
 * raccoon's name, a facade's or a number in it builds the same code again for
 * every one of them: the towers were six shaders where one would do. The
 * names are a fixed list, so nothing about one material can get into a key.
 *
 * A patch whose code does change with an argument is not a family, and does
 * need the argument in its key.
 */

import type { Material } from 'three';

export const SHADER_FAMILIES = ['rooms', 'fleet-paint', 'fur', 'crowd-far'] as const;
export type ShaderFamily = (typeof SHADER_FAMILIES)[number];

type Patch = Material['onBeforeCompile'];

/**
 * Adds the family's patch after whatever the material already does. The patch
 * must write the same code for every material: what differs goes in uniforms.
 */
export function joinFamily(material: Material, family: ShaderFamily, patch: Patch): void {
  const before = material.onBeforeCompile.bind(material);
  /* Left alone, the key is the text of the patch, read when asked: by then it would be this one's. */
  const text = material.onBeforeCompile.toString();
  const named = Object.hasOwn(material, 'customProgramCacheKey');
  const key = named ? material.customProgramCacheKey.bind(material) : () => text;
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    patch(shader, renderer);
  };
  material.customProgramCacheKey = () => `${key()}-${family}`;
}
