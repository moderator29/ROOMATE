import { describe, expect, it } from 'vitest';
import { LANDSIDE } from '../buildings/landsidePlan.ts';
import { TRAIN, landsideTraffic } from './landsideTraffic.ts';

describe('the landside traffic', () => {
  it('is the same at the same moment', () => {
    expect(landsideTraffic(1234.5)).toEqual(landsideTraffic(1234.5));
  });

  it('keeps every road vehicle on the road', () => {
    for (const t of [0, 77, 400, 3000]) {
      for (const v of landsideTraffic(t)) {
        if (v.kind === 'monorail' || v.kind === 'train' || v.y > 0.1) continue;
        if (v.z > LANDSIDE.throughRoad[1]) continue;
        expect(v.x).toBeGreaterThanOrEqual(LANDSIDE.roadX[0]);
        expect(v.x).toBeLessThanOrEqual(LANDSIDE.roadX[1]);
      }
    }
  });

  it('moves the road without teleporting a car between frames', () => {
    const a = landsideTraffic(500).filter((v) => v.z < LANDSIDE.throughRoad[1] + 1 && v.y < 0.1);
    const b = landsideTraffic(500.05).filter((v) => v.z < LANDSIDE.throughRoad[1] + 1 && v.y < 0.1);
    a.forEach((v, i) => {
      const w = b[i];
      if (w === undefined) return;
      const jump = Math.abs(w.x - v.x);
      /* Wrapping from one end of the road to the other is the only long jump. */
      if (jump > 100) return;
      expect(jump).toBeLessThan(2);
    });
  });

  it('stands the train at the platform some of the time', () => {
    const stand = (LANDSIDE.platform.from + LANDSIDE.platform.to) / 2;
    let standing = 0;
    for (let t = 0; t < 600; t += 2) {
      const cars = landsideTraffic(t).filter((v) => v.kind === 'train');
      expect(cars).toHaveLength(TRAIN.cars);
      const mid = cars.reduce((sum, v) => sum + v.x, 0) / cars.length;
      if (Math.abs(mid - stand) < 1) standing += 1;
    }
    expect(standing).toBeGreaterThan(5);
  });

  it('stops some taxis at the kerb', () => {
    const kerb = LANDSIDE.kerbRoad[0] + 2;
    const at = (t: number): number[] =>
      landsideTraffic(t)
        .filter((v) => v.z === kerb)
        .map((v) => v.x);
    const before = at(900);
    const after = at(901);
    const still = before.filter((x, i) => Math.abs((after[i] ?? 0) - x) < 0.01).length;
    expect(still).toBeGreaterThan(0);
  });
});
