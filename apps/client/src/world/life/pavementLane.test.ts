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

/** The market hall's stalls, most of them. It only ever comes down. */
const TOO_NARROW = 23;

describe('the clear lane', () => {
  it('is open along all but the known metres of every pavement', () => {
    expect(slices.length).toBeGreaterThan(1000);
    const shut = slices.filter((s) => clearWidth(s, [], things, blocks) < PAVEMENT_ROOM.laneM);
    expect(shut.length).toBeLessThanOrEqual(TOO_NARROW);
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
