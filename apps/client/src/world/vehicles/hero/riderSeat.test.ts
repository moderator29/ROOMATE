/** The bars, from the saddle: in the picture on an upright phone, under the road and in his paws. */

import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { DRIVER_EYE, DRIVER_PAWS, RIDER_SEAT } from '@roomate/content';
import { byShape, driverFov } from '../../../scene/camera/driveLens.ts';
import { pawOnBar } from './pawPose.ts';

const RAD = Math.PI / 180;

/** Where a point from the eye lands on this screen: across and down, each 0 to 1. */
function onScreen(at: readonly [number, number, number], aspect: number): [number, number] {
  const down = (byShape(aspect, 'down') + RIDER_SEAT.downMore) * RAD;
  const [x, y, z] = at;
  const depth = z * Math.cos(down) - y * Math.sin(down);
  const high = y * Math.cos(down) + z * Math.sin(down);
  const half = Math.tan((driverFov(aspect) / 2) * RAD);
  return [0.5 - x / depth / half / aspect / 2, 0.5 - high / depth / half / 2];
}

const from = ([x, y, z]: readonly [number, number, number]): [number, number, number] => {
  const [bx, by, bz] = RIDER_SEAT.bars.at;
  return [bx + x, by + y, bz + z];
};

describe.each([
  ['an upright phone', 390 / 844],
  ['a small phone', 360 / 740],
  ['a phone held sideways', 844 / 390],
  ['a tablet', 820 / 1180],
  ['a desktop', 1440 / 900],
])('from the saddle on %s', (_, aspect) => {
  it('has both paws and the dial in the picture, under the road', () => {
    for (const side of [1, -1]) {
      const [x, y] = onScreen(from([side * RIDER_SEAT.bars.pawM, 0, 0]), aspect);
      expect(x).toBeGreaterThan(0.06);
      expect(x).toBeLessThan(0.94);
      expect(y).toBeLessThan(0.97);
      expect(y).toBeGreaterThan(0.6);
    }
    const [, dial] = onScreen(from(RIDER_SEAT.dial.at), aspect);
    expect(dial).toBeGreaterThan(0.58);
    expect(dial).toBeLessThan(0.93);
  });
});

describe('a paw on a straight grip', () => {
  it('closes round the bar from over it, thumb inward, on either side', () => {
    for (const side of [1, -1] as const) {
      const paw = pawOnBar(side, 1);
      const { offPalmM, alongShare, longM } = DRIVER_PAWS;
      const bar = new Vector3(side * offPalmM, alongShare * longM, 0).applyMatrix4(paw);
      expect(bar.distanceTo(new Vector3(side * RIDER_SEAT.bars.pawM, 0, 0))).toBeLessThan(1e-6);
      const [palm, fingers, thumb] = [new Vector3(), new Vector3(), new Vector3()];
      new Matrix4().copy(paw).extractBasis(palm, fingers, thumb);
      expect(thumb.x * side).toBeLessThan(-0.5);
      expect(palm.y * side).toBeLessThan(0);
    }
  });

  it('is nearer than the lens can see through', () => {
    expect(RIDER_SEAT.bars.at[2]).toBeGreaterThan(DRIVER_EYE.nearM * 2);
  });
});
