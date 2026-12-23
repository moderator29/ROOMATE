/**
 * A sky's picture made ready to light with, by one filter a canvas.
 *
 * The filter has three shaders of its own. Let go after each sky and made
 * again for the next, they were built again too: once behind the door, and
 * once more in the middle of a walk, when the sky's own file landed.
 */

import {
  PMREMGenerator,
  type CubeTexture,
  type Texture,
  type WebGLCubeRenderTarget,
  type WebGLRenderer,
} from 'three';

/** Lives as long as the canvas does, and goes with it. */
const filters = new WeakMap<WebGLRenderer, PMREMGenerator>();

function filterOf(gl: WebGLRenderer): PMREMGenerator {
  const filter = filters.get(gl) ?? new PMREMGenerator(gl);
  filters.set(gl, filter);
  return filter;
}

export function prefilter(gl: WebGLRenderer, image: Texture): Texture {
  return filterOf(gl).fromEquirectangular(image).texture;
}

/** The same for six views taken of a place. The caller lets the result go. */
export function prefilterCube(gl: WebGLRenderer, cube: CubeTexture): WebGLCubeRenderTarget {
  return filterOf(gl).fromCubemap(cube);
}
