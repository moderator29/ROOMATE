/**
 * A studio environment small enough to build on the processor.
 *
 * The raccoon's chain is gold, and gold is metal: with nothing to reflect,
 * a metal surface renders black. Rather than download an HDRI — which would
 * be a new asset, a new licence line and a megabyte on a phone — the stage
 * writes its own 64 by 32 environment from the same colours the sweep is
 * painted in, with one warm lobe where the rim light stands, and blurs it
 * once on the card. It happens at load, not per frame.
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
import { STAGE_LIGHTS } from '@roomate/content';

const { env, rim } = STAGE_LIGHTS;

/**
 * Builds the environment. The caller owns the returned texture and must
 * dispose it: it holds a cube render target.
 */
export function createStudioEnvironment(renderer: WebGLRenderer): Texture {
  const top = new Color(env.top);
  const horizon = new Color(env.horizon);
  const bottom = new Color(env.bottom);
  const warm = new Color(rim.colour);
  const toRim = new Vector3(rim.position[0], rim.position[1], rim.position[2]).normalize();

  const data = new Float32Array(env.width * env.height * 4);
  const direction = new Vector3();
  const colour = new Color();

  for (let y = 0; y < env.height; y += 1) {
    // Top row is straight up, bottom row straight down.
    const theta = ((y + 0.5) / env.height) * Math.PI;
    const up = Math.cos(theta);
    for (let x = 0; x < env.width; x += 1) {
      const phi = ((x + 0.5) / env.width) * Math.PI * 2;
      direction.set(Math.sin(theta) * Math.sin(phi), up, Math.sin(theta) * Math.cos(phi));

      colour.copy(up >= 0 ? horizon : bottom).lerp(up >= 0 ? top : horizon, Math.abs(up));

      const facing = Math.max(0, direction.dot(toRim));
      colour.lerp(warm, Math.pow(facing, env.lobeTightness) * env.lobeGain * 0.5);

      const at = (y * env.width + x) * 4;
      data[at] = colour.r;
      data[at + 1] = colour.g;
      data[at + 2] = colour.b;
      data[at + 3] = 1;
    }
  }

  const source = new DataTexture(data, env.width, env.height, RGBAFormat, FloatType);
  source.mapping = EquirectangularReflectionMapping;
  source.needsUpdate = true;

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(source);
  pmrem.dispose();
  source.dispose();
  return target.texture;
}
