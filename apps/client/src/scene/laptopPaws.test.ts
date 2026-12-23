import { describe, expect, it } from 'vitest';
import { Object3D, Vector3 } from 'three';
import { LAPTOP } from '@roomate/content';
import { layOnKeys, tapAt } from './laptopPaws.ts';
import type { Arm } from './pawGrip.ts';

const AHEAD = new Vector3(0, 0, 1);

/** Two arms of `lengthM`, hanging from shoulders 0.4 up; left is towards +X for somebody facing +Z. */
function arms(lengthM: number): Arm[] {
  const body = new Object3D();
  return [0.1, -0.1].map((x) => {
    const [upper, fore, hand] = [new Object3D(), new Object3D(), new Object3D()];
    upper.position.set(x, 0.4, 0);
    fore.position.set(0, -lengthM / 2, 0.01);
    hand.position.set(0, -lengthM / 2, 0.01);
    body.add(upper);
    upper.add(fore);
    fore.add(hand);
    body.updateMatrixWorld(true);
    return { upper, fore, hand };
  });
}

const keysAt = (aheadM: number) => ({ at: new Vector3(0, 0.2, aheadM), depth: 0.26, typed: false });

describe('paws on a laptop', () => {
  it('come down side by side on its near edge, over the table', () => {
    const both = arms(0.5);
    expect(layOnKeys(both, AHEAD, keysAt(0.36), 1, 0, 1)).toBeLessThan(0);
    const [left, right] = both.map(({ hand }) => hand.getWorldPosition(new Vector3()));
    expect(left?.x).toBeCloseTo(LAPTOP.wrists.outM, 3);
    expect(right?.x).toBeCloseTo(-LAPTOP.wrists.outM, 3);
    for (const wrist of [left, right]) {
      expect(wrist?.y).toBeCloseTo(0.2 + LAPTOP.wrists.overM, 3);
      expect(wrist?.z).toBeCloseTo(0.36 - LAPTOP.wrists.backShare * 0.26, 3);
    }
  });

  it('say how far short they are, so he leans in', () => {
    expect(layOnKeys(arms(0.3), AHEAD, keysAt(0.6), 1, 0, 1)).toBeGreaterThan(0.1);
  });

  it('type one after the other, then lie still while he reads', () => {
    const { typesFor, readsFor } = LAPTOP.taps;
    const frames = Array.from({ length: 90 }, (_, i) => (i / 90) * typesFor);
    expect(frames.some((t) => tapAt(t, 0) > 0.9)).toBe(true);
    expect(frames.some((t) => tapAt(t, 1) > 0.9)).toBe(true);
    for (const t of frames) expect(Math.min(tapAt(t, 0), tapAt(t, 1))).toBeCloseTo(0, 6);
    for (const paw of [0, 1] as const) expect(tapAt(typesFor + readsFor / 2, paw)).toBe(0);
  });
});
