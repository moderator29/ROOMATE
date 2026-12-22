/**
 * Walking the way by himself: the stick, held along the route.
 *
 * For anything that walks him without the player's thumb. He stops at the
 * kerb while the figure is red and goes on when it is green. A player who is
 * steering is never held: whether to cross is his own business.
 */

import type { MoveInput } from '@roomate/sim';
import { crossingAhead } from './crossingAhead.ts';
import type { GuidePose } from './guidePose.ts';
import { guideNow, useGuide } from './guideStore.ts';
import { wayLeft } from './paintMini.ts';

/** How far along the way he looks for his next step. */
const LOOK_M = 0.9;
/** He stops this near the kerb. */
const KERB_M = 0.35;

const STAND: MoveInput = { x: 0, z: 0, run: false };

/** The next step along the way, standing still at a red figure, or null with no way to walk. */
export function steerAlong(at: GuidePose): MoveInput | null {
  const { route, status } = useGuide.getState();
  const along = guideNow.following?.along;
  if (route === null || along === undefined || status !== 'guiding') return null;
  const crossing = crossingAhead();
  if (crossing !== null && crossing.says === 'wait' && crossing.inM <= KERB_M) return STAND;
  const ahead = wayLeft(route.points, along + LOOK_M)[0];
  if (ahead === undefined) return null;
  const dx = ahead.x - at.x;
  const dz = ahead.z - at.z;
  const metres = Math.hypot(dx, dz);
  return metres < 0.05 ? STAND : { x: dx / metres, z: dz / metres, run: false };
}
