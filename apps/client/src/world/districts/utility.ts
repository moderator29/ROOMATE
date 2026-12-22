/**
 * Street utilities every district shares: concrete poles with crossarms,
 * insulators, sometimes a transformer, steps and a guard sleeve, and wires
 * that sag between them. Built into merged batches (`batch.ts`).
 */

import { CylinderGeometry, Vector3 } from 'three';
import type { Batch } from './batch.ts';
import { hash2 } from './noise.ts';

/** The batches a pole is built into. */
export interface PoleBatches {
  readonly poles: Batch;
  readonly steel: Batch;
  readonly insulators: Batch;
  readonly hazard: Batch;
}

/** A wire from `a` to `z`, hanging `sag` metres at its middle, as a chain of thin rods. */
export function wire(
  b: Batch,
  a: readonly [number, number, number],
  z: readonly [number, number, number],
  sag: number,
  thickness = 0.022,
): void {
  const steps = 6;
  const p = new Vector3();
  const q = new Vector3();
  const dir = new Vector3();
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    p.set(
      a[0] + (z[0] - a[0]) * t0,
      a[1] + (z[1] - a[1]) * t0 - sag * 4 * t0 * (1 - t0),
      a[2] + (z[2] - a[2]) * t0,
    );
    q.set(
      a[0] + (z[0] - a[0]) * t1,
      a[1] + (z[1] - a[1]) * t1 - sag * 4 * t1 * (1 - t1),
      a[2] + (z[2] - a[2]) * t1,
    );
    dir.subVectors(q, p);
    const length = dir.length();
    const mid = p.clone().add(q).multiplyScalar(0.5);
    /* A rod along y, laid along z, then pointed along the span. */
    const rod = new CylinderGeometry(thickness, thickness, length, 3, 1, true);
    rod.rotateX(Math.PI / 2);
    rod.lookAt(dir);
    rod.translate(mid.x, mid.y, mid.z);
    b.add(rod);
  }
}

export interface PoleTop {
  readonly arms: [number, number, number][];
  readonly low: [number, number, number][];
}

/** A tapered concrete pole with two crossarms, insulators, and sometimes a transformer. */
export function pole(b: PoleBatches, x: number, z: number, height: number, key: number): PoleTop {
  b.poles.add(new CylinderGeometry(0.13, 0.2, height, 12).translate(x, height / 2, z));
  b.steel.add(new CylinderGeometry(0.2, 0.2, 0.25, 12).translate(x, 2.2, z));
  const arms: [number, number, number][] = [];
  for (const [y, w] of [
    [height - 0.35, 2.2],
    [height - 1.1, 1.8],
  ] as const) {
    b.steel.box([x, y, z], [0.09, 0.09, w]);
    for (const dz of [-w / 2 + 0.12, 0, w / 2 - 0.12]) {
      b.insulators.add(
        new CylinderGeometry(0.05, 0.07, 0.18, 6, 1, true).translate(x, y + 0.13, z + dz),
      );
      arms.push([x, y + 0.22, z + dz]);
    }
  }
  if (hash2(key, 2.2) > 0.55) {
    b.steel.add(new CylinderGeometry(0.32, 0.32, 0.95, 14).translate(x + 0.42, height - 2.6, z));
    b.steel.box([x + 0.22, height - 2.6, z], [0.28, 0.1, 0.1]);
  }
  /* The telecom cable lower down, and the steps. */
  const low: [number, number, number][] = [[x, height - 3.6, z + 0.16]];
  b.steel.box([x, height - 3.6, z + 0.12], [0.08, 0.14, 0.14]);
  for (let y = 2.6; y < height - 2; y += 0.45) {
    b.steel.box([x, y, z], [0.03, 0.03, 0.42]);
  }
  if (hash2(key, 5.5) > 0.7) {
    /* A yellow and black guard sleeve at the foot, as by a crossing. */
    b.hazard.add(new CylinderGeometry(0.23, 0.23, 1.6, 14, 1, true).translate(x, 0.85, z));
  }
  return { arms, low };
}
