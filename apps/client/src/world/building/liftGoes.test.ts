/**
 * Every way between two places works: a lift has the floor its door leads to
 * on its plate and lets him press it, and whoever goes somewhere can come back.
 */

import { describe, expect, it } from 'vitest';
import { PORTALS, interiorAt } from '@roomate/content';
import { liftRows } from './liftCar.ts';

const open = PORTALS.filter(({ to }) => to !== null);

/** Ways with no way back, each with its reason. This list may only shrink. */
const ONE_WAY: Readonly<Record<string, string>> = {};

describe('every way in the city', () => {
  it('by lift has its floor on the plate, and the floor can be pressed', () => {
    const dead = open
      .filter(({ kind }) => kind === 'lift')
      .filter(({ from, to, objectId }) => {
        /* As he stands before it: only this lift's own rides are in reach. */
        const here = PORTALS.filter((one) => one.from === from && one.objectId === objectId);
        return !liftRows(from, here).some((row) => row.state === 'open' && row.portal?.to === to);
      })
      .map(({ id }) => id);
    expect(dead).toEqual([]);
  });

  it('leads somewhere, off something that is there', () => {
    const lost = open
      .filter(({ from, objectId }) => {
        const room = interiorAt(from);
        return room !== null && !room.objects.some(({ id }) => id === objectId);
      })
      .map(({ id }) => id);
    expect(lost).toEqual([]);
  });

  it('has a way back, or is named as one way', () => {
    const noReturn = open
      .filter(({ from, to }) => !open.some((back) => back.from === to && back.to === from))
      .map(({ id }) => id);
    expect(noReturn).toEqual(Object.keys(ONE_WAY));
  });
});
