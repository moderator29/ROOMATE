/**
 * The stretch limits on work kit.
 *
 * Two shapes Lane 7 left wrong and Lane 22 fixed: a belt measured through
 * the thighs came back narrow and deep, and was drawn as a brown oval
 * sticking out fore and aft; a boot over a wide shoe was stretched to two
 * and a quarter times its width. Each case is a measurement the real models
 * returned.
 */

import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { GARMENT_FIT } from '@roomate/content';
import { kitStretch } from './kitStretch.ts';

const K = GARMENT_FIT.kit;

describe('kit stretch', () => {
  it('keeps a belt round, at the larger of across and deep', () => {
    /* The Bill-Payer: 0.2 m across, 0.45 m deep, measured through the thighs. */
    const scale = kitStretch('waist', [0.2, 0.3, 0.45], new Vector3());
    expect(scale.x).toBeCloseTo(scale.z);
    expect(scale.x).toBeCloseTo(0.45 / K.waist.depth);
  });

  it('never makes a boot wider than its length allows, nor a slab', () => {
    /* The Gym Bro's right trainer: wide, short and tall. */
    const scale = kitStretch('foot-right', [0.27, 0.14, 0.3], new Vector3());
    expect(scale.x).toBe(scale.z);
    expect(scale.x).toBeLessThanOrEqual(1.3);
    expect(scale.y).toBe(scale.x);
  });

  it('still lets a small paw shrink a boot, a little', () => {
    const scale = kitStretch('foot-left', [0.08, 0.06, 0.12], new Vector3());
    expect(scale.x).toBeGreaterThanOrEqual(0.85);
  });

  it('stretches a tabard to the trunk it finds', () => {
    const across = GARMENT_FIT.body.halfWidth * 2 * 1.2;
    const scale = kitStretch(
      'trunk',
      [across, GARMENT_FIT.body.halfHeight * 2, 0.5],
      new Vector3(),
    );
    expect(scale.x).toBeCloseTo(1.2);
    expect(scale.y).toBeCloseTo(1);
  });
});
