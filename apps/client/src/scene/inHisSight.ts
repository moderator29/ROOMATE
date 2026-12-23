/**
 * Whether the player would see something change at a spot in the home he is
 * in: it is in the picture, and neither he nor the lens has a wall or a shut
 * door in front of it (`clearSight`).
 */

import type { Camera } from 'three';
import { clearSight, type InteriorDef, type PlanSpot } from '@roomate/content';
import { playerBody } from './cameraView.ts';
import { spotInView } from './inView.ts';

export function inHisSight(
  home: Pick<InteriorDef, 'walls'>,
  at: PlanSpot,
  camera: Camera,
  him: PlanSpot = playerBody,
): boolean {
  return (
    spotInView(at, camera) && (clearSight(home, him, at) || clearSight(home, camera.position, at))
  );
}
