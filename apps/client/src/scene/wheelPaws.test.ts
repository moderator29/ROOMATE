import { Group, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { wristsOnWheel } from './wheelPaws.ts';

const RIM_M = 0.175;

describe('a driver’s wrists on the wheel', () => {
  const at = (turn: number): readonly [Vector3, Vector3] => {
    const wheel = new Group();
    wheel.position.set(0.4, 0.9, 0.3);
    wheel.rotation.z = turn;
    const wrists = [new Vector3(), new Vector3()] as const;
    wristsOnWheel(wheel, RIM_M, wrists);
    wrists.forEach((wrist) => wheel.worldToLocal(wrist));
    return wrists;
  };

  it('are one either side, above the hub, on the driver’s side of the rim', () => {
    const [left, right] = at(0);
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.x).toBeGreaterThan(0);
    expect(left.y).toBeGreaterThan(0);
    expect(left.y).toBeCloseTo(right.y);
    expect(left.z).toBeLessThan(0);
  });

  it('stay a paw’s length from the rim however it is turned', () => {
    for (const turn of [-0.6, 0, 0.6])
      for (const { x, y, z } of at(turn))
        expect(Math.hypot(Math.hypot(x, y) - RIM_M, z)).toBeLessThan(0.07);
  });
});
