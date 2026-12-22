import { describe, expect, it } from 'vitest';
import { CAMERA_ARRIVAL, CAMERA_STREET, MOVEMENT } from '@roomate/content';
import { turnTowards } from '../cameraFraming.ts';
import { bearingBehind, putDown } from './arriveBehind.ts';
import { arriveHeading } from './streetHeading.ts';

const DEG = Math.PI / 180;
const turn = (a: number, b: number): number =>
  Math.abs(((((b - a + 180) % 360) + 360) % 360) - 180);
const STREET = { from: { x: -60, z: 0 }, to: { x: 60, z: 0 }, width: 12 };

describe('arriving on a street', () => {
  it.each([0, 45, 90, 135, 180, 225, 270, 315])(
    'stands the view behind him, facing %d',
    (facing) => {
      const start = bearingBehind(facing * DEG);
      /* The lens is on his far side: it looks the way he looks, whatever the last place left behind. */
      expect(turn(start + 180, facing)).toBeLessThan(1e-9);
      expect(putDown(null, 10, 2)).toBe(true);
      expect(putDown({ x: -40, z: 3 }, 10, 2)).toBe(true);
      /* And eases from there to run along the street: a quarter turn at the most, and the way he half faces. */
      const way = arriveHeading({ streets: [STREET], squares: [] }, [], 10, 2, facing);
      expect(Math.abs(Math.sin(way.heading * DEG))).toBeCloseTo(1, 9);
      expect(turn(way.heading, facing)).toBeLessThanOrEqual(90 + 1e-9);
      const view = { at: start, speed: 0 };
      let last = view.at;
      for (let frame = 0; frame < 60; frame += 1) {
        turnTowards(view, way.heading + 180, CAMERA_STREET.settleMs, 1 / 30);
        expect(turn(last, view.at)).toBeLessThan(20);
        last = view.at;
      }
      expect(turn(view.at + 180, way.heading)).toBeLessThan(0.5);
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
