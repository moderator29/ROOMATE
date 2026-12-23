/** The club is a whole room from every side: he turns round in it, and the lens turns with him. */

import { describe, expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { DEEP_END_HALL as H } from '@roomate/content';
import { buildHall } from './hallParts.ts';

describe('the Deep End', () => {
  it('has walls to the vault and the vault itself, whichever way he looks', () => {
    const both = new MeshBasicMaterial({ side: DoubleSide });
    const hall = [...buildHall().values()].map((geometry) => new Mesh(geometry, both));
    const from = new Vector3(-9, 1.6, 0);
    for (let turn = 0; turn < 360; turn += 15)
      for (const up of [10, 30, 50, 89]) {
        const [yaw, pitch] = [(turn * Math.PI) / 180, (up * Math.PI) / 180];
        const way = new Vector3(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        );
        const [first] = new Raycaster(from, way).intersectObjects(hall, false);
        /* The doorway is the one way out, and only straight through it. */
        const throughTheDoor = Math.abs(turn - 270) <= 15 && up === 10;
        if (!throughTheDoor) expect(first, `${String(turn)}, ${String(up)} up`).toBeDefined();
        if (first !== undefined) expect(first.distance).toBeLessThan(H.halfLength * 2 + 1);
      }
    for (const { geometry } of hall) geometry.dispose();
    both.dispose();
  });
});
