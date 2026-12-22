/**
 * The indoor lens stays in the building: from every place a raccoon can
 * stand in every interior, at every bearing the player can turn to, it is
 * never past an outer wall, which would show the back of one and the void.
 */

import { describe, expect, it } from 'vitest';
import { CAMERA_INDOOR, INTERIORS, INTERIOR_KIT, MOVEMENT } from '@roomate/content';
import { buildObstacles, isWalkable } from '@roomate/sim';
import { indoorArm, pitchInside } from './indoorArm.ts';

const GRID_M = 0.5;
const BEARINGS = 12;

describe('the indoor camera', () => {
  it('never leaves the building', () => {
    const wrong: string[] = [];
    for (const [id, interior] of Object.entries(INTERIORS)) {
      const obstacles = buildObstacles(interior);
      const rooms = interior.rooms;
      const { minX, maxX, minZ, maxZ } = obstacles.arena;
      for (let x = minX; x <= maxX; x += GRID_M) {
        for (let z = minZ; z <= maxZ; z += GRID_M) {
          if (!isWalkable(x, z, MOVEMENT.radius, obstacles)) continue;
          /* A threshold or a kerb outside every room is no room to stay in. */
          if (!rooms.some((r) => x > r.x[0] && x < r.x[1] && z > r.z[0] && z < r.z[1])) continue;
          for (let i = 0; i < BEARINGS; i += 1) {
            const yaw = (i / BEARINGS) * Math.PI * 2;
            const toward = [Math.sin(yaw), Math.cos(yaw)] as const;
            for (const wanted of [CAMERA_INDOOR.closeArm, CAMERA_INDOOR.roomArm]) {
              const arm = indoorArm(
                rooms,
                [x, 0, z],
                toward,
                wanted,
                INTERIOR_KIT.ceiling,
                CAMERA_INDOOR.pitch,
              );
              const pitch = pitchInside(rooms, [x, z], toward, arm, CAMERA_INDOOR.pitch);
              const flat = arm * Math.cos((pitch * Math.PI) / 180);
              const lensY = CAMERA_INDOOR.aimHeight + arm * Math.sin((pitch * Math.PI) / 180);
              const lens = [x + toward[0] * flat, z + toward[1] * flat] as const;
              const inside = rooms.some(
                (r) =>
                  lens[0] >= r.x[0] && lens[0] <= r.x[1] && lens[1] >= r.z[0] && lens[1] <= r.z[1],
              );
              if (!inside || lensY > INTERIOR_KIT.ceiling)
                wrong.push(`${id} ${x.toFixed(1)},${z.toFixed(1)} @${String(i * 30)}`);
            }
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 60_000);
});
