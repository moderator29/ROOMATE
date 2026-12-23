import { describe, expect, it } from 'vitest';
import { GAIT_FEEL, MOVEMENT, STRIDES } from '@roomate/content';
import {
  cadenceFor,
  clipTime,
  createGait,
  footDown,
  liftOff,
  stepGait,
  strideAt,
  strollShare,
  type BodyScale,
} from './gaitPhase.ts';

const boss = STRIDES.boss;
const body: BodyScale = { metres: 1, legM: boss.legM };

/** Walks `metres` of floor at a speed and a frame rate; returns cycles of stride taken. */
function cyclesOver(metres: number, speed: number, hz: number): number {
  const gait = createGait();
  const dt = 1 / hz;
  let turns = 0;
  let last = 0;
  /* Up to speed first, so the count is of steady walking. */
  for (let i = 0; i < hz; i += 1) stepGait(gait, boss, speed * dt, dt, body);
  last = gait.phase;
  const frames = Math.round(metres / (speed * dt));
  for (let i = 0; i < frames; i += 1) {
    stepGait(gait, boss, speed * dt, dt, body);
    turns += gait.phase - last + (gait.phase < last ? 1 : 0);
    last = gait.phase;
  }
  return turns;
}

describe('the stride is advanced by the floor covered', () => {
  it('takes the same steps over the same metres at 30 and at 60 frames a second', () => {
    for (const speed of [0.6, MOVEMENT.walkSpeed, MOVEMENT.runSpeed]) {
      expect(cyclesOver(6, speed, 30)).toBeCloseTo(cyclesOver(6, speed, 60), 1);
    }
  });

  it('takes no steps against a wall: no floor covered, no stride', () => {
    const gait = createGait();
    for (let i = 0; i < 60; i += 1) stepGait(gait, boss, 2.2 / 60, 1 / 60, body);
    expect(gait.moving).toBe(true);
    for (let i = 0; i < 30; i += 1) stepGait(gait, boss, 0, 1 / 60, body);
    const stuck = gait.phase;
    expect(gait.moving).toBe(false);
    for (let i = 0; i < 30; i += 1) stepGait(gait, boss, 0, 1 / 60, body);
    expect(gait.phase).toBe(stuck);
  });

  it('covers exactly one stride of floor per cycle, at every speed', () => {
    for (const speed of [0.4, 1.1, 1.6, 2.2, 3.0, MOVEMENT.runSpeed]) {
      const now = strideAt(boss, speed, body);
      expect(cyclesOver(now.strideM * 4, speed, 120)).toBeCloseTo(4, 1);
    }
  });

  it('is on the move on the first frame of a start, and settles within a tenth of a second', () => {
    const gait = createGait();
    const dt = 1 / 60;
    /* The sim's own start: 18 m/s/s. */
    const first = MOVEMENT.acceleration * dt * dt;
    expect(stepGait(gait, boss, first, dt, body)).toBe(true);
    expect(gait.moving).toBe(true);
    let frames = 0;
    while (gait.moving && frames < 60) {
      stepGait(gait, boss, 0, dt, body);
      frames += 1;
    }
    expect(frames * dt).toBeLessThan(0.1);
  });
});

describe('how a speed is walked', () => {
  it('strolls at half stick and below, trots at full stick, runs at the run', () => {
    for (const stride of Object.values(STRIDES)) {
      expect(strollShare(0.5, stride.legM)).toBe(1);
      const trot = strollShare(MOVEMENT.walkSpeed, stride.legM);
      expect(trot).toBeGreaterThan(0.25);
      expect(trot).toBeLessThan(0.75);
      expect(strollShare(MOVEMENT.runSpeed, stride.legM)).toBe(0);
    }
  });

  it('never asks a strolling foot to cover more floor than the leg can reach', () => {
    for (const stride of Object.values(STRIDES)) {
      const scale: BodyScale = { metres: 1, legM: stride.legM };
      for (const speed of [0.3, 0.5, 0.7]) {
        const now = strideAt(stride, speed, scale);
        if (now.stroll < 1) continue;
        const down = (stride.walk.down[0] + stride.walk.down[1]) / 2;
        const reach = GAIT_FEEL.stanceReach * stride.legM;
        /* Unless the stride is already as short as it is allowed to go. */
        if (now.scale > GAIT_FEEL.strideScale.min + 1e-6) {
          expect(now.strideM * down).toBeLessThanOrEqual(reach + 1e-6);
        }
      }
    }
  });

  /*
   * 2.8 on a leg of 0.36 m is what 1.8 is on a person's: a sprint, not a blur.
   * Quickness goes by the root of the leg, so the cap does on a shorter one.
   */
  it('keeps the steps between a slow stroll and a patter for his legs', () => {
    for (const stride of Object.values(STRIDES)) {
      const scale: BodyScale = { metres: 1, legM: stride.legM };
      for (const speed of [0.4, 0.8, 1.1, 1.6, 2.2, 3.0, 3.6]) {
        const cadence = speed / strideAt(stride, speed, scale).strideM;
        expect(cadence).toBeGreaterThan(0.7);
        expect(cadence).toBeLessThan(2.8 * Math.sqrt(0.36 / Math.min(0.36, stride.legM)));
      }
    }
  });

  it('a quicker manner takes more steps over the same floor', () => {
    expect(cadenceFor(2.2, 1.15)).toBeGreaterThan(cadenceFor(2.2));
    /* On legs long enough that the stride is not already at its limit. */
    const long: BodyScale = { metres: 1, legM: STRIDES.gymbro.legM };
    const plain = strideAt(STRIDES.gymbro, 2.2, long);
    const quick = strideAt(STRIDES.gymbro, 2.2, long, 1.15);
    expect(quick.strideM).toBeLessThan(plain.strideM);
  });
});

describe('the clips are kept in step', () => {
  it('puts both clips where the left foot lands at the start of the cycle', () => {
    expect(clipTime(boss.walk, 0, 0)).toBeCloseTo(boss.walk.leftLandsAt, 5);
    expect(clipTime(boss.run, 0, 0)).toBeCloseTo(boss.run.leftLandsAt, 5);
    /* And plays the walk clip's three cycles in turn. */
    expect(clipTime(boss.walk, 0, 1)).toBeCloseTo(
      boss.walk.leftLandsAt + boss.walk.cycleSeconds,
      5,
    );
    expect(clipTime(boss.walk, 0.5, boss.walk.cycles)).toBeCloseTo(
      boss.walk.leftLandsAt + boss.walk.cycleSeconds / 2,
      5,
    );
  });

  it('has each foot down for its share and up for the rest', () => {
    for (const foot of [0, 1] as const) {
      let down = 0;
      for (let i = 0; i < 1000; i += 1) if (footDown(boss, foot, 1, i / 1000)) down += 1;
      expect(down / 1000).toBeCloseTo(boss.walk.down[foot], 2);
    }
  });

  it('sets off with the chosen foot just lifted and the other planted', () => {
    for (const foot of [0, 1] as const) {
      const phase = liftOff(boss, foot, 1);
      expect(footDown(boss, foot, 1, phase)).toBe(false);
      expect(footDown(boss, foot === 0 ? 1 : 0, 1, phase)).toBe(true);
    }
  });
});
