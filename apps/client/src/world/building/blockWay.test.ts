import { NUMBER_14_BLOCK, HOME_UNIT } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { wayToFloor } from './blockWay.ts';

const open = NUMBER_14_BLOCK.flatMap(({ landing }) => (landing === null ? [] : [landing]));

describe('the way to a floor of the block', () => {
  it('goes out of the flat to the landing, and to the lift for any other floor', () => {
    const ways = open.map((landing) => wayToFloor(HOME_UNIT, landing));
    expect(ways.every((way) => way !== null)).toBe(true);
    expect(ways.filter((way) => way?.direct === true)).toHaveLength(1);
  });

  it('is one ride between any two landings, and nothing at all to the one he is on', () => {
    for (const here of open)
      for (const there of open) {
        const way = wayToFloor(here, there);
        if (here === there) expect(way).toBeNull();
        else expect(way?.portal.to, `${here} to ${there}`).toBeTruthy();
      }
  });

  it('has no way to a floor that does not open', () => {
    expect(wayToFloor(HOME_UNIT, null)).toBeNull();
  });
});
