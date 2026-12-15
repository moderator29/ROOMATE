/**
 * The street's footsteps, as far as a test without a speaker can go.
 *
 * It cannot prove a sound was heard — nothing in this container has an
 * audio device — so what it proves is the mapping: that a step on the
 * paving outside a door, a step in the middle of the carriageway and a
 * step past the edge of the district all answer with *different* samples,
 * and that none of them is the flat's `board` by accident, which is what
 * the apartment's own reader returned for every point on the Row.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, SQUARE_GROUND } from '@roomate/content';
import { generateDistrict } from '@roomate/world';
import { streetSurfaceOf } from './streetSurface.ts';

const layout = generateDistrict(MARKET_ROW);
const underfoot = streetSurfaceOf(layout);

describe('what a raccoon is walking on out of doors', () => {
  it('sounds like paving on the pavement and like tarmac in the road', () => {
    const door = layout.buildings[0]?.entrance;
    expect(door).toBeDefined();
    if (door === undefined) return;
    expect(underfoot(door.x, door.z)).toBe('paving');

    const street = layout.streets[0];
    expect(street).toBeDefined();
    if (street === undefined) return;
    const alongX = street.axis === 'x';
    const x = alongX ? (street.from.x + street.to.x) / 2 : street.from.x;
    const z = alongX ? street.from.z : (street.from.z + street.to.z) / 2;
    expect(underfoot(x, z)).toBe('tarmac');
  });

  it('is softer off the end of the district', () => {
    expect(underfoot(layout.bounds.minX - 60, 0)).toBe('grass');
  });

  it("sounds like grass on Fairlight Square's lawn and paving on its path", () => {
    const square = layout.square;
    expect(square).not.toBeNull();
    if (square === null) return;
    const cx = square.x + square.width / 2;
    const cz = square.z + square.depth / 2;
    const lawn = SQUARE_GROUND.lawns[0];
    expect(underfoot(cx + lawn.x, cz + lawn.z)).toBe('grass');
    expect(underfoot(cx + SQUARE_GROUND.apron.x, cz + SQUARE_GROUND.apron.z)).not.toBe('grass');
  });

  it('never answers the same way for paving and for road', () => {
    const door = layout.buildings[0]?.entrance;
    const street = layout.streets[0];
    if (door === undefined || street === undefined) return;
    const alongX = street.axis === 'x';
    const x = alongX ? (street.from.x + street.to.x) / 2 : street.from.x;
    const z = alongX ? street.from.z : (street.from.z + street.to.z) / 2;
    expect(underfoot(door.x, door.z)).not.toBe(underfoot(x, z));
  });
});
