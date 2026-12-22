/**
 * The one small thing that goes wrong, or right, as he gets into a car
 * (`GET_IN_GAGS`). First time out it is his elbow on the horn, and whoever
 * is stood in front of the car hops; after that they take turns.
 *
 * `DriveSeat` asks every frame with the seconds since the door opened, and
 * is told what face to make. The line is a thought over his head, the sound
 * plays once.
 */

import { GET_IN_GAGS, GET_IN_GAG_MS, HERO_CAR, tt, type Expression } from '@roomate/content';
import { playSound } from '../../audio/bus.ts';
import { useComedyView } from '../../comedy/useComedyView.ts';
import { soundDrivenHorn } from '../presence/drivenCar.ts';

export interface GetInGag {
  readonly def: (typeof GET_IN_GAGS)[number];
  started: boolean;
}

let turn = 0;

export function nextGetInGag(): GetInGag | null {
  const def = GET_IN_GAGS[turn % GET_IN_GAGS.length];
  turn += 1;
  return def === undefined ? null : { def, started: false };
}

/** The face for `seconds` after he opened the door, or null for his own. */
export function playGetInGag(gag: GetInGag | null, seconds: number): Expression | null {
  if (gag === null) return null;
  const at = HERO_CAR.ride.climbSeconds + gag.def.at;
  if (seconds < at) return null;
  if (!gag.started) {
    gag.started = true;
    const { say, unsay } = useComedyView.getState();
    const id = say('local', tt(gag.def.line), 'think', GET_IN_GAG_MS);
    window.setTimeout(() => {
      unsay(id);
    }, GET_IN_GAG_MS);
    if (gag.def.sound !== null) {
      playSound(gag.def.sound);
      soundDrivenHorn();
    }
  }
  return (seconds - at) * 1000 < GET_IN_GAG_MS ? gag.def.face : null;
}
