import { describe, expect, it } from 'vitest';
import { Box3 } from 'three';
import { SIGNAL_HARDWARE, STREETLIGHT } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { layoutRoads } from './layout.ts';
import { streetlightSpots } from './streetlights.ts';
import { trafficHeadPieces } from './signalHead.ts';

describe('the street at night', () => {
  it('has dark road between its lamps: no lit pool reaches the next one along its kerb', () => {
    const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
    const doors = MARKET_ROW_LAYOUT.buildings.map((b) => ({ x: b.entrance.x, z: b.entrance.z }));
    const lamps = streetlightSpots(roads, doors).filter((l) => l.classId === 'market');
    expect(lamps.length).toBeGreaterThan(4);
    const pool = STREETLIGHT.market.height * Math.tan(Math.acos(STREETLIGHT.coneCos));
    for (const lamp of lamps) {
      for (const other of lamps) {
        if (other === lamp) continue;
        const sameKerb = lamp.toRoad.x * other.toRoad.x + lamp.toRoad.z * other.toRoad.z > 0.9;
        const across =
          Math.abs(
            (lamp.foot.x - other.foot.x) * lamp.toRoad.x +
              (lamp.foot.z - other.foot.z) * lamp.toRoad.z,
          ) < 1;
        if (!sameKerb || !across) continue;
        const apart = Math.hypot(lamp.foot.x - other.foot.x, lamp.foot.z - other.foot.z);
        expect(pool * 2).toBeLessThan(apart + 0.01);
      }
    }
  });
});

describe('a traffic signal', () => {
  it('is a slim housing with hoods, not a slab: nothing on it is wider than the head', () => {
    const all = new Box3();
    for (const { geometry } of trafficHeadPieces()) {
      geometry.computeBoundingBox();
      if (geometry.boundingBox !== null) all.union(geometry.boundingBox);
    }
    expect(all.max.z - all.min.z).toBeLessThan(SIGNAL_HARDWARE.head.width + 0.04);
    /* The hoods stand out in front of the face, so it has a profile from the side. */
    expect(all.max.x).toBeGreaterThan(SIGNAL_HARDWARE.head.depth / 2 + 0.12);
  });
});
