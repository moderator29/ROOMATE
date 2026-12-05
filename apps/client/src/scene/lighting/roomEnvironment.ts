/**
 * What a raccoon standing in the flat has to reflect.
 *
 * The studio booth's environment is dark violet, which is right for a
 * product shot on the character test and wrong indoors: under it The Boss's
 * chain went dull and his fur read as a silhouette against the pale floor.
 * This is the same room he is standing in — the pale ceiling band overhead,
 * the green walls around him, the warm plank floor under him — so the gold
 * picks up daylight and the fur keeps its brown.
 */

import type { Texture, WebGLRenderer } from 'three';
import { PALETTE } from '@roomate/content';
import { createGradientEnvironment } from './gradientEnvironment.ts';

/**
 * How strongly the room shows in a raccoon's reflections. Scene tuning that
 * belongs in `packages/content` beside the stage's own `env.intensity`;
 * another agent owns that package this pass, so it is named here and flagged
 * in the report.
 */
export const ROOM_ENV_INTENSITY = 1.15;

export function createRoomEnvironment(renderer: WebGLRenderer): Texture {
  return createGradientEnvironment(renderer, {
    key: 'flat',
    width: 64,
    height: 32,
    top: PALETTE.wallUpper,
    horizon: PALETTE.wallGreen,
    bottom: PALETTE.floorWood,
  });
}
