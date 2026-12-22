import { describe, expect, it } from 'vitest';
import { DRIVER_LIFE } from '@roomate/content';
import { AT_EASE, driverPose, stepDriverLife } from './driverLife.ts';

describe('the driver at the wheel', () => {
  it('looks into the corner while the wheel is still coming round', () => {
    const { look, lean } = driverPose(AT_EASE, 1, 0.1, 0.8);
    expect(look.yaw).toBeCloseTo(DRIVER_LIFE.lookYaw);
    expect(lean).toBeLessThan(DRIVER_LIFE.leanRad * 0.2);
    expect(driverPose(AT_EASE, -1, -1, 1).lean).toBeLessThan(0);
  });

  it('hangs out of his window to his own side, and further out in a corner that way', () => {
    const straight = driverPose(AT_EASE, 0, 0, 1, 1).lean;
    expect(straight).toBeCloseTo(DRIVER_LIFE.outRad);
    expect(driverPose(AT_EASE, 1, 1, 1, 1).lean).toBeGreaterThan(straight);
    expect(driverPose(AT_EASE, -1, -1, 1, 1).lean).toBeGreaterThan(0);
    /* Standing, he watches the street; moving, the road. */
    expect(driverPose(AT_EASE, 0, 0, 0, 1).look.yaw).toBeCloseTo(DRIVER_LIFE.outYaw);
    expect(driverPose(AT_EASE, 0, 0, 1, 1).look.yaw).toBe(0);
    expect(driverPose(AT_EASE, 0, 0, 1, 0).shift).toBe(0);
  });

  it('sits up under an open roof, clear of its edge, and is not hanging out as well', () => {
    const under = driverPose(AT_EASE, 0, 0, 1, 1, true);
    expect(under.lift).toBeCloseTo(DRIVER_LIFE.roof.liftM);
    expect(under.shift).toBeLessThan(0);
    expect(under.lean).toBe(0);
    expect(driverPose(AT_EASE, 0, 0, 1, 0, true).lift).toBe(0);
  });

  it('looks in the mirror once when he pulls up, and not every time he creeps', () => {
    let life = AT_EASE;
    for (const speed of [0, 1, 2, 1, 0]) life = stepDriverLife(life, speed, 0.1);
    expect(life.mirror).toBe(0);
    for (const speed of [4, 6, 2, 0.1]) life = stepDriverLife(life, speed, 0.1);
    expect(life.mirror).toBe(DRIVER_LIFE.mirrorSeconds);
    expect(driverPose(life, 1, 0, 0).look.yaw).toBeLessThan(0);
    for (let t = 0; t < DRIVER_LIFE.mirrorSeconds + 0.2; t += 0.1)
      life = stepDriverLife(life, 0, 0.1);
    expect(life).toEqual(AT_EASE);
  });
});
