import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { buildObstacles, stepMovement, type MoverState } from '@roomate/sim';
import { NET } from '@roomate/shared';
import { correct, pruneAcknowledged, replay } from './reconcile.ts';

const obstacles = buildObstacles(FLAT_3B);
const start: MoverState = { x: 2, z: 2.6, facing: 0, speed: 0 };

describe('pruneAcknowledged', () => {
  it('keeps only what the server has not applied', () => {
    const pending = [1, 2, 3, 4].map((seq) => ({ seq, x: 1, z: 0, run: false, dt: 0.1 }));
    expect(pruneAcknowledged(pending, 2).map((input) => input.seq)).toEqual([3, 4]);
  });
});

describe('replay', () => {
  it('reproduces exactly what the client predicted, because it is the same step', () => {
    const inputs = [1, 2, 3].map((seq) => ({ seq, x: 1, z: 0, run: false, dt: 0.1 }));
    let predicted = start;
    for (const input of inputs) {
      predicted = stepMovement(
        predicted,
        { x: input.x, z: input.z, run: input.run },
        input.dt,
        obstacles,
      );
    }
    const replayed = replay(start, inputs, obstacles);
    expect(replayed.x).toBeCloseTo(predicted.x, 10);
    expect(replayed.z).toBeCloseTo(predicted.z, 10);
  });
});

describe('correct', () => {
  it('leaves a millimetre difference alone', () => {
    const target = { ...start, x: start.x + 0.005 };
    const result = correct(start, target, 1 / 60);
    expect(result.state).toBe(start);
    expect(result.snapped).toBe(false);
  });

  it('eases a small difference instead of jumping', () => {
    const target = { ...start, x: start.x + 0.4 };
    const result = correct(start, target, 1 / 60);
    expect(result.snapped).toBe(false);
    expect(result.state.x).toBeGreaterThan(start.x);
    expect(result.state.x).toBeLessThan(target.x);
  });

  it('snaps only when the gap is hopeless', () => {
    const target = { ...start, x: start.x + NET.reconcileSnapMetres + 0.5 };
    const result = correct(start, target, 1 / 60);
    expect(result.snapped).toBe(true);
    expect(result.state.x).toBe(target.x);
  });

  it('keeps the player facing where their own stick points', () => {
    const target = { ...start, x: start.x + 0.4, facing: 3 };
    expect(correct(start, target, 1 / 60).state.facing).toBe(start.facing);
  });
});
