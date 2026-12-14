/**
 * The roof park as somewhere to stand, sit and arrive (W-11).
 *
 * Pure. A roof gives: how high the floor is under any point (deck, each
 * seat-step, garden), the seat points along the steps, round the fire pits
 * and at the bar, the colliders (rail, lift core, bar, fire bowls, water),
 * and the ride that brings the lift up to it.
 */

import { ROOF_KIT, type LiftStopDef, type RoofDeckDef, type RoofRect } from '@roomate/content';
import type { Bounds, Obstacles } from '../world/collision.js';
import { poolObstacles } from './pool.js';

function rectBounds(rect: RoofRect): Bounds {
  return {
    minX: rect.x - rect.width / 2,
    maxX: rect.x + rect.width / 2,
    minZ: rect.z - rect.depth / 2,
    maxZ: rect.z + rect.depth / 2,
  };
}

/** Height of the garden level above the ground. */
export function roofGardenLevel(def: RoofDeckDef): number {
  return def.level + def.stepRows * ROOF_KIT.stepRise;
}

/** How high the floor is under a point on the roof. */
export function roofHeightAt(def: RoofDeckDef, x: number, z: number): number {
  void z;
  const steps = rectBounds(def.steps);
  if (x <= steps.minX) return def.level;
  if (x >= steps.maxX) return roofGardenLevel(def);
  const row = Math.min(def.stepRows - 1, Math.floor((x - steps.minX) / ROOF_KIT.stepGoing));
  return def.level + (row + 1) * ROOF_KIT.stepRise;
}

export type RoofSeatKind = 'step' | 'fire-pit' | 'bar-stool';

export interface RoofSeat {
  readonly kind: RoofSeatKind;
  readonly x: number;
  /** Height of the seat surface. */
  readonly y: number;
  readonly z: number;
  /** Radians about Y, 0 is +Z: the way a sitter looks. */
  readonly facing: number;
}

/**
 * Every seat on the roof. The steps face the deck (west), where a screen or
 * a set stands; fire-pit seats face the fire; bar stools face the bar.
 */
export function roofSeats(def: RoofDeckDef): RoofSeat[] {
  const seats: RoofSeat[] = [];
  const steps = rectBounds(def.steps);
  /* An aisle up the middle, so the steps are also a way up to the garden. */
  const aisle = 1.4;
  for (let row = 0; row < def.stepRows; row += 1) {
    const x = steps.minX + (row + 0.5) * ROOF_KIT.stepGoing;
    const y = def.level + (row + 1) * ROOF_KIT.stepRise;
    for (let z = steps.minZ + 1.2; z <= steps.maxZ - 1.2; z += ROOF_KIT.seatEvery) {
      if (Math.abs(z - def.steps.z) < aisle / 2) continue;
      seats.push({ kind: 'step', x, y, z, facing: -Math.PI / 2 });
    }
  }
  const top = roofGardenLevel(def);
  for (const pit of def.firePits) {
    for (let i = 0; i < pit.seats; i += 1) {
      const angle = (i / pit.seats) * Math.PI * 2 + 0.3;
      const x = pit.x + Math.sin(angle) * pit.radius;
      const z = pit.z + Math.cos(angle) * pit.radius;
      seats.push({ kind: 'fire-pit', x, y: top + 0.44, z, facing: angle + Math.PI });
    }
  }
  if (def.bar !== null) {
    const bar = def.bar;
    const cos = Math.cos(bar.rotY);
    const sin = Math.sin(bar.rotY);
    for (let i = 0; i < bar.stools; i += 1) {
      const along = (i - (bar.stools - 1) / 2) * ROOF_KIT.stoolEvery;
      const out = ROOF_KIT.barDepth / 2 + 0.45;
      seats.push({
        kind: 'bar-stool',
        x: bar.x + along * cos + out * sin,
        y: def.level + 0.74,
        z: bar.z - along * sin + out * cos,
        facing: bar.rotY + Math.PI,
      });
    }
  }
  return seats;
}

/** The lift core's footprint. */
export function roofLiftCore(def: RoofDeckDef): Bounds {
  const core = ROOF_KIT.liftCore;
  return {
    minX: def.lift.x - core.width / 2,
    maxX: def.lift.x + core.width / 2,
    minZ: def.lift.z - core.depth / 2,
    maxZ: def.lift.z + core.depth / 2,
  };
}

/** Where a raccoon stands when the lift doors open on the roof. */
export function roofArrival(def: RoofDeckDef): { x: number; z: number; facing: number } {
  const out = ROOF_KIT.liftCore.depth / 2 + 0.8;
  return {
    x: def.lift.x + Math.sin(def.lift.facing) * out,
    z: def.lift.z + Math.cos(def.lift.facing) * out,
    facing: def.lift.facing,
  };
}

/** What blocks on the roof. The rail is the arena's own edge. */
export function roofObstacles(def: RoofDeckDef): Obstacles {
  const boxes: Bounds[] = [roofLiftCore(def)];
  if (def.pool !== null) boxes.push(...poolObstacles(def.pool));
  for (const pit of def.firePits) {
    boxes.push({ minX: pit.x - 0.55, maxX: pit.x + 0.55, minZ: pit.z - 0.55, maxZ: pit.z + 0.55 });
  }
  if (def.bar !== null) {
    const turned = Math.abs(Math.sin(def.bar.rotY)) > 0.5;
    const halfW = (turned ? ROOF_KIT.barDepth : def.bar.length) / 2;
    const halfD = (turned ? def.bar.length : ROOF_KIT.barDepth) / 2;
    boxes.push({
      minX: def.bar.x - halfW,
      maxX: def.bar.x + halfW,
      minZ: def.bar.z - halfD,
      maxZ: def.bar.z + halfD,
    });
  }
  const inset = 0.25;
  const all = rectBounds(def.rect);
  return {
    boxes,
    arena: {
      minX: all.minX + inset,
      maxX: all.maxX - inset,
      minZ: all.minZ + inset,
      maxZ: all.maxZ - inset,
    },
  };
}

/** What is wrong with a roof, in plain words. Empty when it is sound. */
export function roofProblems(def: RoofDeckDef): string[] {
  const problems: string[] = [];
  const all = rectBounds(def.rect);
  const inside = (x: number, z: number, margin: number): boolean =>
    x > all.minX + margin &&
    x < all.maxX - margin &&
    z > all.minZ + margin &&
    z < all.maxZ - margin;
  if (def.stepRows < 2) problems.push(`${def.id} has fewer than three levels`);
  if (def.pool !== null) {
    const w = def.pool.width / 2 + def.pool.coping;
    const d = def.pool.depth / 2 + def.pool.coping;
    if (!inside(def.pool.x - w, def.pool.z - d, 0) || !inside(def.pool.x + w, def.pool.z + d, 0)) {
      problems.push(`${def.id}'s pool runs off the roof`);
    }
  }
  for (const pit of def.firePits) {
    if (!inside(pit.x, pit.z, pit.radius + 0.4))
      problems.push(`${def.id} has a fire pit too near the edge`);
  }
  const arrival = roofArrival(def);
  if (!inside(arrival.x, arrival.z, 0.5)) problems.push(`${def.id}'s lift opens off the roof`);
  if (def.planters.length === 0) problems.push(`${def.id} has no planting`);
  if (roofSeats(def).filter((seat) => seat.kind === 'step').length < 6) {
    problems.push(`${def.id}'s seat-steps seat fewer than six`);
  }
  return problems;
}

export interface LiftRide {
  readonly arrived: boolean;
  /** The stop the car is at when the ride ends. */
  readonly stop: LiftStopDef;
  readonly seconds: number;
  /** Why the car did not go, when it did not. */
  readonly reason: string | null;
}

/** A ride between two levels of a lift. It goes only to a stop that opens onto a place. */
export function liftRide(
  stops: readonly LiftStopDef[],
  fromLevel: number,
  toLevel: number,
): LiftRide {
  const from = stops.find((stop) => stop.level === fromLevel);
  const to = stops.find((stop) => stop.level === toLevel);
  if (from === undefined) throw new Error(`The lift has no level ${fromLevel}.`);
  if (to === undefined)
    return { arrived: false, stop: from, seconds: 0, reason: 'The lift does not go there.' };
  if (to.place === null)
    return {
      arrived: false,
      stop: from,
      seconds: 0,
      reason: to.shutLine ?? 'The doors stay shut.',
    };
  return {
    arrived: true,
    stop: to,
    seconds: Math.abs(toLevel - fromLevel) * ROOF_KIT.liftSecondsPerStorey,
    reason: null,
  };
}
