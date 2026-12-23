/**
 * Walking to things in the loft, from anywhere he can stand in the room, the
 * way `approach.test.ts` holds it for the old flat: solid furniture put down
 * without a way round it fails here and not under a player's thumb.
 */

import { describe, expect, it } from 'vitest';
import { APPROACH, LOFT_3B, MOVEMENT } from '@roomate/content';
import { stepMovement } from '../core/movement.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { planApproach, stepApproach } from './approach.js';
import { interactSpot } from './interact.js';

const OBSTACLES = buildObstacles(LOFT_3B);
const LIVING = LOFT_3B.rooms.find((room) => room.id === 'loft-living');
const GOALS = LOFT_3B.objects.filter((o) => (o.verbs?.length ?? 0) > 0);

const FLOOR: { x: number; z: number }[] = [];
if (LIVING !== undefined) {
  for (let x = LIVING.x[0] + 0.5; x < LIVING.x[1]; x += 0.5) {
    for (let z = LIVING.z[0] + 0.5; z < LIVING.z[1]; z += 0.5) {
      if (isWalkable(x, z, MOVEMENT.radius, OBSTACLES)) FLOOR.push({ x, z });
    }
  }
}

function arrives(id: string, from: { x: number; z: number }, fps: number): boolean {
  const target = GOALS.find((o) => o.id === id);
  if (target === undefined) return false;
  const spot = interactSpot(target);
  let mover = { x: from.x, z: from.z, facing: 0, speed: 0 };
  let approach = planApproach(LOFT_3B, mover, target, 'open');
  const dt = Math.min(1 / fps, 1 / 15);
  for (let frame = 0; frame < 60 / dt; frame += 1) {
    const step = stepApproach(approach, mover, dt * (2 / 3), OBSTACLES);
    if (step.kind !== 'moving') {
      const off = Math.hypot(mover.x - spot.x, mover.z - spot.z);
      return step.kind === 'arrived' && off <= 2 * APPROACH.arriveMetres;
    }
    approach = step.approach;
    mover = stepMovement(mover, step.intent, dt, OBSTACLES);
  }
  return false;
}

describe('walking to things in the loft', () => {
  it('has seats to walk to and plenty of floor to start from', () => {
    expect(GOALS.map((o) => o.id)).toEqual(
      expect.arrayContaining(['loft-sofa', 'loft-club-chair']),
    );
    expect(FLOOR.length).toBeGreaterThan(150);
  });

  it.each(GOALS.flatMap((o) => [30, 60].map((fps) => [o.id, fps] as const)))(
    'reaches %s from every spot at %i frames a second',
    (id, fps) => {
      expect(FLOOR.filter((from) => !arrives(id, from, fps))).toEqual([]);
    },
    60_000,
  );
});
