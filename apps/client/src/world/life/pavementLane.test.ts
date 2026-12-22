/**
 * The clear lane along Market Row's pavements, with nobody out: what the
 * street itself leaves. People are added when they answer to the same limits.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW_MARKET, PAVEMENT_ROOM, RACCOON_WIDTH_M } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { crowdGroundFor } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { districtDoors } from '../road/doors.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { streetPieces } from '../road/furnish.ts';
import { clearWidth, pavementSlices } from './pavementLane.testkit.ts';

const roads = districtRoads(MARKET_ROW_LAYOUT);
const { blocks = [] } = crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET);
const things = streetPieces(roads, districtDoors(MARKET_ROW_LAYOUT)).map(({ at }) => ({
  ...at,
  radius: 0.25,
}));
const slices = pavementSlices(MARKET_ROW_LAYOUT, roads);

/** The shops' counters are the blocks people walk round; the rest are the hall's stalls and the parked cars. */
const counters = blocks.filter((block) => block.approach !== undefined);
const others = blocks.filter((block) => block.approach === undefined);
const shutBy = (what: typeof blocks): number =>
  slices.filter((s) => clearWidth(s, [], things, what) < PAVEMENT_ROOM.laneM).length;

/** Metres too narrow. The hall's stalls, most of them, and what the shops' counters add. They only ever come down. */
const TOO_NARROW = { street: 23, counters: 15 };

describe('the clear lane', () => {
  it('is open along all but the known metres of every pavement', () => {
    expect(slices.length).toBeGreaterThan(1000);
    expect(counters.length).toBeGreaterThan(3);
    const street = shutBy(others);
    expect(street).toBeLessThanOrEqual(TOO_NARROW.street);
    expect(shutBy(blocks) - street).toBeLessThanOrEqual(TOO_NARROW.counters);
  });

  it('is narrower by whoever stands in it, and not by whoever walks', () => {
    const [slice] = slices.filter((s) => clearWidth(s, [], things, blocks) > 2.2);
    if (slice === undefined) throw new Error('no open pavement');
    const before = clearWidth(slice, [], things, blocks);
    const at = {
      x: slice.x + slice.in.x * (slice.deep - RACCOON_WIDTH_M / 2),
      z: slice.z + slice.in.z * (slice.deep - RACCOON_WIDTH_M / 2),
    };
    const body = (speed: number): CrowdPerson => ({ ...at, speed }) as unknown as CrowdPerson;
    expect(clearWidth(slice, [body(0)], things, blocks)).toBeLessThan(before - 0.5);
    expect(clearWidth(slice, [body(1.2)], things, blocks)).toBe(before);
  });
});
