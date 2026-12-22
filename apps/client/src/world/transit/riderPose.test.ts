import { describe, expect, it } from 'vitest';
import { CYCLING, RIDER } from '@roomate/content';
import { poseRider, riderPoints, rides, type RiderPose } from './riderPose.ts';

const STILL: RiderPose = { x: 0, z: 0, facing: 0, lean: 0, steer: 0, crank: 0, footDown: 0 };
const KINDS = ['bicycle', 'scooter', 'motorcycle'] as const;
/** Hip to ankle on the cast, and what a foot may be out at a stretch. */
const LEG_M = 0.56;

function on(kind: (typeof KINDS)[number], pose: Partial<RiderPose> = {}) {
  const points = riderPoints();
  const rest = poseRider(kind, { ...STILL, ...pose }, points);
  if (rest === null) throw new Error(`no mount for ${kind}`);
  return { rest, ...points };
}

describe('a rider on two wheels', () => {
  it('has somewhere to sit on each of them, and none on a car', () => {
    for (const kind of KINDS) expect(rides(kind)).toBe(true);
    expect(rides('hatchback')).toBe(false);
  });

  it('puts a foot flat on the road at a stop, within the reach of his leg', () => {
    for (const kind of KINDS) {
      const { rest, feet } = on(kind, { footDown: 1, lean: RIDER.stopLeanRad });
      expect(feet[0].y).toBeCloseTo(RIDER.ankleM, 5);
      expect(feet[0].x).toBeGreaterThan(0.1);
      const away = Math.hypot(
        feet[0].x - rest.origin.x,
        feet[0].y - rest.origin.y,
        feet[0].z - rest.origin.z,
      );
      expect(away, kind).toBeLessThan(LEG_M);
      expect(feet[1].y).toBeGreaterThan(feet[0].y);
    }
  });

  it('leans with the machine: hips and grips go over to the same side', () => {
    for (const kind of KINDS) {
      const up = on(kind);
      const over = on(kind, { lean: 0.3 });
      expect(over.rest.origin.x).toBeGreaterThan(up.rest.origin.x + 0.1);
      expect(over.grip[0].x).toBeGreaterThan(up.grip[0].x + 0.1);
      expect(over.grip[0].y).toBeLessThan(over.grip[1].y);
    }
  });

  it('turns the pedals, one up as the other goes down, clear of the road', () => {
    const top = on('bicycle');
    expect(top.feet[0].y).toBeGreaterThan(top.feet[1].y + 0.1);
    const half = on('bicycle', { crank: Math.PI });
    expect(half.feet[0].y).toBeCloseTo(top.feet[1].y, 5);
    expect(top.feet[1].y).toBeGreaterThan(0.03);
  });

  it('brings the left grip back when the bars go left', () => {
    const { grip } = on('scooter', { steer: 0.4 });
    expect(grip[0].z).toBeLessThan(grip[1].z);
    expect(CYCLING.scale).toBeLessThan(1);
  });
});
