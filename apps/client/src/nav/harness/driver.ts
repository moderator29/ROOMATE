/**
 * A driver for the harness: the stick held down the way being shown, slower
 * for a turn, the pedal at the end. It drives with the player's own stick and
 * pedal, so what it proves is the drive a player has.
 */

import { DRIVING } from '@roomate/content';
import type { MoveInput } from '@roomate/sim';
import { useDriving } from '../../state/driving.ts';
import { vehicleFootprints } from '../../world/presence/vehicleFootprints.ts';
import { driveNow, type DriveNow } from '../driveFeed.ts';
import { guideNow, useGuide } from '../guideStore.ts';
import { wayLeft } from '../paintMini.ts';

const CRUISE_MPS = 9;
const TURN_MPS = 4.5;
const PARK_MPS = 2.2;
const TURN_ROUND_MPS = 3;
const MOST_LOCK_RAD = 1.3;
/** He aims this far down the way, and further the faster he goes. */
const LOOK_M = 5;
/** A turn is slowed for from this far. */
const TURN_FROM_M = 16;

/** A direction to hold instead of the way, to leave it on purpose. */
export const detour: { toward: { readonly x: number; readonly z: number } | null } = {
  toward: null,
};

const REST: MoveInput = { x: 0, z: 0, run: false };

/** Whether something stands or comes up on his left, towards the middle of the road. */
function laneIsBusy({ x, z, heading }: DriveNow): boolean {
  const ahead = { x: Math.sin(heading), z: Math.cos(heading) };
  return vehicleFootprints().some((box) => {
    const dx = (box.minX + box.maxX) / 2 - x;
    const dz = (box.minZ + box.maxZ) / 2 - z;
    const along = dx * ahead.x + dz * ahead.z;
    const left = dx * ahead.z - dz * ahead.x;
    return left > 1.5 && left < 6 && along > -14 && along < 7;
  });
}

function pedal(down: boolean): void {
  /* At a standstill the same pedal is reverse. */
  useDriving.getState().setBraking(down && driveNow().speedMps > DRIVING.stoppedMps);
}

export function driveAlong(): MoveInput | null {
  const { riding, stage } = useDriving.getState();
  if (riding === null) return null;
  if (stage !== 'ready') return REST;
  const car = driveNow();
  /* Pulling out: he looks over his shoulder and lets whoever is alongside go by. */
  if (Math.abs(car.speedMps) < 0.4 && laneIsBusy(car)) {
    pedal(true);
    return REST;
  }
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
    const ahead = wayLeft(route.points, along + LOOK_M + Math.abs(car.speedMps) * 0.7)[0];
    if (ahead === undefined) return REST;
    aim = { x: ahead.x - car.x, z: ahead.z - car.z };
  }
  /* Behind him: round on full lock, as a player would, and not backwards all the way there. */
  const off = Math.atan2(
    aim.x * Math.cos(car.heading) - aim.z * Math.sin(car.heading),
    aim.x * Math.sin(car.heading) + aim.z * Math.cos(car.heading),
  );
  if (Math.abs(off) > MOST_LOCK_RAD) {
    const round = car.heading + Math.sign(off) * MOST_LOCK_RAD;
    aim = { x: Math.sin(round), z: Math.cos(round) };
    wanted = TURN_ROUND_MPS;
  }
  pedal(car.speedMps > wanted + 0.8);
  const length = Math.hypot(aim.x, aim.z);
  if (length < 0.01) return REST;
  const push = car.speedMps < wanted ? 1 : 0.2;
  return { x: (aim.x / length) * push, z: (aim.z / length) * push, run: false };
}
