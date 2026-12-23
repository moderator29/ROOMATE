import { beforeEach, expect, it } from 'vitest';
import { MOVEMENT } from '@roomate/content';
import { stepMovement, type MoverState } from '@roomate/sim';
import { brakedSinceLift, stillSteered, thumbLifted } from './lift.ts';

const NOTHING = { boxes: [], arena: { minX: -9, maxX: 9, minZ: -9, maxZ: 9 } };
const REST = { x: 0, z: 0, run: false };
const RUNNING: MoverState = { x: 0, z: 0, facing: 0, speed: MOVEMENT.runSpeed };

/** How far he goes after the lift is heard, `late` seconds after the thumb left. */
function glide(dt: number, late: number, braked: boolean): number {
  let state = RUNNING;
  let now = 1_000;
  if (braked) thumbLifted(now - late * 1_000);
  for (let i = 0; i < 60; i += 1) {
    state = stepMovement(brakedSinceLift(state, now, dt), REST, dt, NOTHING);
    now += dt * 1_000;
  }
  return state.z;
}

beforeEach(stillSteered);

it('changes nothing for a lift heard in the frame it was made', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30]) {
    expect(glide(dt, dt * 0.9, true)).toBe(glide(dt, 0, false));
  }
});

it('pulls him up sooner the later the lift is heard, and never backwards', () => {
  const asBefore = glide(1 / 30, 0.1, false);
  const [soon, late, veryLate] = [0.05, 0.1, 0.4].map((s) => glide(1 / 30, s, true));
  /* Without the brake he goes on for more than a twentieth of a second at a run. */
  expect(asBefore).toBeGreaterThan(MOVEMENT.runSpeed * 0.055);
  expect(soon).toBeLessThan(asBefore);
  expect(late).toBeLessThan(asBefore / 3);
  expect(veryLate).toBe(0);
});

it('counts a lift once, and forgets one from before he was steered another way', () => {
  thumbLifted(0);
  expect(brakedSinceLift(RUNNING, 100, 0.016).speed).toBeLessThan(RUNNING.speed);
  expect(brakedSinceLift(RUNNING, 200, 0.016)).toBe(RUNNING);
  thumbLifted(0);
  stillSteered();
  expect(brakedSinceLift(RUNNING, 5_000, 0.016)).toBe(RUNNING);
});
