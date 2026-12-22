import { describe, expect, it } from 'vitest';
import { exitSpot, parkedAt } from '@roomate/sim';
import { vehicleKind } from '@roomate/content';
import type { Motion } from '../../scene/motion.ts';
import { followPlayer } from './heardFrom.ts';

const kind = vehicleKind('hatchback');
const moverAt = (car: { x: number; z: number; facing: number }) => ({
  ...exitSpot(parkedAt(car.x, car.z, car.facing), kind),
  facing: car.facing,
  speed: 0,
});

describe('where the player is while he drives', () => {
  it('goes down the road with the car, and does not walk', () => {
    const motion: Motion = { x: 0, z: 0, facing: 0, speed: 3, action: null };
    for (let metre = 1; metre <= 60; metre += 1) {
      const car = { x: -metre, z: 4, facing: -Math.PI / 2 };
      followPlayer(motion, moverAt(car), car);
      expect(motion).toMatchObject({ x: car.x, z: car.z, facing: car.facing, speed: 0 });
    }
  });

  it('is beside the car the moment he gets out, not back at the kerb he left', () => {
    const motion: Motion = { x: 0, z: 0, facing: 0, speed: 0, action: null };
    const car = { x: -60, z: 4, facing: -Math.PI / 2 };
    const door = moverAt(car);
    followPlayer(motion, door, car);
    const before = { x: motion.x, z: motion.z };
    followPlayer(motion, door, null);
    expect(Math.hypot(motion.x - before.x, motion.z - before.z)).toBeLessThan(kind.width + 0.5);
    expect(motion).toMatchObject({ x: door.x, z: door.z });
  });
});
