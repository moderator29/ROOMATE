import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { vehicleKind, VEHICLE_LOOK } from '@roomate/content';
import { VehicleFleet } from '../fleet.ts';
import { carWheel, spokedWheel } from './wheel.ts';

const triangles = (g: BufferGeometry): number => (g.index?.count ?? 0) / 3;
const size = (g: BufferGeometry): readonly number[] => {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox ?? { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };
  return [max.x - min.x, max.y - min.y, max.z - min.z];
};

describe('a wheel across the road', () => {
  it('costs a third of the one beside him, or less', () => {
    expect(triangles(carWheel('mid'))).toBeLessThan(triangles(carWheel('near')) / 3);
    /* Eighteen cars' wheels are in one view of the Row. */
    expect(triangles(carWheel('far'))).toBeLessThan(120);
    expect(triangles(spokedWheel('far'))).toBeLessThan(triangles(spokedWheel()) / 3);
  });

  it('is as big round and as wide', () => {
    for (const [plain, built] of [
      [carWheel('mid'), carWheel('near')],
      [carWheel('far'), carWheel('near')],
      [spokedWheel('far'), spokedWheel()],
    ] as const) {
      const [, high = 0, long = 0] = size(plain);
      const [, builtHigh = 0, builtLong = 0] = size(built);
      expect(Math.abs(high - builtHigh)).toBeLessThan(0.05);
      expect(Math.abs(long - builtLong)).toBeLessThan(0.05);
    }
  });

  it('is what a scooter past eight metres stands on', () => {
    const fleet = new VehicleFleet(1);
    fleet.prepare(['scooter']);
    const [colour = '#ffffff'] = vehicleKind('scooter').colours;
    const drawnAt = (away: number): number => {
      const viewer = { x: 0, z: 0 };
      fleet.write([{ x: 0, z: away, facing: 0, kindId: 'scooter', colour }], 0, 1, viewer);
      const mesh = fleet.batch('wheels');
      return (mesh.getGeometryRangeAt(mesh.getGeometryIdAt(0))?.count ?? 0) / 3;
    };
    expect(drawnAt(VEHICLE_LOOK.wheelM - 1)).toBe(triangles(carWheel('near')));
    expect(drawnAt(VEHICLE_LOOK.wheelM + 1)).toBe(triangles(carWheel('mid')));
    expect(drawnAt(VEHICLE_LOOK.detailM + 1)).toBe(triangles(carWheel('far')));
    fleet.dispose();
  });
});
