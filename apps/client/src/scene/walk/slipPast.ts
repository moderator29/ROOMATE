/**
 * Slipping past somebody in a doorway: how far his shoulders should turn.
 *
 * The bodies already keep apart (the sim sees to that), but in a gap one and
 * a half raccoons wide two of them went by chest on, shoulder through
 * shoulder. The near shoulder goes back, most when they are level.
 */

import { GAIT_FEEL } from '@roomate/content';
import type { BodyHere } from '../bodiesHere.ts';

interface Walking {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/**
 * Radians his shoulders turn, positive to his left, for whoever he is closest
 * to brushing. `own` is his own step aside: the body it belongs to is him.
 */
export function slipPast(he: Walking, bodies: Iterable<BodyHere>, own?: BodyHere['aside']): number {
  const { reachMetres, most } = GAIT_FEEL.pass;
  const sin = Math.sin(he.facing);
  const cos = Math.cos(he.facing);
  let slip = 0;
  for (const body of bodies) {
    if (body.aside === own) continue;
    const dx = body.x - he.x;
    const dz = body.z - he.z;
    const far = Math.hypot(dx, dz);
    if (body.resting || far >= reachMetres || far < 1e-3) continue;
    const toLeft = (dx * cos - dz * sin) / far;
    /*
     * Straight ahead there is nobody to slip past yet; beside him, all of it.
     */
    const turn = toLeft * most * Math.min(1, (2 * (reachMetres - far)) / reachMetres);
    if (Math.abs(turn) > Math.abs(slip)) slip = turn;
  }
  return slip;
}
