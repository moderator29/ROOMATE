/**
 * The steps up to a front door, as ground to stand on.
 *
 * `streetHeight` knows the road, the pavement and the blocks behind them. A
 * building's own steps stand on top of those, and without them a raccoon at
 * his own front door stood in the stone to his shins. Read from the same
 * numbers that draw them (`entrancePieces`, `DeepEndFront`).
 */

import { DEEP_END_FRONT, DEEP_END_LOT, FRONTAGE, HERO_CORNER } from '@roomate/content';
import type { DistrictLayout, GroundHeight } from '@roomate/world';
import { homeDoor, type WallPoint } from '../heroCorner/heroLayout.ts';

/** One step: how far out of the wall and how wide it is, and its top, metres. */
export interface FrontStep {
  readonly wall: WallPoint;
  readonly width: number;
  readonly outM: number;
  readonly top: number;
}

/** The Deep End's door, as a wall point at the foot of its front, or null. */
export function deepEndDoor(layout: DistrictLayout): WallPoint | null {
  const lot = layout.buildings.find((b) => b.landmarkId === DEEP_END_LOT || b.id === DEEP_END_LOT);
  if (lot === undefined) return null;
  const yaw = (lot.facing * Math.PI) / 2;
  const out = { x: Math.sin(yaw), z: Math.cos(yaw) };
  const wall = lot.depth / 2;
  const along = (lot.entrance.x - lot.x) * out.z - (lot.entrance.z - lot.z) * out.x;
  return {
    x: lot.x + out.x * wall + out.z * along,
    y: FRONTAGE.surfaceY,
    z: lot.z + out.z * wall - out.x * along,
    yaw,
  };
}

/** Every front step a district has. */
export function frontSteps(layout: DistrictLayout): readonly FrontStep[] {
  const steps: FrontStep[] = [];
  const home = homeDoor(layout);
  if (home !== null) {
    const e = HERO_CORNER.entrance;
    e.steps.forEach((step, k) => {
      steps.push({
        wall: home,
        width: step.width,
        outM: step.depth,
        top: home.y + e.pavementY + (k + 1) * e.stepRiseM,
      });
    });
  }
  const club = deepEndDoor(layout);
  if (club !== null) {
    const { steps: st, outM } = DEEP_END_FRONT.facade;
    for (let k = 0; k < st.count; k += 1) {
      steps.push({
        wall: club,
        width: st.widthM - k * st.narrowerM,
        outM: outM + (st.count - k) * st.treadM,
        top: club.y + (k + 1) * st.riseM,
      });
    }
  }
  return steps;
}

/** The ground with the steps on it: the highest thing under a point. */
export function withSteps(ground: GroundHeight, steps: readonly FrontStep[]): GroundHeight {
  const facing = steps.map((step) => ({
    ...step,
    sin: Math.sin(step.wall.yaw),
    cos: Math.cos(step.wall.yaw),
  }));
  return (x, z) => {
    let top = ground(x, z);
    for (const step of facing) {
      const dx = x - step.wall.x;
      const dz = z - step.wall.z;
      const out = dx * step.sin + dz * step.cos;
      const across = dx * step.cos - dz * step.sin;
      if (out >= 0 && out <= step.outM && Math.abs(across) <= step.width / 2)
        top = Math.max(top, step.top);
    }
    return top;
  };
}
