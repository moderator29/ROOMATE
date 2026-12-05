/**
 * The studio booth's environment: the colours the sweep is painted in, with
 * one warm lobe where the rim light stands, so the gold chain has something
 * to reflect. Built on the processor at load, 64 by 32, no download.
 *
 * The builder is shared with the flat's own environment; only the colours
 * are the booth's.
 */

import type { Texture, WebGLRenderer } from 'three';
import { STAGE_LIGHTS } from '@roomate/content';
import { createGradientEnvironment } from '../lighting/gradientEnvironment.ts';

const { env, rim } = STAGE_LIGHTS;

export function createStudioEnvironment(renderer: WebGLRenderer): Texture {
  return createGradientEnvironment(renderer, {
    key: 'studio',
    width: env.width,
    height: env.height,
    top: env.top,
    horizon: env.horizon,
    bottom: env.bottom,
    lobe: {
      colour: rim.colour,
      direction: rim.position,
      tightness: env.lobeTightness,
      gain: env.lobeGain,
    },
  });
}
