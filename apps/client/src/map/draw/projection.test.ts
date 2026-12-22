import { describe, expect, it } from 'vitest';
import { lightAt, paletteAt } from './colours.ts';
import {
  nearness,
  plainFrame,
  projectorOf,
  screenHeading,
  toGround,
  toScreen,
} from './projection.ts';

const FRAME = { width: 390, height: 844, left: 0, right: 0, top: 60, bottom: 120 };

describe('the projection', () => {
  it('finds its way back from a finger to the ground, turned and tilted', () => {
    for (const bearing of [0, 0.35, -1.2, 3]) {
      for (const tilt of [0, 0.7, 1]) {
        const p = projectorOf({ cx: 40, cz: -90, scale: 0.37, bearing, tilt }, FRAME);
        const there = toScreen(p, { x: 312, z: -45 });
        const back = toGround(p, there);
        expect(back.x).toBeCloseTo(312, 6);
        expect(back.z).toBeCloseTo(-45, 6);
      }
    }
  });

  it('puts the point it looks at in the middle of the free screen', () => {
    const p = projectorOf({ cx: 40, cz: -90, scale: 2, bearing: 0.4, tilt: 0.6 }, FRAME);
    const at = toScreen(p, { x: 40, z: -90 });
    expect(at.x).toBeCloseTo(195);
    expect(at.y).toBeCloseTo(60 + (844 - 180) / 2);
  });

  it('with no turn and no tilt is a plain plan: north up, east right', () => {
    const p = projectorOf({ cx: 0, cz: 0, scale: 4, bearing: 0, tilt: 0 }, plainFrame(400, 400));
    expect(toScreen(p, { x: 10, z: -20 })).toEqual({ x: 240, y: 120 });
    expect(nearness(p, 0, 10)).toBeGreaterThan(nearness(p, 0, -10));
    /* Heading 0 is +z, south: down the screen. */
    expect(Math.abs(screenHeading(p, 0))).toBeCloseTo(Math.PI);
  });
});

describe('the hour on the map', () => {
  it('is day at noon, night at midnight, and warm between', () => {
    expect(lightAt(12 * 60, 'bright').night).toBe(0);
    expect(lightAt(0, 'bright').night).toBe(1);
    const evening = Array.from(
      { length: 72 },
      (_, k) => lightAt((15 + k / 12) * 60, 'bright').glow,
    );
    expect(Math.max(...evening)).toBeGreaterThan(0.8);
  });

  it('gives every token a colour a canvas can read, at any hour', () => {
    for (const hour of [0, 6, 12, 19]) {
      const { tokens } = paletteAt(lightAt(hour * 60, 'rain'));
      const { area, ...flat } = tokens;
      for (const colour of [...Object.values(area), ...Object.values(flat)])
        expect(colour).toMatch(/^(#[0-9a-f]{6}|rgba\(\d+, \d+, \d+, [\d.]+\))$/);
    }
  });
});
