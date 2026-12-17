import { describe, expect, it } from 'vitest';
import { keyFov } from './keyFov.ts';

describe('a shot’s lens field', () => {
  it('is the page’s own when no key sets one', () => {
    expect(keyFov([{ t: 0 }, { t: 4 }], 2)).toBeNull();
    expect(keyFov(undefined, 2)).toBeNull();
  });

  it('holds before the first key and after the last', () => {
    const keys = [
      { t: 2, fov: 46 },
      { t: 6, fov: 72 },
    ];
    expect(keyFov(keys, 0)).toBe(46);
    expect(keyFov(keys, 9)).toBe(72);
  });

  it('eases between keys, and cuts when two keys sit a frame apart', () => {
    const keys = [
      { t: 0, fov: 40 },
      { t: 4, fov: 60 },
      { t: 4.05, fov: 72 },
    ];
    expect(keyFov(keys, 2)).toBeCloseTo(50, 5);
    expect(keyFov(keys, 1)).toBeLessThan(45);
    expect(keyFov(keys, 4.1)).toBe(72);
  });
});
