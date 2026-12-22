import { describe, expect, it } from 'vitest';
import { CROWD_LOD } from '@roomate/content';
import { chooseNear, mayBeNear } from './nearTier.ts';

const bands = {
  radius: CROWD_LOD.nearRadiusMetres,
  release: CROWD_LOD.nearReleaseMetres,
  swapMargin: CROWD_LOD.nearSwapMarginMetres,
  close: CROWD_LOD.farFromLens.leaveM,
  closeMargin: CROWD_LOD.nearSwapCloseMetres,
};

describe('the near tier', () => {
  it('gives the full models to the people nearest the camera', () => {
    const seen = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, d: 30 - i }));
    const got = chooseNear([null, null, null], seen, bands);
    expect(new Set(got)).toEqual(new Set(['p29', 'p28', 'p27']));
  });

  it('takes a slot from a far holder for somebody beside the lens', () => {
    const held = ['a', 'b'];
    const seen = [
      { id: 'a', d: 21 },
      { id: 'b', d: 4 },
      { id: 'c', d: 2 },
    ];
    expect(chooseNear(held, seen, bands)).toEqual(['c', 'b']);
  });

  it('keeps a holder against somebody only a little closer, so nobody flickers', () => {
    const held = ['a'];
    const seen = [
      { id: 'a', d: 10 },
      { id: 'b', d: 10 - bands.swapMargin / 2 },
    ];
    expect(chooseNear(held, seen, bands)).toEqual(['a']);
  });

  /* Market Row, 22 December: eight full models out, and the ninth person beside the lens in shards. */
  it('gives the one beside the lens a full model when every one is taken a little further off', () => {
    const held = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const seen = [
      { id: 'near', d: bands.close - 0.2 },
      ...held.map((id, i) => ({ id, d: bands.close + 0.1 + i * 0.1 })),
    ];
    const got = chooseNear(held, seen, bands);
    expect(got).toContain('near');
    /* It came from the furthest, who can still be drawn as the far copy. */
    expect(got).not.toContain('h');
    expect(got).toHaveLength(8);
  });

  it('leaves nobody out who is nearer than somebody holding one', () => {
    const held = ['a', 'b'];
    const seen = [
      { id: 'a', d: 3 },
      { id: 'b', d: 5 },
      { id: 'near', d: 2 },
    ];
    expect(chooseNear(held, seen, bands)).toEqual(['a', 'near']);
  });

  it('lets go past the release distance and never takes anyone beyond the radius', () => {
    const held = ['a'];
    const seen = [
      { id: 'a', d: bands.release + 1 },
      { id: 'b', d: bands.radius + 1 },
    ];
    expect(chooseNear(held, seen, bands)).toEqual([null]);
  });
});

describe('who may have a full model', () => {
  it('is anybody on his own floor, however far', () => {
    expect(mayBeNear(true, 21, 8)).toBe(true);
  });

  it('is nobody on another floor, but for one so close that no far copy may be drawn', () => {
    expect(mayBeNear(false, 10.5, 8)).toBe(false);
    expect(mayBeNear(false, 5, 8)).toBe(true);
  });
});
