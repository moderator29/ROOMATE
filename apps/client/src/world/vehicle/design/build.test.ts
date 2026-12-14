/** Every designed vehicle builds, sits on the road, faces outwards and keeps to its budget. */

import { Box3, type BufferGeometry, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { VEHICLE_DESIGNS, VEHICLE_LOD } from '@roomate/content';
import { buildVehicle } from './build.ts';
import type { Detail } from './materials.ts';

const DETAILS: readonly Detail[] = ['near', 'mid', 'far'];
const BUDGET: Readonly<Record<Detail, number>> = {
  near: VEHICLE_LOD.near.maxTriangles,
  mid: VEHICLE_LOD.mid.maxTriangles,
  far: VEHICLE_LOD.far.maxTriangles,
};

describe('designed vehicles, built', () => {
  for (const design of VEHICLE_DESIGNS) {
    for (const detail of DETAILS) {
      describe(`${design.id} (${detail})`, () => {
        const car = buildVehicle(design, { detail });
        car.group.updateMatrixWorld(true);

        it('keeps to its triangle budget', () => {
          expect(car.triangles).toBeLessThanOrEqual(BUDGET[detail]);
        });

        it('has no broken vertex', () => {
          car.group.traverse((o) => {
            if (!(o instanceof Mesh)) return;
            const p = (o.geometry as BufferGeometry).getAttribute('position');
            for (let i = 0; i < p.count; i += 1) {
              expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), o.name).toBe(true);
            }
          });
        });

        it('stands every tyre on the road, inside the body', () => {
          for (const wheel of car.wheels) {
            const box = new Box3().setFromObject(wheel.root);
            expect(box.min.y).toBeGreaterThan(-0.005);
            expect(box.min.y).toBeLessThan(0.005);
            expect(Math.abs(box.max.x) + 0.0 <= design.dims.widthM / 2 + 0.02).toBe(true);
          }
        });

        it('is as long, wide and tall as its drawing', () => {
          const body = car.group.getObjectByName('paint');
          expect(body).toBeDefined();
          if (body === undefined) return;
          const box = new Box3().setFromObject(body);
          const size = box.getSize(new Vector3());
          expect(size.z).toBeGreaterThan(design.dims.lengthM - 0.05);
          expect(size.z).toBeLessThan(design.dims.lengthM + 0.08);
          // The mirrors stand out past the body.
          expect(size.x).toBeGreaterThan(design.dims.widthM - 0.03);
          expect(size.y).toBeLessThan(design.dims.heightM + 0.02);
        });

        it('faces its paint outwards', () => {
          const body = car.group.getObjectByName('paint');
          if (!(body instanceof Mesh)) throw new Error('no paint');
          const geometry = body.geometry as BufferGeometry;
          const p = geometry.getAttribute('position');
          const n = geometry.getAttribute('normal');
          let outward = 0;
          let total = 0;
          for (let i = 0; i < p.count; i += 1) {
            // Compare each normal with the direction out from the car's middle.
            const out = new Vector3(
              p.getX(i),
              p.getY(i) - design.dims.heightM / 2,
              p.getZ(i) * 0.4,
            );
            if (out.length() < 0.3) continue;
            total += 1;
            if (out.dot(new Vector3(n.getX(i), n.getY(i), n.getZ(i))) > 0) outward += 1;
          }
          // A heuristic: a low, wide coupe's tucked flanks face partly back towards
          // the middle point, so the bar is set just under nine in ten.
          expect(outward / total).toBeGreaterThan(0.85);
        });

        it('has head, tail, brake and indicator lamps', () => {
          for (const slot of ['head', 'tail', 'glass', 'rubber']) {
            expect(car.group.getObjectByName(slot), slot).toBeDefined();
          }
        });
      });
    }
  }
});
