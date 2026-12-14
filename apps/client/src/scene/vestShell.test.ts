/**
 * The vest is a garment, not a tube (coordinator's review, 14 December): it
 * opens at the front, is cut away under the arms, narrows to the shoulders
 * and has an inside. The old tabard was a closed cylinder and fails each of
 * these.
 */

import { describe, expect, it } from 'vitest';
import { Box3 } from 'three';
import { clothAt, vestShell, type ShellSpec } from './vestShell.ts';

const SPEC: ShellSpec = {
  rx: 0.3,
  rz: 0.3,
  top: 0.2,
  bottom: -0.25,
  hemFlare: 1.05,
  shoulderTaper: 0.8,
  gapHem: 0.06,
  gapNeck: 0.42,
  armholeFrom: 0.55,
  armholeHalf: 0.34,
};

describe('the vest shell', () => {
  it('opens in a V at the front: narrow at the hem, wide at the neck', () => {
    expect(clothAt(SPEC, 0.1, 0.2)).toBe(true);
    expect(clothAt(SPEC, 0.95, 0.2)).toBe(false);
    expect(clothAt(SPEC, 0.1, 0)).toBe(false);
  });

  it('is cut away under both arms near the top, and whole lower down', () => {
    expect(clothAt(SPEC, 0.9, Math.PI / 2)).toBe(false);
    expect(clothAt(SPEC, 0.9, -Math.PI / 2)).toBe(false);
    expect(clothAt(SPEC, 0.2, Math.PI / 2)).toBe(true);
  });

  it('is closed at the back all the way up', () => {
    for (const v of [0.1, 0.5, 0.9]) expect(clothAt(SPEC, v, Math.PI)).toBe(true);
  });

  it('narrows to the shoulders and flares a little at the hem', () => {
    const box = (from: number, to: number): Box3 => {
      const shell = vestShell(SPEC, from, to);
      shell.computeBoundingBox();
      return shell.boundingBox ?? new Box3();
    };
    const top = box(0.9, 1);
    const hem = box(0, 0.1);
    expect(top.max.x - top.min.x).toBeLessThan(hem.max.x - hem.min.x);
    expect(hem.max.x).toBeGreaterThan(SPEC.rx);
  });

  it('has an inside face as well as an outside one', () => {
    const one = vestShell(SPEC).getIndex()?.count ?? 0;
    const two = vestShell(SPEC, 0, 1, 0, 0.008).getIndex()?.count ?? 0;
    expect(two).toBe(one * 2);
  });
});
