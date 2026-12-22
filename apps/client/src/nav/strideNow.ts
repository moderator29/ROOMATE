/**
 * His stride, as the prints read it: which body, and where in its stride.
 *
 * The rig that draws him keeps the real one. Until it lends it
 * (`lendStride`), the same rules are run here over the same floor he covers,
 * which gives the same spacing and the same landings; only which foot leads
 * after a stop is a guess, because the rig sets off on the foot that is
 * behind and that is known only to it.
 */

import { GAIT_MANNER, MOVEMENT, STRIDES, clampBuild, type CharacterStride } from '@roomate/content';
import type { GuidePoint } from '@roomate/sim';
import {
  createGait,
  liftOff,
  stepGait,
  strideAt,
  type GaitState,
} from '../scene/walk/gaitPhase.ts';
import { useProfile } from '../state/profile.ts';

let lent: (() => GaitState | null) | null = null;

/** The rig says where in his stride the player is; the function given back takes it away again. */
export function lendStride(read: () => GaitState | null): () => void {
  lent = read;
  return () => {
    if (lent === read) lent = null;
  };
}

export interface StrideBody {
  readonly stride: CharacterStride;
  /** World metres per metre of the measured stride: his girth. */
  readonly metres: number;
}

/** Further than this in one look is a cut, not a walk. */
const CUT_M = 1.2;

export class StrideNow {
  private readonly own = createGait();
  private last: GuidePoint | null = null;

  /** One frame of him at `him`. */
  read(him: GuidePoint, delta: number): { readonly body: StrideBody; readonly gait: GaitState } {
    const { characterId, build } = useProfile.getState();
    const stride = STRIDES[characterId];
    const manner = GAIT_MANNER[characterId];
    const metres = clampBuild(build).girth;
    const legM = stride.legM * metres;
    const body = { metres, legM };
    const gone = this.last === null ? 0 : Math.hypot(him.x - this.last.x, him.z - this.last.z);
    this.last = { x: him.x, z: him.z };
    const setOff = stepGait(
      this.own,
      stride,
      gone > CUT_M ? 0 : gone,
      delta,
      body,
      manner.quick,
      manner.long,
    );
    if (setOff) this.own.phase = liftOff(stride, 0, this.own.stroll, this.own.downMost);
    const real = lent?.() ?? this.own;
    if (real.moving) return { body: { stride, metres }, gait: real };
    /* Standing, they are laid at the stride he will set off with, not at a shuffle's. */
    const steady = strideAt(stride, MOVEMENT.walkSpeed, body, manner.quick, manner.long);
    const downMost = Math.max(real.downMost, 0.5);
    return { body: { stride, metres }, gait: { ...real, ...steady, downMost } };
  }
}
