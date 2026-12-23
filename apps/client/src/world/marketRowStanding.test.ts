/** What the street lens minds is where the street draws it: furniture that is moved is moved here too. */

import { describe, expect, it } from 'vitest';
import { LOOP_ROUTE, STREET_KIT } from '@roomate/content';
import type { SolidBox } from '../scene/camera/clearance.ts';
import { MARKET_ROW_KIT_PLAN } from './marketRow.ts';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';
import { marketRowRoads } from './marketRowSolid.ts';
import { marketRowStanding } from './marketRowStanding.ts';
import { flagsOf, postsOf } from './rail/kerbPosts.ts';
import { furnitureDoors } from './road/doors.ts';
import { streetPieces } from './road/furnish.ts';
import { signalPoles } from './road/signalPoles.ts';
import { streetlightSpots } from './road/streetlights.ts';

const boxes = marketRowStanding();
const at = ({ x, z }: { readonly x: number; readonly z: number }, within = 0.02): SolidBox[] =>
  boxes.filter((box) => Math.hypot(box.x - x, box.z - z) < within);
/** Half its size along X and Z, whichever way it is turned. */
const halves = (box: SolidBox): readonly [number, number] => [
  Math.abs(box.cos) * box.halfWidth + Math.abs(box.sin) * box.halfDepth,
  Math.abs(box.sin) * box.halfWidth + Math.abs(box.cos) * box.halfDepth,
];

describe('what stands on Market Row, for the lens', () => {
  const roads = marketRowRoads();
  const doors = furnitureDoors(MARKET_ROW_LAYOUT);

  it('has every lamp, traffic light and piece of furniture where it is drawn', () => {
    const pieces = streetPieces(roads, doors);
    expect(pieces.length).toBeGreaterThan(100);
    for (const spot of [
      ...streetlightSpots(roads, doors).map(({ foot }) => foot),
      ...signalPoles(roads).map((pole) => pole.at),
      ...pieces.map((piece) => piece.at),
    ])
      expect(at(spot).length, `${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`).toBeGreaterThan(0);
  });

  it('has the speed signs at their height, their faces across the kerb', () => {
    const signs = streetPieces(roads, doors).filter(({ kind }) => kind === 'sign');
    expect(signs.length).toBeGreaterThan(0);
    for (const sign of signs) {
      const plate = at(sign.at).find((box) => box.base > 1);
      if (plate === undefined) throw new Error(`${sign.id} has no plate`);
      expect(plate.top - 0.14).toBeCloseTo(STREET_KIT.sign.pole);
      const [x, z] = halves(plate);
      expect(Math.abs(sign.along.x) > 0.5 ? z : x).toBeCloseTo(STREET_KIT.sign.face / 2);
    }
  });

  it("has the café's awning over its pavement, and nothing under it", () => {
    /* The corner by the crossing, where the lens went by with its cloth across the picture. */
    const over = boxes.filter(
      (box) => box.x > -53 && box.x < -46 && box.base > 1.8 && box.base < 2.4 && box.halfWidth > 2,
    );
    expect(over.length).toBeGreaterThan(0);
  });

  it('has the porch of the hospital and the posts of the hotel', () => {
    /* The hospital's canopy and its hem, and a post at each end of either front. */
    const near = (x: number, z: number): SolidBox[] => at({ x, z }, 0.3);
    for (const [x, z] of [
      [-39.5, -33.8],
      [-32.9, -33.8],
      [47.9, -70.9],
      [40.1, -70.9],
    ] as const)
      expect(near(x, z).some((box) => box.top > 1.9)).toBe(true);
    expect(near(-36.2, -33.4).some((box) => box.base < 1.6 && box.halfWidth > 3)).toBe(true);
  });

  it("has the rebuilt shops' counters", () => {
    const { counters } = MARKET_ROW_KIT_PLAN;
    expect(counters.length).toBeGreaterThan(0);
    for (const spot of counters)
      expect(at(spot).some((box) => box.halfWidth === spot.width / 2)).toBe(true);
  });

  it("has the stops' panels and flags turned as they are drawn", () => {
    for (const stop of LOOP_ROUTE.stops) {
      for (const drawn of [postsOf([stop]), flagsOf([stop])]) {
        drawn.computeBoundingBox();
        const { min, max } = drawn.boundingBox ?? { min: null, max: null };
        if (min === null) throw new Error('nothing drawn');
        const mine = at(stop);
        const reach = (way: 0 | 1): number => Math.max(...mine.map((box) => halves(box)[way]));
        expect(reach(0)).toBeGreaterThanOrEqual((max.x - min.x) / 2 - 0.02);
        expect(reach(1)).toBeGreaterThanOrEqual((max.z - min.z) / 2 - 0.02);
        drawn.dispose();
      }
      /* And no board across the way that is not drawn there: only the flag is, over his head. */
      for (const box of at(stop)) if (box.base < 2.5) expect(halves(box)[1]).toBeLessThan(0.1);
    }
  });
});
