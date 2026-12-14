import { describe, expect, it } from 'vitest';
import { FLAT_3B, HOME_UNIT } from '@roomate/content';
import { objectPoint } from './objectPoint.ts';

describe('where an object sounds from', () => {
  it('finds a flat object at its place on the plan', () => {
    const fridge = FLAT_3B.objects.find((object) => object.kind === 'fridge');
    expect(fridge).toBeDefined();
    if (!fridge) return;
    expect(objectPoint(HOME_UNIT, fridge.id)).toEqual({ x: fridge.x, y: 1, z: fridge.z });
  });

  it('answers nothing for an object that is not there', () => {
    expect(objectPoint(HOME_UNIT, 'no-such-thing')).toBeNull();
  });
});
