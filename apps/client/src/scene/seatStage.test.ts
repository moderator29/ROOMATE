import { describe, expect, it } from 'vitest';
import {
  ACTION_SECONDS,
  CHARACTERS,
  GLASSHOUSE,
  REST,
  SEAT_SPINE,
  SIT_BEATS,
  SIT_STEPS,
  seatSpine,
} from '@roomate/content';
import { restFrameFor, type RestFrame } from '@roomate/sim';
import { reclineFor, seatForward } from './restFit.ts';
import { createSeatMoment, seatMoment, seatPlan } from './seatStage.ts';

const DEG = Math.PI / 180;

function sofa(): RestFrame {
  const object = GLASSHOUSE.objects.find(({ id }) => id === 'sofa-long');
  const frame = object === undefined ? undefined : restFrameFor(object, 'sit', 0);
  if (frame === undefined) throw new Error('the glass house has lost its sofa');
  return frame;
}

const FROM = { x: 3.7, z: 4.05, facing: 0 };
const plan = seatPlan(sofa(), 0.05);
const when = (k: number) => ({ ...seatMoment(plan, FROM, k, createSeatMoment()) });

describe('the way down onto a seat', () => {
  it('starts where he stood and ends on his own place, facing out', () => {
    const [first, last] = [when(0), when(1)];
    expect([first.x, first.z, first.facing, first.drop]).toEqual([FROM.x, FROM.z, 0, 0]);
    expect(first.under).toBeCloseTo(0, 6);
    expect(last.x).toBeCloseTo(plan.sit.x, 6);
    expect(last.z).toBeCloseTo(plan.sit.z, 6);
    expect([last.drop, last.bent, last.lean, last.lap, last.planted]).toEqual([1, 1, 1, 1, 0]);
    expect(last.under).toBeCloseTo(0, 6);
    expect(Math.cos(last.facing - plan.facing)).toBeCloseTo(1, 6);
  });

  it('turns his back to the seat before he goes down, and bends before he drops', () => {
    expect(when(SIT_BEATS.turned).drop).toBe(0);
    expect(when(SIT_BEATS.crouched).drop).toBeCloseTo(REST.seat.sitDown.crouchShare.down, 6);
    expect(when(SIT_BEATS.down).drop).toBe(1);
    const steps = [...SIT_STEPS.first, ...SIT_STEPS.second].flat();
    expect(Math.max(...steps)).toBeLessThanOrEqual(SIT_BEATS.turned);
  });

  it('sinks as he lands, comes back up, and leans a touch too far before he settles', () => {
    const between = (from: number, to: number) =>
      Array.from({ length: 40 }, (_, i) => when(from + ((to - from) * i) / 39));
    const landing = between(SIT_BEATS.down, SIT_BEATS.over).map(({ under }) => under);
    expect(Math.max(...landing)).toBeGreaterThan(0.02);
    expect(Math.max(...landing)).toBeLessThan(0.05);
    expect(Math.min(...landing)).toBeLessThan(0);
    expect(Math.max(...between(SIT_BEATS.down, 1).map(({ lean }) => lean))).toBeGreaterThan(1.1);
  });

  it('never jumps: no beat moves his hips more than a step a frame at thirty a second', () => {
    const frame = 1 / 30 / ACTION_SECONDS.sit.enter;
    let was = when(0);
    for (let k = frame; k <= 1; k += frame) {
      const now = when(k);
      expect(Math.hypot(now.x - was.x, now.z - was.z)).toBeLessThan(0.07);
      expect(Math.abs(now.drop - was.drop)).toBeLessThan(0.3);
      expect(Math.abs(now.under - was.under)).toBeLessThan(0.02);
      was = now;
    }
  });
});

describe('leaning back', () => {
  it('leans everybody back on the sofa, nobody flat, and a firm chair hardly at all', () => {
    const frame = sofa();
    const { softLeast, softMost, hardMost } = REST.seat.recline;
    for (const { id, model } of CHARACTERS) {
      if (model === null) continue;
      expect(SEAT_SPINE[id], id).toBeDefined();
      const own = seatSpine(id);
      const lean = reclineFor(frame, seatForward(frame, { back: 0.12, thigh: 0.2 }), own, 1) / DEG;
      expect(lean, id).toBeGreaterThanOrEqual(softLeast);
      expect(lean, id).toBeLessThanOrEqual(softMost);
      const chair = reclineFor({ ...frame, hipOver: undefined }, 0.05, own, 1) / DEG;
      expect(chair, id).toBeLessThanOrEqual(hardMost);
    }
  });

  it('does not lean on what is not there', () => {
    expect(reclineFor({ ...sofa(), back: undefined }, 0, seatSpine('boss'), 1)).toBe(0);
  });
});
