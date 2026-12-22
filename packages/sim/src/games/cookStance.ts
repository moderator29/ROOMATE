/**
 * How a raccoon stands to cook at a worktop of any height: how far off the
 * floor his feet are (the step stool), how far back he stands, and where his
 * two wrists can be asked to go. Pure geometry in the kitchen's own space:
 * he faces +z, the worktop's near edge is at `edgeZ`.
 */

import { COOK_STANCE, type CookBody } from '@roomate/content';

export interface CookStance {
  /** The height of the step stool: nothing when he reaches from the floor. */
  readonly liftM: number;
  /** Where his feet are: to one side by as much as his shoulders are to the other. */
  readonly x: number;
  readonly z: number;
  /** Where a wrist is at its furthest, front to back. */
  readonly wristZ: number;
}

export function cookStance(body: CookBody, worktopM: number, edgeZ: number): CookStance {
  const easy = body.shoulderY - COOK_STANCE.easyUnderShoulder;
  return {
    liftM: Math.max(0, worktopM - easy),
    x: -(body.leftX + body.rightX) / 2,
    z: edgeZ - body.belly - COOK_STANCE.bellyGap,
    wristZ: edgeZ + COOK_STANCE.wristPast,
  };
}

/** Where a point on him is once he is stood there, leaning in from his feet. */
export function onCook(
  stance: CookStance,
  own: { readonly x: number; readonly y: number; readonly z: number },
): { readonly x: number; readonly y: number; readonly z: number } {
  const c = Math.cos(COOK_STANCE.lean);
  const s = Math.sin(COOK_STANCE.lean);
  return {
    x: stance.x + own.x,
    y: stance.liftM + own.y * c - own.z * s,
    z: stance.z + own.y * s + own.z * c,
  };
}

/**
 * The hop onto the stool, `share` of the way through it: how high his feet
 * are, and how squashed he is (1 is his own height). A dip, the jump, and a
 * give in the knees as he lands.
 */
export function stoolHop(liftM: number, share: number): { feet: number; tall: number } {
  if (liftM <= 0 || share >= 1) return { feet: liftM, tall: 1 };
  if (share <= 0) return { feet: 0, tall: 1 };
  if (share < 0.25) return { feet: 0, tall: 1 - 0.12 * Math.sin((share / 0.25) * (Math.PI / 2)) };
  if (share < 0.7) {
    const t = (share - 0.25) / 0.45;
    return {
      feet: liftM * t + 4 * 0.2 * t * (1 - t),
      tall: 0.88 + 0.18 * Math.sin(Math.PI * t) + 0.12 * t,
    };
  }
  const t = (share - 0.7) / 0.3;
  return { feet: liftM, tall: 1 - 0.09 * Math.sin(Math.PI * t) };
}
