/**
 * A driver for the harness: the stick held down the way being shown, slower
 * for a turn, the pedal at the end. It drives with the player's own stick and
 * pedal, so what it proves is the drive a player has.
 */

import type { MoveInput } from '@roomate/sim';
import { useDriving } from '../../state/driving.ts';
import { driveNow } from '../driveFeed.ts';
import { guideNow, useGuide } from '../guideStore.ts';
import { wayLeft } from '../paintMini.ts';

const CRUISE_MPS = 9;
const TURN_MPS = 4.5;
const PARK_MPS = 2.2;
/** A turn is slowed for from this far. */
const TURN_FROM_M = 16;

/** A direction to hold instead of the way, to leave it on purpose. */
export const detour: { toward: { readonly x: number; readonly z: number } | null } = {
  toward: null,
};

const REST: MoveInput = { x: 0, z: 0, run: false };

function pedal(down: boolean): void {
  const { braking, setBraking } = useDriving.getState();
  if (braking !== down) setBraking(down);
}

export function driveAlong(): MoveInput | null {
  const { riding, stage } = useDriving.getState();
  if (riding === null) return null;
  if (stage !== 'ready') return REST;
  const car = driveNow();
  const { route, steps } = useGuide.getState();
  const along = guideNow.following?.along;
  let aim = detour.toward;
  let wanted = CRUISE_MPS;
  if (aim === null) {
    if (route === null || route.kind !== 'drive' || along === undefined) {
      pedal(true);
      return REST;
    }
    const end = route.points[route.points.length - 1];
    const left = end === undefined ? 0 : Math.hypot(end.x - car.x, end.z - car.z);
    if (route.metres - along < 6 && left < 1.4) {
      pedal(true);
      return REST;
    }
    const turn = steps.find((step) => step.along > along - 6);
    const toTurn = turn === undefined ? Number.POSITIVE_INFINITY : turn.along - along;
    if (toTurn < TURN_FROM_M) wanted = TURN_MPS;
    if (route.metres - along < 9) wanted = PARK_MPS;
    const ahead = wayLeft(route.points, along + 3 + Math.abs(car.speedMps) * 0.7)[0];
    if (ahead === undefined) return REST;
    aim = { x: ahead.x - car.x, z: ahead.z - car.z };
  }
  pedal(car.speedMps > wanted + 0.8);
  const length = Math.hypot(aim.x, aim.z);
  if (length < 0.01) return REST;
  const push = car.speedMps < wanted ? 1 : 0.2;
  return { x: (aim.x / length) * push, z: (aim.z / length) * push, run: false };
}
