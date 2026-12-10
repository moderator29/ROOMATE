import { describe, expect, it } from 'vitest';
import { MOVEMENT } from '@roomate/content';
import { followStep, shortestTurn, type Drawn, type Published } from './drawnFollow.ts';

const still = (x: number, z: number, facing = 0): Drawn => ({ x, z, facing, speed: 0 });

/** Follow a target for `seconds`, a frame at a time. */
function follow(from: Drawn, at: (t: number) => Published, seconds: number, dt: number): Drawn {
  let drawn = from;
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i += 1) drawn = followStep(drawn, at((i + 1) * dt), dt);
  return drawn;
}

describe('followStep', () => {
  it('closes on the published position without overshooting it', () => {
    const after = follow(still(0, 0), () => ({ x: 3, z: 4, facing: 0 }), 1, 1 / 60);
    expect(after.x).toBeCloseTo(3, 2);
    expect(after.z).toBeCloseTo(4, 2);
  });

  it('lands in the same place at 30 frames a second as at 60', () => {
    const target: Published = { x: 2, z: -1, facing: Math.PI / 2 };
    const sixty = follow(still(0, 0), () => target, 0.5, 1 / 60);
    const thirty = follow(still(0, 0), () => target, 0.5, 1 / 30);
    expect(sixty.x).toBeCloseTo(thirty.x, 5);
    expect(sixty.z).toBeCloseTo(thirty.z, 5);
    expect(sixty.facing).toBeCloseTo(thirty.facing, 5);
  });

  it('turns the short way round the circle', () => {
    const from = still(0, 0, 3);
    const after = followStep(from, { x: 0, z: 0, facing: -3 }, 1 / 60);
    // Towards -3 the short way is onwards past pi, not back through zero.
    expect(after.facing).toBeGreaterThan(from.facing);
  });

  it('shows the speed he is covering ground at, not the one he was given', () => {
    // A roommate walking a straight line at walking pace reads as a walk.
    const walking = follow(
      still(0, 0),
      (t) => ({ x: 0, z: MOVEMENT.walkSpeed * t, facing: 0 }),
      2,
      1 / 60,
    );
    expect(walking.speed).toBeCloseTo(MOVEMENT.walkSpeed, 1);
  });

  it('is standing still the moment the body has arrived, never before', () => {
    // The skating case: the sim publishes a stop while the eased body is
    // still a hand's breadth short. He has to keep walking until he is there.
    const walking = follow(
      still(0, 0),
      (t) => ({ x: 0, z: MOVEMENT.walkSpeed * t, facing: 0 }),
      1,
      1 / 60,
    );
    const stopped = { x: 0, z: walking.z + 0.3, facing: 0 };
    const midStop = followStep(walking, stopped, 1 / 60);
    expect(midStop.speed).toBeGreaterThan(0.2);
    const arrived = follow(walking, () => stopped, 2, 1 / 60);
    expect(arrived.z).toBeCloseTo(stopped.z, 3);
    expect(arrived.speed).toBeLessThan(0.01);
  });

  it('never divides by a zero frame', () => {
    const after = followStep(still(0, 0), { x: 1, z: 1, facing: 0 }, 0);
    expect(Number.isFinite(after.speed)).toBe(true);
    expect(after.speed).toBe(0);
  });
});

describe('shortestTurn', () => {
  it('crosses the seam rather than unwinding', () => {
    expect(shortestTurn(3.1, -3.1)).toBeCloseTo(Math.PI * 2 - 6.2, 5);
  });
});
