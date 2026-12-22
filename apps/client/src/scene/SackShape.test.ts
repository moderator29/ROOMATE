import { describe, expect, it } from 'vitest';
import { TOOL_LOOK } from '@roomate/content';
import { sackHang, sackSag, type SackHang } from './SackShape.tsx';

const { drop, clear, leastTall, mostLean } = TOOL_LOOK.sack;

describe('the bin bag in his paw', () => {
  it('never goes through the floor, however low the paw comes', () => {
    /* A walking paw comes down to about 0.38 of a metre-tall raccoon. */
    for (let paw = clear + drop * leastTall; paw < 0.8; paw += 0.01) {
      expect(paw - drop * sackSag(paw)).toBeGreaterThanOrEqual(clear - 1e-9);
    }
    expect(sackSag(0.8)).toBe(1);
  });

  it('swings a beat after the paw, hangs straight once it is still', () => {
    const hang: SackHang = { lean: 0, weightAt: null };
    expect(sackHang(hang, 0.1, 1 / 60).lean).toBe(0);
    expect(sackHang(hang, 0.2, 1 / 60).lean).toBeGreaterThan(0.05);
    expect(sackHang(hang, 5, 1 / 60).lean).toBeLessThanOrEqual(mostLean);
    for (let i = 0; i < 120; i += 1) sackHang(hang, 0.2, 1 / 60);
    expect(Math.abs(hang.lean)).toBeLessThan(0.001);
  });
});
