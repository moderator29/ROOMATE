import { describe, expect, it } from 'vitest';
import { APPROACH, FLAT_3B, INTERACT, MOVEMENT, type ObjectDef } from '@roomate/content';
import { stepMovement } from '../core/movement.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { facingTarget, nearestOffering, planApproach, stepApproach } from './approach.js';
import { interactSpot } from './interact.js';

function object(id: string): ObjectDef {
  const found = FLAT_3B.objects.find((o) => o.id === id);
  if (!found) throw new Error(`No object ${id} in the test flat`);
  return found;
}

const OBSTACLES = buildObstacles(FLAT_3B);
const SPAWN = FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 };

/**
 * Runs the controller against the real mover until it arrives or gives up,
 * exactly as the client does: one intent a frame.
 */
function walkTo(objectId: string, from = SPAWN, fps = 60) {
  const target = object(objectId);
  let mover = { x: from.x, z: from.z, facing: 0, speed: 0 };
  let approach = planApproach(FLAT_3B, mover, target, 'open');
  // The client never steps the mover by more than a fifteenth of a second.
  const dt = Math.min(1 / fps, 1 / 15);
  // Sixty seconds of frames: far longer than any walk across a 12 x 9 flat.
  for (let frame = 0; frame < 60 / dt; frame += 1) {
    const step = stepApproach(approach, mover, dt * (2 / 3), OBSTACLES);
    if (step.kind !== 'moving') return { outcome: step.kind, mover, frames: frame, approach };
    approach = step.approach;
    mover = stepMovement(mover, step.intent, dt, OBSTACLES);
  }
  return { outcome: 'timeout' as const, mover, frames: 3600, approach };
}

describe('approach', () => {
  it('walks the whole flat to get to the front door', () => {
    const run = walkTo('door-front');
    expect(run.outcome).toBe('arrived');
    const spot = interactSpot(object('door-front'));
    expect(Math.hypot(run.mover.x - spot.x, run.mover.z - spot.z)).toBeLessThanOrEqual(
      INTERACT.reachMetres,
    );
  });

  it('arrives facing what it came to use', () => {
    const run = walkTo('fridge');
    expect(run.outcome).toBe('arrived');
    expect(facingTarget(run.approach, run.mover)).toBe(true);
  });

  it('routes round walls rather than through them', () => {
    // The kitchen from the far bedroom: no straight line exists, so the plan
    // has to come back with waypoints. Standing on the bedroom rug, which is
    // floor rather than furniture.
    const from = { x: 2.7, z: 7.4, facing: 0 };
    const approach = planApproach(FLAT_3B, from, object('sink'), 'wash');
    expect(approach.path.length).toBeGreaterThan(0);
    expect(walkTo('sink', from).outcome).toBe('arrived');
  });

  it('turns on the spot rather than walking off it', () => {
    const fridge = object('fridge');
    const spot = interactSpot(fridge);
    // Standing on the spot with his back to it.
    const away = Math.atan2(fridge.x - spot.x, fridge.z - spot.z) + Math.PI;
    const mover = { x: spot.x, z: spot.z, facing: away, speed: 0 };
    const approach = planApproach(FLAT_3B, mover, fridge, 'raid');
    const step = stepApproach(approach, mover, 0, OBSTACLES);
    expect(step.kind).toBe('moving');
    if (step.kind !== 'moving') return;
    expect(step.approach.phase).toBe('turning');
    expect(Math.hypot(step.intent.x, step.intent.z)).toBeCloseTo(APPROACH.turnTilt, 5);
  });

  it('walks back when something moves him off the spot while he turns', () => {
    const cooker = object('cooker');
    const spot = interactSpot(cooker);
    let mover = { x: spot.x, z: spot.z, facing: 0, speed: 0 };
    let approach = planApproach(FLAT_3B, mover, cooker, 'open');
    const first = stepApproach(approach, mover, 0, OBSTACLES);
    expect(first.kind === 'moving' && first.approach.phase).toBe('turning');
    if (first.kind !== 'moving') return;
    /* Shoved a metre back, and already facing the cooker: the old code said he had arrived. */
    approach = first.approach;
    mover = { x: spot.x, z: spot.z + 1, facing: Math.PI, speed: 0 };
    for (let frame = 0; frame < 600; frame += 1) {
      const step = stepApproach(approach, mover, 1 / 90, OBSTACLES);
      if (step.kind !== 'moving') {
        expect(step.kind).toBe('arrived');
        break;
      }
      approach = step.approach;
      mover = stepMovement(mover, step.intent, 1 / 60, OBSTACLES);
    }
    expect(Math.hypot(mover.x - spot.x, mover.z - spot.z)).toBeLessThanOrEqual(
      APPROACH.leaveMetres,
    );
  });

  it('keeps walking on a route that goes away from the target first', () => {
    // Out of the far bedroom, the laundry basket is reached by heading away
    // from it down the corridor. Measured as "distance to the spot", that
    // first stretch reads as a stall.
    const run = walkTo('basket-laundry', { x: 2.7, z: 7.4 });
    expect(run.outcome).toBe('arrived');
  });

  it('gives up when it is getting nowhere', () => {
    const fridge = object('fridge');
    // Pinned and never moving: no progress, so the walk has to end rather
    // than run for ever.
    const mover = { x: 2.7, z: 7.4, facing: 0 };
    let approach = planApproach(FLAT_3B, mover, fridge, 'raid');
    let outcome = 'moving';
    for (let tick = 0; tick < 100; tick += 1) {
      const step = stepApproach(approach, mover, 0.1, OBSTACLES);
      if (step.kind !== 'moving') {
        outcome = step.kind;
        break;
      }
      approach = step.approach;
    }
    expect(outcome).toBe('stuck');
  });

  it('gives the whole walk a budget, however well it looks to be going', () => {
    const fridge = object('fridge');
    // Moving every step, so the no-progress test never fires, but never
    // arriving: a raccoon sliding along a wall for ever.
    let approach = planApproach(FLAT_3B, { x: 2.7, z: 7.4, facing: 0 }, fridge, 'raid');
    let outcome = 'moving';
    for (let tick = 0; tick < 500; tick += 1) {
      const actor = { x: 2.7 + (tick % 2) * 0.5, z: 7.4, facing: 0 };
      const step = stepApproach(approach, actor, 0.2, OBSTACLES);
      if (step.kind !== 'moving') {
        outcome = step.kind;
        break;
      }
      approach = step.approach;
    }
    expect(outcome).toBe('stuck');
  });

  it('runs the last stretch of a long walk and strolls the short one', () => {
    const door = object('door-front');
    const far = planApproach(FLAT_3B, { x: 11, z: 8, facing: 0 }, door, 'open');
    const farStep = stepApproach(far, { x: 11, z: 8, facing: 0 }, 0, OBSTACLES);
    expect(farStep.kind === 'moving' && farStep.intent.run).toBe(true);

    const spot = interactSpot(door);
    const close = { x: spot.x + 1.8, z: spot.z, facing: 0 };
    const near = planApproach(FLAT_3B, close, door, 'open');
    const nearStep = stepApproach(near, close, 0, OBSTACLES);
    expect(nearStep.kind === 'moving' && nearStep.intent.run).toBe(false);
  });
});

describe('from anywhere he can stand', () => {
  const FLOOR: { x: number; z: number }[] = [];
  for (let x = 0.5; x < FLAT_3B.width; x += 0.5) {
    for (let z = 0.5; z < FLAT_3B.depth; z += 0.5) {
      if (isWalkable(x, z, MOVEMENT.radius, OBSTACLES)) FLOOR.push({ x, z });
    }
  }

  /* 162 of these starts failed at 60 frames a second, and 199 at 30, for the toilet alone. */
  it.each([
    [60, 'toilet'],
    [60, 'cooker'],
    [30, 'toilet'],
    [30, 'sofa'],
    [30, 'washer'],
    [10, 'toilet'],
    [10, 'cooker'],
  ])(
    'at %i frames a second he reaches the %s',
    (fps, id) => {
      expect(FLOOR.length).toBeGreaterThan(150);
      const spot = interactSpot(object(id));
      const failed = FLOOR.filter((from) => {
        const { outcome, mover } = walkTo(id, from, fps);
        const off = Math.hypot(mover.x - spot.x, mover.z - spot.z);
        return outcome !== 'arrived' || off > 2 * APPROACH.arriveMetres;
      });
      expect(failed).toEqual([]);
    },
    60_000,
  );

  it('does not run out of patience while something else has him', () => {
    const from = { x: 2, z: 2.6, facing: 0 };
    let approach = planApproach(FLAT_3B, from, object('cooker'), 'open');
    for (let frame = 0; frame < 3600; frame += 1) {
      const step = stepApproach(approach, from, 0, OBSTACLES);
      expect(step.kind).toBe('moving');
      if (step.kind === 'moving') approach = step.approach;
    }
  });
});

describe('nearestOffering', () => {
  it('finds the nearest thing in the flat that washes up, from anywhere', () => {
    const bed = object('bed-a');
    const found = nearestOffering(FLAT_3B, { x: bed.x, z: bed.z, facing: 0 }, ['wash', 'tidy']);
    expect(found).toBeDefined();
    expect(found?.verb === 'wash' || found?.verb === 'tidy').toBe(true);
  });

  it('never answers a chore with the rug the player is standing on', () => {
    // The hall rug, which takes `tidy`, and the spawn point is on it.
    const rug = FLAT_3B.objects.find((o) => o.kind === 'rug');
    expect(rug).toBeDefined();
    const found = nearestOffering(FLAT_3B, { x: rug?.x ?? 1, z: rug?.z ?? 2.7, facing: 0 }, [
      'wash',
      'tidy',
      'fold',
      'dry',
    ]);
    expect(found?.object.kind).not.toBe('rug');
  });

  it('answers with nothing when no object in the flat offers the verb', () => {
    expect(nearestOffering(FLAT_3B, { x: 2, z: 2, facing: 0 }, [])).toBeUndefined();
  });

  it('prefers the nearer of two objects offering the same verb', () => {
    const sink = object('sink');
    const spot = interactSpot(sink);
    const found = nearestOffering(FLAT_3B, { x: spot.x, z: spot.z, facing: 0 }, ['wash']);
    expect(found?.object.id).toBe('sink');
  });
});
