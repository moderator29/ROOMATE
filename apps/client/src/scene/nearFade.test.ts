import { describe, expect, it } from 'vitest';
import { NEAR_FADE } from '@roomate/content';
import { nearFadeAt } from './nearFade.ts';

describe('the near-camera fade', () => {
  it('draws nothing of a raccoon standing on the lens', () => {
    expect(nearFadeAt(0)).toBe(0);
    expect(nearFadeAt(NEAR_FADE.goneBy)).toBe(0);
  });

  it('leaves the room whole', () => {
    expect(nearFadeAt(NEAR_FADE.solidBy)).toBe(1);
    // The camera plays seven metres back: the player is never faded.
    expect(nearFadeAt(7)).toBe(1);
  });

  it('thins out across the zone rather than switching', () => {
    const middle = (NEAR_FADE.goneBy + NEAR_FADE.solidBy) / 2;
    expect(nearFadeAt(middle)).toBeCloseTo(0.5, 5);
  });
});
