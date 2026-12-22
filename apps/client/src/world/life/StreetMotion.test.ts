import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { STREET_MOTION } from '@roomate/content';
import { MARKET_ROW_MARKET } from '@roomate/content';
import { MARKET_ROW_BANNERS, MARKET_ROW_KIT_LAYOUT } from '../marketRow.ts';
import { marketStallInstances } from '../MarketStalls.tsx';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { streetlightSpots } from '../road/streetlights.ts';
import { wearsBanners } from '../city/bannerPlan.ts';
import { bannersFor, stallVents, steamFor } from './StreetMotion.tsx';

const B = STREET_MOTION.banner;

describe('street motion', () => {
  const lamps = streetlightSpots(layoutRoads(districtRoadNetwork(MARKET_ROW_KIT_LAYOUT)));
  const stalls = stallVents(
    MARKET_ROW_KIT_LAYOUT,
    marketStallInstances(MARKET_ROW_KIT_LAYOUT, MARKET_ROW_MARKET),
  );

  it('never hangs plain cloth through a printed banner on the same column', () => {
    const printed = MARKET_ROW_BANNERS.faces.filter((face) => face.format === 'pole');
    const at = new Vector3();
    for (const matrix of bannersFor(lamps).matrices) {
      at.setFromMatrixPosition(matrix);
      for (const face of printed)
        expect(Math.hypot(at.x - face.x, at.z - face.z)).toBeGreaterThan(B.width);
    }
  });

  it('hangs a banner on every other bare streetlight, beside its column, under its arm', () => {
    const banners = bannersFor(lamps);
    expect(lamps.length).toBeGreaterThan(0);
    const bare = lamps.filter(({ id }, i) => i % B.everyLamp === 0 && !wearsBanners(id));
    expect(bare.length).toBeGreaterThan(10);
    expect(banners.matrices.length).toBe(bare.length);
    const at = new Vector3();
    const out = new Vector3();
    banners.matrices.forEach((matrix, i) => {
      const lamp = bare[i];
      if (lamp === undefined) throw new Error('a banner without a streetlight');
      at.setFromMatrixPosition(matrix);
      /* Its centre is half a cloth out from the column, towards the road. */
      expect(Math.hypot(at.x - lamp.foot.x, at.z - lamp.foot.z)).toBeCloseTo(
        B.gapM + B.width / 2,
        5,
      );
      out.set(1, 0, 0).transformDirection(matrix);
      expect(out.x * lamp.toRoad.x + out.z * lamp.toRoad.z).toBeCloseTo(1, 5);
      expect(at.y + B.height / 2).toBeLessThan(lamp.height);
      expect(at.y - B.height / 2).toBeGreaterThan(2.4);
    });
    expect(banners.tints?.length).toBe(banners.matrices.length * 3);
  });

  it('puts steam over some stalls, never all, the same every load', () => {
    const steam = steamFor(stalls);
    expect(stalls.length).toBeGreaterThan(0);
    expect(steam.matrices.length % STREET_MOTION.steam.puffs).toBe(0);
    expect(steam.matrices.length).toBeGreaterThan(0);
    expect(steam.matrices.length / STREET_MOTION.steam.puffs).toBeLessThan(stalls.length);
    expect(steamFor(stalls).phases).toEqual(steam.phases);
  });
});
