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
 * How strongly the room shows on a raccoon: about what the room's own sky
 * gives everything else in it (`HOUR_LOOKS`, 0.15 to 0.16 by day). At 1.15 he
 * wore a cream light nothing beside him wore, and it turned the Boss's
 * chocolate fur tan, his mask grey and his dark glasses brown (22 December).
 */
export const ROOM_ENV_INTENSITY = 0.15;

export interface RoomColours {
  readonly top: string;
  readonly horizon: string;
  readonly bottom: string;
}

const GREEN_FLAT: RoomColours = {
  top: PALETTE.wallUpper,
  horizon: PALETTE.wallGreen,
  bottom: PALETTE.floorWood,
};

export function createRoomEnvironment(
  renderer: WebGLRenderer,
  colours: RoomColours = GREEN_FLAT,
): Texture {
  return createGradientEnvironment(renderer, {
    key: colours === GREEN_FLAT ? 'flat' : `flat|${Object.values(colours).join('|')}`,
    /* The size of the sky files, so going from this to a place's own sky builds no shader. */
    width: 256,
    height: 128,
    ...colours,
  });
}
