import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_ARRIVAL, MOVEMENT } from '@roomate/content';
import { openCameraYaw } from '@roomate/world';
import { bearingBehind, putDown } from './arriveBehind.ts';

const DEG = Math.PI / 180;
const turn = (a: number, b: number): number =>
  Math.abs(((((b - a + 180) % 360) + 360) % 360) - 180);
/** What the street rig does once a bearing is chosen: keeps it while it is clear, and all of this ground is. */
const keeps = (bearing: number, wanted: number): number =>
  openCameraYaw([], { x: 0, y: 0.6, z: 0 }, 5, 11, [wanted], bearing);

describe('arriving on a street', () => {
  it.each([0, 45, 90, 135, 180, 225, 270, 315])(
    'stands the view behind him, facing %d',
    (facing) => {
      const wanted = bearingBehind(facing * DEG);
      /* The lens is on his far side: it looks the way he looks. */
      expect(turn(wanted + 180, facing)).toBeLessThan(1e-9);
      /* First arrival, and from a view left over by the last place. */
      for (const old of [CAMERA.yaw, 200]) {
        const start = putDown(null, 10, 10) ? wanted : old;
        expect(turn(keeps(start, wanted), wanted)).toBeLessThan(1e-9);
        const jumped = putDown({ x: -40, z: 3 }, 10, 10) ? wanted : old;
        expect(turn(keeps(jumped, wanted), wanted)).toBeLessThan(1e-9);
        /* What the rig did before: the old bearing is clear, so it is kept, whichever way he faces. */
        expect(keeps(old, wanted)).toBe(old);
      }
    },
  );

  it('is not what a walk is, however slow the machine', () => {
    const longest = MOVEMENT.runSpeed * 0.25;
    expect(longest).toBeLessThan(CAMERA_ARRIVAL.putDownMetres);
    let last = { x: 0, z: 0 };
    for (let i = 1; i < 100; i += 1) {
      const next = { x: i * longest, z: 0 };
      expect(putDown(last, next.x, next.z)).toBe(false);
      last = next;
    }
  });
});
