import { describe, expect, it } from 'vitest';
import { DISTRICT_LOOKS, GRADE_LUT_SIZE, HDRIS, LOOK_DISTRICTS } from '@roomate/content';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bakeGradeLut, gradeColour, NEUTRAL_GRADE } from './gradeLut.ts';
import { lookAt } from './look.ts';
import { fitShadow } from './shadowFit.ts';

const PUBLIC = fileURLToPath(new URL('../../../public', import.meta.url));

describe('the look by district and hour', () => {
  it('lights every district from a sky that is on disk, at every hour', () => {
    for (const district of LOOK_DISTRICTS) {
      for (let hour = 0; hour < 24; hour += 0.5) {
        const look = lookAt(district, hour);
        expect(existsSync(`${PUBLIC}/assets/sky/hdri/${HDRIS[look.hdri].slug}_1k.hdr`)).toBe(true);
        expect(look.fog).toMatch(/^#[0-9a-f]{6}$/);
        expect(look.environment).toBeGreaterThan(0);
      }
    }
  });

  it('is day at noon and night at midnight, and blends without a jump', () => {
    expect(lookAt('downtown', 12).band).toBe('day');
    expect(lookAt('downtown', 0).band).toBe('night');
    expect(lookAt('downtown', 23.99).environment).toBeCloseTo(lookAt('downtown', 0).environment, 3);
    const before = lookAt('coastal', 18.4).grade.temperature;
    const after = lookAt('coastal', 18.6).grade.temperature;
    expect(Math.abs(after - before)).toBeLessThan(0.05);
  });

  it('has no fog in a room, and more on the coast than downtown', () => {
    expect(lookAt('interior', 14).fogDensity).toBe(0);
    expect(lookAt('coastal', 14).fogDensity).toBeGreaterThan(lookAt('downtown', 14).fogDensity);
    expect(DISTRICT_LOOKS.interior.lean.temperature).toBeGreaterThan(0);
  });

  it('never fogs grey: the fog carries the sky tint', () => {
    for (const hour of [0, 7, 12, 18.5, 20]) {
      const fog = lookAt('downtown', hour).fog;
      const [r, g, b] = [1, 3, 5].map((at) => parseInt(fog.slice(at, at + 2), 16));
      expect(Math.max(r ?? 0, g ?? 0, b ?? 0) - Math.min(r ?? 0, g ?? 0, b ?? 0)).toBeGreaterThan(
        8,
      );
    }
  });
});

describe('the grade', () => {
  it('changes nothing when neutral', () => {
    for (const rgb of [
      [0, 0, 0],
      [0.25, 0.5, 0.75],
      [1, 1, 1],
    ] as const) {
      const out = gradeColour(NEUTRAL_GRADE, rgb);
      out.forEach((v, i) => expect(v).toBeCloseTo(rgb[i] ?? 0, 6));
    }
  });

  it('bakes a table whose corners are the graded corners', () => {
    const size = GRADE_LUT_SIZE;
    const grade = lookAt('downtown', 18.5).grade;
    const lut = bakeGradeLut(grade, size);
    expect(lut).toHaveLength(size * size * size * 4);
    const white = (size * size * size - 1) * 4;
    const graded = gradeColour(grade, [1, 1, 1]).map((v) => Math.round(v * 255));
    expect([lut[white], lut[white + 1], lut[white + 2]]).toEqual(graded);
    const neutral = bakeGradeLut(NEUTRAL_GRADE, 4);
    const red = 3 * 4;
    expect([neutral[red], neutral[red + 1], neutral[red + 2]]).toEqual([255, 0, 0]);
  });

  it('warms at golden hour and cools at night', () => {
    const grey = [0.5, 0.5, 0.5] as const;
    const golden = gradeColour(lookAt('residential', 18.5).grade, grey);
    const night = gradeColour(lookAt('residential', 0).grade, grey);
    expect(golden[0]).toBeGreaterThan(golden[2]);
    expect(night[2]).toBeGreaterThan(night[0]);
  });
});

describe('the fitted sun shadow', () => {
  it('centres on the focus and snaps to whole texels, so it does not shimmer', () => {
    const a = fitShadow([10.01, 0, 5], [0.4, 0.8, 0.3], 24, 1024);
    const b = fitShadow([10.02, 0, 5], [0.4, 0.8, 0.3], 24, 1024);
    // A step smaller than a texel moves the box only along the sun's line, never across it.
    const sun = [0.4, 0.8, 0.3].map((v) => v / Math.hypot(0.4, 0.8, 0.3));
    const d = a.target.map((v, i) => v - (b.target[i] ?? 0));
    const across = [
      (d[1] ?? 0) * (sun[2] ?? 0) - (d[2] ?? 0) * (sun[1] ?? 0),
      (d[2] ?? 0) * (sun[0] ?? 0) - (d[0] ?? 0) * (sun[2] ?? 0),
      (d[0] ?? 0) * (sun[1] ?? 0) - (d[1] ?? 0) * (sun[0] ?? 0),
    ];
    expect(Math.hypot(...across)).toBeLessThan(1e-9);
    expect(Math.hypot(a.target[0] - 10, a.target[2] - 5)).toBeLessThan(0.1);
    expect(a.half).toBe(24);
    const toSun = [
      a.position[0] - a.target[0],
      a.position[1] - a.target[1],
      a.position[2] - a.target[2],
    ];
    expect(toSun[1]).toBeGreaterThan(0);
  });

  it('holds still while the player walks a step, and always covers the reach round them', () => {
    const sun: [number, number, number] = [0.4, 0.8, 0.3];
    const boxes = Array.from({ length: 200 }, (_, i) => {
      const focus: [number, number, number] = [i * 0.05, 0, 5];
      const fit = fitShadow(focus, sun, 24, 1024, 3);
      expect(Math.hypot(...fit.target.map((v, k) => v - (focus[k] ?? 0)))).toBeLessThan(
        Math.sqrt(3) * 1.5 + 1e-6,
      );
      expect(fit.half).toBe(25.5);
      return fit.target.join(' ');
    });
    /* Ten metres of walking in 200 frames: a handful of moves, not 200. */
    expect(new Set(boxes).size).toBeLessThan(12);
  });
});
