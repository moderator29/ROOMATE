import { describe, expect, it } from 'vitest';
import { BUILD_RANGE, DEFAULT_BUILD } from '@roomate/content';
import { buildScale } from './CharacterRig.tsx';

describe('buildScale', () => {
  it('leaves a standard raccoon exactly as the model was made', () => {
    expect(buildScale(DEFAULT_BUILD)).toEqual([1, 1, 1]);
    expect(buildScale()).toEqual([1, 1, 1]);
  });

  it('puts height on Y and girth on both X and Z', () => {
    const [x, y, z] = buildScale({ height: 1.02, girth: 0.95 });
    expect(y).toBeCloseTo(1.02, 6);
    expect(x).toBeCloseTo(0.95, 6);
    expect(z).toBeCloseTo(0.95, 6);
  });

  it('clamps anything a stored profile or a slider could hand it', () => {
    expect(buildScale({ height: 9, girth: -4 })).toEqual([
      BUILD_RANGE.girth.min,
      BUILD_RANGE.height.max,
      BUILD_RANGE.girth.min,
    ]);
  });
});
