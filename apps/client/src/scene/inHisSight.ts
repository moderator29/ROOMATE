/**
 * Whether the player would see something change in the home he is in: it is in
 * the picture, and either he or the lens can see some of it with no wall or
 * shut door in the way (`seesPiece`).
 */

import type { Camera } from 'three';
import { seesPiece, type InteriorDef, type PlanPiece, type PlanSpot } from '@roomate/content';
import { playerBody } from './cameraView.ts';
import { spotInView } from './inView.ts';

export interface Standing3 extends PlanPiece {
  readonly height: number;
  readonly elevation?: number | undefined;
}

export function inHisSight(
  home: Pick<InteriorDef, 'walls'>,
  piece: Standing3,
  camera: Camera,
  him: PlanSpot = playerBody,
): boolean {
  const { x, z, width, depth, height, elevation = 0 } = piece;
  const reach = Math.hypot(width, depth, height) / 2;
  return (
    spotInView({ x, y: elevation + height / 2, z }, reach, camera) &&
    (seesPiece(home, him, piece) || seesPiece(home, camera.position, piece))
  );
}

/** Somebody or a cat at a spot, as a piece: what they may take up however they turn. */
export function bodyAt({ x, z }: PlanSpot): Standing3 {
  return { x, z, width: 0.7, depth: 0.7, rotation: 0, height: 1.6 };
}
