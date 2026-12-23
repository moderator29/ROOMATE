import { describe, expect, it } from 'vitest';
import { CARRIAGE_DETAIL, RIVERSIDE_CENTRAL, TRAIN_RIDE } from '@roomate/content';
import { carsInBand, distanceToCar } from './carriageDetail.ts';
import { buildCarriageKit } from './carriageKit.ts';

const T = RIVERSIDE_CENTRAL.train;
const CENTRES = [0, -(T.carLength + T.gap), -2 * (T.carLength + T.gap), -3 * (T.carLength + T.gap)];
const ALL = CENTRES.map(() => true);

describe('carriage detail bands', () => {
  it('measures zero for a rider inside a car and grows with the gap', () => {
    expect(distanceToCar(0, { x: 3, y: 1.5, z: 0.4 })).toBe(0);
    expect(distanceToCar(0, { x: T.carLength / 2 + 5, y: 1.5, z: 0 })).toBeCloseTo(5);
    expect(distanceToCar(0, { x: 0, y: 1.5, z: T.carWidth / 2 + 12 })).toBeCloseTo(12);
  });

  it('gives a rider the full kit in their own car and plain seats far down the train', () => {
    const bands = carsInBand(CENTRES, { x: 0, y: 1.5, z: 0 }, ALL, CARRIAGE_DETAIL.high);
    expect(bands.near).toContain(0);
    expect(bands.far).not.toContain(0);
    expect(bands.outside).toEqual([0, 1, 2, 3]);
    expect(bands.near.length).toBeLessThan(CENTRES.length);
  });

  it('never draws both seat sets for one car, nor an inside without its outside', () => {
    for (const tier of ['low', 'mid', 'high'] as const) {
      for (let x = -80; x <= 40; x += 7) {
        for (const z of [0, 6, 18, 40]) {
          const bands = carsInBand(CENTRES, { x, y: 1.6, z }, ALL, CARRIAGE_DETAIL[tier]);
          for (const car of bands.near) expect(bands.far).not.toContain(car);
          for (const car of [...bands.near, ...bands.far]) expect(bands.inside).toContain(car);
          for (const car of bands.inside) expect(bands.outside).toContain(car);
        }
      }
    }
  });

  it('draws nothing for a car out of view', () => {
    const bands = carsInBand(
      CENTRES,
      { x: 0, y: 1.5, z: 0 },
      [false, true, false, false],
      CARRIAGE_DETAIL.high,
    );
    expect(bands.outside).toEqual([1]);
    expect(bands.near).not.toContain(0);
  });

  it('keeps a car across the station far cheaper than a rider’s', () => {
    const built = buildCarriageKit(12);
    const triangles = (band: 'far' | 'near'): number => {
      let n = 0;
      for (const list of built.bands.get(band)?.values() ?? []) {
        for (const g of list) n += (g.index?.count ?? g.getAttribute('position').count) / 3;
      }
      return n;
    };
    expect(triangles('far')).toBeLessThan(triangles('near') / 5);
  });

  it('keeps two cars whole and the rest plain, however far off the train is', () => {
    const at = (x: number): ReturnType<typeof carsInBand> =>
      carsInBand(CENTRES, { x, y: 1.5, z: 6 }, ALL, CARRIAGE_DETAIL.mid, TRAIN_RIDE.wholeCars);
    for (const x of [-110, -40, -20, 0, 30, 110]) {
      expect(at(x).near).toEqual([0, 1]);
      expect(at(x).far).toEqual([2, 3]);
      expect(at(x).inside).toEqual([0, 1, 2, 3]);
    }
  });

  it('reaches less far on a weaker tier', () => {
    expect(CARRIAGE_DETAIL.low.coarseM).toBeLessThan(CARRIAGE_DETAIL.high.coarseM);
    expect(CARRIAGE_DETAIL.low.fineM).toBeLessThan(CARRIAGE_DETAIL.high.fineM);
  });
});
