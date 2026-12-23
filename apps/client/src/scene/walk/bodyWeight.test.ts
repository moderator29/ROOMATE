import { describe, expect, it } from 'vitest';
import { GAIT_FEEL, GAIT_MANNER } from '@roomate/content';
import { stepMovement, type MoveInput, type MoverState } from '@roomate/sim';
import { createBodyWeight, leanOf, stepBodyWeight, type BodyLean } from './bodyWeight.ts';

const OPEN = { boxes: [], arena: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 } };
const AHEAD: MoveInput = { x: 0, z: 1, run: true };
const BACK: MoveInput = { x: 0, z: -1, run: true };
const STILL: MoveInput = { x: 0, z: 0, run: false };

/** The lean, frame by frame, of a body the sim's own mover is driving. */
function driven(parts: readonly (readonly [MoveInput, number])[], hz = 60, heavy = 1) {
  const body = createBodyWeight();
  let state: MoverState = { x: 0, z: 0, facing: 0, speed: 0 };
  const out: (BodyLean & { readonly facing: number })[] = [];
  for (const [input, seconds] of parts) {
    for (let i = 0; i < seconds * hz; i += 1) {
      state = stepMovement(state, input, 1 / hz, OPEN);
      stepBodyWeight(body, 1 / hz, state.speed, state.facing, heavy);
      out.push({ ...leanOf(body, state.facing), facing: state.facing });
    }
  }
  return out;
}

const most = (frames: readonly BodyLean[], of: (lean: BodyLean) => number): number =>
  Math.max(...frames.map(of));

describe('a body has weight', () => {
  it('leans into a start, sits back to stop, and settles upright both times', () => {
    const frames = driven([
      [AHEAD, 1.5],
      [STILL, 1.5],
    ]);
    const start = frames.slice(0, 30);
    const stop = frames.slice(90, 120);
    expect(most(start, (f) => f.pitch)).toBeGreaterThan(0.12);
    expect(most(stop, (f) => -f.pitch)).toBeGreaterThan(0.12);
    /* The settle: he rocks past upright once before he is still. */
    expect(most(frames.slice(100, 180), (f) => f.pitch)).toBeGreaterThan(0.01);
    for (const at of [89, 179]) {
      expect(Math.abs(frames[at]?.pitch ?? 1)).toBeLessThan(0.01);
      expect(Math.abs(frames[at]?.crouch ?? 1)).toBeLessThan(0.01);
    }
  });

  it('on a reversal sits back over the planted foot, then drives off it', () => {
    const frames = driven([
      [AHEAD, 1.5],
      [BACK, 0.6],
    ]).slice(90);
    const back = frames.findIndex((f) => f.pitch < -0.08);
    const forward = frames.findIndex((f) => f.pitch > 0.08);
    expect(back).toBeGreaterThanOrEqual(0);
    expect(forward).toBeGreaterThan(back);
    expect(most(frames, (f) => f.crouch)).toBeGreaterThan(0.15);
  });

  it('tips in towards a turn, whichever way it goes', () => {
    for (const side of [1, -1]) {
      const frames = driven([
        [AHEAD, 1.5],
        [{ x: side, z: 0, run: true }, 0.4],
      ]).slice(90);
      const deepest = frames.reduce((a, b) => (Math.abs(b.roll) > Math.abs(a.roll) ? b : a));
      expect(Math.sign(deepest.roll)).toBe(side);
      expect(Math.abs(deepest.roll)).toBeGreaterThan(0.08);
    }
  });

  it('is the same lean at 15 frames a second as at 60, near enough to see no difference', () => {
    const peak = (hz: number): number => most(driven([[AHEAD, 1]], hz), (f) => f.pitch);
    expect(Math.abs(peak(15) - peak(60))).toBeLessThan(0.05);
  });

  it('is never past the most it may lean, however he is thrown about', () => {
    const thrown: (readonly [MoveInput, number])[] = [];
    for (let i = 0; i < 20; i += 1) thrown.push([i % 2 === 0 ? AHEAD : BACK, 0.2]);
    for (const frame of driven(thrown, 60, GAIT_MANNER.boss.heavy)) {
      expect(Math.abs(frame.pitch)).toBeLessThanOrEqual(GAIT_FEEL.weight.mostLean);
      expect(Math.abs(frame.roll)).toBeLessThanOrEqual(GAIT_FEEL.weight.mostLean);
      expect(frame.crouch).toBeLessThanOrEqual(GAIT_FEEL.weight.mostCrouch);
    }
  });

  it('takes the Boss longer to gather himself than the Rider', () => {
    const peakAt = (heavy: number): number => {
      const frames = driven([[{ ...AHEAD, run: false }, 1]], 60, heavy);
      return frames.findIndex((f) => f.pitch === most(frames, (g) => g.pitch));
    };
    expect(peakAt(GAIT_MANNER.boss.heavy)).toBeGreaterThan(peakAt(GAIT_MANNER.rider.heavy));
  });
});
