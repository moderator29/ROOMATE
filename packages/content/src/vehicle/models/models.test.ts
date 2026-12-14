/** Every designed vehicle is measured like a real one, and its anchors agree with it. */

import { describe, expect, it } from 'vitest';
import { vehicleAnchors } from './anchors.js';
import { VEHICLE_DESIGNS } from './index.js';
import { profile } from './profile.js';

describe('designed vehicles', () => {
  it('have unique ids of the form maker-model', () => {
    const ids = VEHICLE_DESIGNS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const design of VEHICLE_DESIGNS)
      expect(design.id.startsWith(`${design.maker}-`)).toBe(true);
  });

  for (const design of VEHICLE_DESIGNS) {
    describe(design.id, () => {
      const { dims, body, cabin } = design;
      const nose = dims.lengthM / 2;
      const rearAxle = dims.frontAxleZ - dims.wheelbaseM;
      const shoulder = profile(body.shoulder);
      const floor = profile(body.floor);
      const plan = profile(body.plan);

      it('runs its profiles from bumper to bumper', () => {
        for (const curve of [shoulder, floor, plan]) {
          expect(curve.fromZ).toBeCloseTo(-nose, 3);
          expect(curve.toZ).toBeCloseTo(nose, 3);
        }
      });

      it('is as wide and as tall as it says', () => {
        expect(Math.max(...body.plan.map((p) => p[1])) * 2).toBeCloseTo(dims.widthM, 2);
        expect(cabin.roofY).toBeCloseTo(dims.heightM, 2);
      });

      it('keeps its wheels inside the body, under the arches, on the road', () => {
        expect(dims.frontAxleZ + dims.wheelRadiusM).toBeLessThan(nose);
        expect(rearAxle - dims.wheelRadiusM).toBeGreaterThan(-nose);
        expect(dims.trackM / 2 + dims.tyreWidthM / 2).toBeLessThanOrEqual(dims.widthM / 2);
        expect(dims.rimRadiusM).toBeLessThan(dims.wheelRadiusM);
        for (const z of [dims.frontAxleZ, rearAxle]) {
          // The arch's crown, with its gap, must still be under the shoulder.
          expect(dims.wheelRadiusM * 2 + dims.archGapM).toBeLessThan(shoulder.at(z));
        }
        for (const wheel of vehicleAnchors(design).wheels) {
          expect(wheel.at[1]).toBeCloseTo(dims.wheelRadiusM, 5);
        }
      });

      it('stands its glasshouse on the body, in order', () => {
        expect(cabin.cowlZ).toBeGreaterThan(cabin.screenTopZ);
        expect(cabin.screenTopZ).toBeGreaterThan(cabin.roofRearZ);
        expect(cabin.roofRearZ).toBeGreaterThan(cabin.tailZ);
        expect(cabin.tailZ).toBeGreaterThan(-nose);
        for (const pillar of cabin.pillars) {
          expect(pillar.z).toBeLessThan(cabin.screenTopZ);
          expect(pillar.z).toBeGreaterThan(cabin.tailZ);
        }
        expect(cabin.roofHalfWidthM).toBeLessThan(plan.at(cabin.roofRearZ));
      });

      it('seats everyone inside the cabin, with one driver', () => {
        const anchors = vehicleAnchors(design);
        expect(anchors.seats.filter((s) => s.role === 'driver')).toHaveLength(1);
        for (const seat of anchors.seats) {
          const [x, y, z] = seat.hip;
          expect(z).toBeLessThan(cabin.cowlZ);
          expect(z).toBeGreaterThan(cabin.tailZ);
          expect(Math.abs(x)).toBeLessThan(plan.at(z));
          expect(y).toBeLessThan(shoulder.at(z));
        }
      });

      it('hangs every door between two seams, a handle on the skin', () => {
        const anchors = vehicleAnchors(design);
        expect(anchors.doors).toHaveLength((design.doors.seams.length - 1) * 2);
        for (const door of anchors.doors) {
          const [x, y] = door.handle;
          expect(Math.abs(x)).toBeCloseTo(plan.at(door.handle[2]), 5);
          expect(y).toBeGreaterThan(floor.at(door.handle[2]));
          expect(Math.abs(door.stand[0])).toBeGreaterThan(Math.abs(x));
        }
      });

      it('fits its lamps inside the body', () => {
        // Lamps wrap round the corners, so they must fit inside the body
        // as seen from straight ahead, a hand's width in from the flank.
        const { head, tail } = design.lamps;
        expect(head.x).toBeLessThan(plan.at(nose - 0.25) - 0.02);
        expect(tail.x).toBeLessThan(plan.at(-nose + 0.25) - 0.02);
        expect(head.y + head.heightM / 2).toBeLessThan(shoulder.at(nose - 0.2));
      });
    });
  }
});
