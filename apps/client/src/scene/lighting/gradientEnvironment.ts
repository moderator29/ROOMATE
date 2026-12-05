/**
 * A tiny environment map, built on the processor.
 *
 * The raccoon's chain is gold, and gold is metal: with nothing to reflect, a
 * metal surface renders black. Rather than download an HDRI — a new asset, a
 * new licence line and a megabyte on a phone — a room writes its own 64 by 32
 * environment from the colours it is painted in, with an optional warm lobe
 * where its brightest light stands, and blurs it once on the card. It happens
 * at load, not per frame.
 *
 * Two rooms use it: the character test's studio booth and the flat itself.
 * They want very different light, so the colours are the caller's.
 */

import {
  Color,
  DataTexture,
  EquirectangularReflectionMapping,
  FloatType,
  PMREMGenerator,
  RGBAFormat,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from 'three';

export interface EnvironmentLobe {
  readonly colour: string;
  /** Where the light stands. Normalised here; any length will do. */
  readonly direction: readonly [number, number, number];
  readonly tightness: number;
  readonly gain: number;
}

export interface GradientEnvironmentSpec {
  /** A cache key of the caller's choosing: one texture is built per key. */
  readonly key: string;
  readonly width: number;
  readonly height: number;
  /** Overhead, at the horizon and underfoot. */
  readonly top: string;
  readonly horizon: string;
  readonly bottom: string;
  readonly lobe?: EnvironmentLobe | undefined;
}

/**
 * One texture per renderer, not one per page.
 *
 * A render target's texture belongs to the context it was made in, and the
 * create screen can have three canvases on it at once. Keyed by renderer, a
 * second canvas builds its own rather than sampling a texture that does not
 * exist in its context.
 */
const byRenderer = new WeakMap<WebGLRenderer, Map<string, Texture>>();

export function createGradientEnvironment(
  renderer: WebGLRenderer,
  spec: GradientEnvironmentSpec,
): Texture {
  const cache = byRenderer.get(renderer) ?? new Map<string, Texture>();
  byRenderer.set(renderer, cache);
  const found = cache.get(spec.key);
  if (found) return found;

  const top = new Color(spec.top);
  const horizon = new Color(spec.horizon);
  const bottom = new Color(spec.bottom);
  const lobe = spec.lobe;
  const warm = new Color(lobe?.colour ?? '#ffffff');
  const toLobe = lobe
    ? new Vector3(lobe.direction[0], lobe.direction[1], lobe.direction[2]).normalize()
    : null;

  const data = new Float32Array(spec.width * spec.height * 4);
  const direction = new Vector3();
  const colour = new Color();

  for (let y = 0; y < spec.height; y += 1) {
    // Top row is straight up, bottom row straight down.
    const theta = ((y + 0.5) / spec.height) * Math.PI;
    const up = Math.cos(theta);
    for (let x = 0; x < spec.width; x += 1) {
      const phi = ((x + 0.5) / spec.width) * Math.PI * 2;
      direction.set(Math.sin(theta) * Math.sin(phi), up, Math.sin(theta) * Math.cos(phi));

      colour.copy(up >= 0 ? horizon : bottom).lerp(up >= 0 ? top : horizon, Math.abs(up));

      if (lobe && toLobe) {
        const facing = Math.max(0, direction.dot(toLobe));
        colour.lerp(warm, Math.pow(facing, lobe.tightness) * lobe.gain * 0.5);
      }

      const at = (y * spec.width + x) * 4;
      data[at] = colour.r;
      data[at + 1] = colour.g;
      data[at + 2] = colour.b;
      data[at + 3] = 1;
    }
  }

  const source = new DataTexture(data, spec.width, spec.height, RGBAFormat, FloatType);
  source.mapping = EquirectangularReflectionMapping;
  source.needsUpdate = true;

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(source);
  pmrem.dispose();
  source.dispose();
  cache.set(spec.key, target.texture);
  return target.texture;
}
