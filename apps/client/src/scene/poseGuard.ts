/**
 * Nobody is ever drawn sitting or lying on nothing.
 *
 * Every body in the game goes through `CharacterRig`, and the rig reads its
 * motion through this. A sit or a lie, by action or by clip, is drawn only
 * with a seat under it (`Motion.rest`) that is itself on the screen; without
 * one he stands. The rules find him his seat (`packages/sim/src/interact/
 * seating.ts`); this is what holds when some caller forgets to ask, or the
 * chair has not arrived.
 */

import { restPoseFor } from '@roomate/sim';
import type { Motion, MotionRef } from './motion.ts';
import { pieceDrawn } from './seatDrawn.ts';

/** Clips held in a seat or a bed. A car's own (`car-seated`, `drive`) come with the car. */
const SEATED_CLIP = /^(seated|seat-|sleep-|bed-)/;

const sits = ({ action }: Motion): boolean =>
  action !== null && restPoseFor(action) !== undefined;

const seatedClip = (clip: Motion['clip']): boolean => SEATED_CLIP.test(clip ?? '');

/** Whether what he is doing has something drawn under it. */
export function heldUp(motion: Motion): boolean {
  if (motion.aboard === true) return true;
  const rest = motion.rest ?? null;
  if (rest !== null) return rest.on === undefined || pieceDrawn(rest.on);
  return !sits(motion) && !seatedClip(motion.clip);
}

/** The same motion, on his feet: writes still go to the one it stands for. */
function standing(motion: Motion): Motion {
  return new Proxy(motion, {
    get(of, key) {
      if (key === 'rest') return null;
      if (key === 'action') return sits(of) ? null : of.action;
      if (key === 'clip') return seatedClip(of.clip) ? null : of.clip;
      if (key === 'clipFallback') return seatedClip(of.clipFallback) ? null : of.clipFallback;
      return Reflect.get(of, key) as unknown;
    },
  });
}

/** A motion the rig can trust: what `source` says, but never sat on nothing. */
export function guarded(source: MotionRef): MotionRef {
  let of: Motion | null = null;
  let view: Motion | null = null;
  return {
    get current(): Motion {
      const now = source.current;
      if (heldUp(now)) return now;
      if (view === null || of !== now) {
        of = now;
        view = standing(now);
      }
      return view;
    },
  };
}
