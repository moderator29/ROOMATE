import { describe, expect, it } from 'vitest';
import { headRoom } from '@roomate/content';
import { keepApart, stepAside, type StagedBody } from './keepApart.js';

const head = headRoom('boss', 'listen', false);
const at = (id: string, x: number, z: number, held = false): StagedBody => ({
  id,
  x,
  z,
  facing: 0,
  head,
  held,
});
/** Two standing side by side need both trunks, or both heads. */
const APART = head.radiusM * 2;

describe('room made for a body in a scene', () => {
  it('parts two put on the same mark, before the first frame', () => {
    const plan = keepApart(0, 2, () => [at('a', 0, 0), at('b', 0.1, 0)]);
    const gap = 0.1 + stepAside(plan, 'b', 0).x - stepAside(plan, 'a', 0).x;
    expect(gap).toBeGreaterThanOrEqual(APART - 0.01);
  });

  it('leaves alone everybody who is clear', () => {
    const plan = keepApart(0, 2, () => [at('a', 0, 0), at('b', 1.2, 0)]);
    expect(stepAside(plan, 'a', 1)).toEqual({ x: 0, z: 0 });
  });

  it('never moves the one on a seat', () => {
    const plan = keepApart(0, 2, () => [at('sat', 0, 0, true), at('b', 0.3, 0)]);
    expect(stepAside(plan, 'sat', 1)).toEqual({ x: 0, z: 0 });
    expect(0.3 + stepAside(plan, 'b', 1).x).toBeGreaterThanOrEqual(APART - 0.01);
  });

  it('walks one round another, smoothly, and back to his own path', () => {
    const walker = (t: number): number => -2 + t * 1.2;
    const plan = keepApart(0, 6, (t) => [at('a', walker(t), 0.05), at('b', 0, 0)]);
    let was = stepAside(plan, 'a', 0);
    for (let t = 0.05; t <= 6; t += 0.05) {
      const a = stepAside(plan, 'a', t);
      const b = stepAside(plan, 'b', t);
      const gap = Math.hypot(walker(t) + a.x - b.x, 0.05 + a.z - b.z);
      expect(gap).toBeGreaterThanOrEqual(APART - 0.03);
      expect(Math.hypot(a.x - was.x, a.z - was.z)).toBeLessThan(0.2);
      was = a;
    }
    expect(Math.hypot(was.x, was.z)).toBeLessThan(0.02);
  });

  it('steps nobody into a wall: the other one goes', () => {
    const plan = keepApart(
      0,
      2,
      () => [at('a', 0, 0), at('b', 0.3, 0)],
      (x) => x >= 0,
    );
    expect(stepAside(plan, 'a', 1).x).toBeGreaterThanOrEqual(0);
    const gap = 0.3 + stepAside(plan, 'b', 1).x - stepAside(plan, 'a', 1).x;
    expect(gap).toBeGreaterThanOrEqual(APART - 0.01);
  });

  it('does not know what is coming: a longer scene starts the same', () => {
    const scene = (t: number): StagedBody[] => [at('a', t * 0.4, 0), at('b', 0.7, 0)];
    const short = keepApart(0, 2, scene);
    const long = keepApart(0, 5, scene);
    for (let t = 0; t <= 1.8; t += 0.1)
      expect(stepAside(short, 'b', t)).toEqual(stepAside(long, 'b', t));
  });
});
