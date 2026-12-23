import { afterEach, describe, expect, it } from 'vitest';
import { CAMERA_EYES } from '@roomate/content';
import { EyeLens, eyeFov, eyes, insideHisEyes, type EyeAsk } from './eyeLens.ts';

const STANDING: EyeAsk = {
  on: true,
  x: 1,
  z: 2,
  head: 0.8,
  facing: 0,
  walking: false,
  turned: 0,
  tilted: 0,
  steering: false,
  placed: false,
  still: false,
  seconds: 1 / 30,
};

function after(lens: EyeLens, seconds: number, ask: Partial<EyeAsk> = {}): EyeLens {
  for (let i = 0; i < seconds * 30; i += 1) lens.step({ ...STANDING, ...ask });
  return lens;
}

afterEach(() => {
  eyes.share = 0;
});

describe('seeing through his eyes', () => {
  it('stands where his head is, near 1.2 m, looking the way he faces', () => {
    const lens = after(new EyeLens(), 1, { facing: Math.PI / 2 });
    expect([lens.x, lens.z]).toEqual([1, 2]);
    expect(lens.y).toBeGreaterThan(1.1);
    expect(lens.y).toBeLessThan(1.3);
    expect(lens.heading).toBeCloseTo(90);
    const at = {
      x: 0,
      z: 0,
      set: (x: number, _y: number, z: number) => Object.assign(at, { x, z }),
    };
    lens.ahead(at);
    expect(at.x).toBeGreaterThan(1.9);
    expect(at.z).toBeCloseTo(2);
  });

  it('takes him out of the picture only once it is nearly in, and gives him back on the way out', () => {
    const lens = new EyeLens();
    lens.step(STANDING);
    expect(insideHisEyes()).toBe(false);
    after(lens, 1);
    expect([lens.share, insideHisEyes()]).toEqual([1, true]);
    after(lens, 1, { on: false });
    expect([lens.share, insideHisEyes()]).toEqual([0, false]);
  });

  it('goes straight in and out for a player who wants less motion', () => {
    const lens = new EyeLens();
    lens.step({ ...STANDING, still: true });
    expect(lens.share).toBe(1);
  });

  it('turns by just what his hand turns, all the way round, and never by itself while he stands', () => {
    const lens = after(new EyeLens(), 1);
    lens.step({ ...STANDING, turned: -400, steering: true });
    expect(lens.heading).toBeCloseTo(-400);
    after(lens, 5, { turned: -400 });
    expect(lens.heading).toBeCloseTo(-400);
  });

  it('looks up and down no further than a neck goes', () => {
    const lens = after(new EyeLens(), 1);
    lens.step({ ...STANDING, tilted: 90, steering: true });
    expect(lens.down).toBe(CAMERA_EYES.down);
    lens.step({ ...STANDING, tilted: -180, steering: true });
    expect(lens.down).toBe(-CAMERA_EYES.up);
  });

  it('eases round to where he walks, the short way, and leaves it to his hand while he steers', () => {
    const lens = after(new EyeLens(), 1, { facing: (170 * Math.PI) / 180 });
    const walking = { facing: (-170 * Math.PI) / 180, walking: true };
    after(lens, 1, { ...walking, steering: true });
    expect(lens.heading).toBeCloseTo(170);
    after(lens, 6, walking);
    expect(lens.heading).toBeCloseTo(190, 0);
  });

  it('does not spin when he steps back toward the lens', () => {
    const lens = after(new EyeLens(), 1);
    after(lens, 3, { facing: Math.PI, walking: true });
    expect(lens.heading).toBeCloseTo(0);
  });

  it('is put down with him somewhere else, facing his way, with no glide across the map', () => {
    const lens = after(new EyeLens(), 1);
    lens.step({ ...STANDING, x: 40, z: -8, facing: Math.PI / 2 });
    expect([lens.x, lens.z]).toEqual([40, -8]);
    expect(lens.heading).toBeCloseTo(90);
  });

  it('sees as wide on a phone held upright as the glass allows, and no wider than the eye sideways', () => {
    expect(eyeFov(390 / 844)).toBe(CAMERA_EYES.tall.max);
    expect(eyeFov(844 / 390)).toBe(CAMERA_EYES.tall.min);
  });
});
