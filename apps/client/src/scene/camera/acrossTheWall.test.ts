import { expect, it } from 'vitest';
import type { Standing } from './foregroundFade.ts';
import { acrossTheWall, type SeenThrough } from './acrossTheWall.ts';

/** The bathroom's wall to the bedroom east of it, a raccoon in the bathroom and the lens south-east of him. */
const WALL: SeenThrough = { from: [12, 6], to: [12, 9] };
const HIM = [10.5, 0, 7.8] as const;
const EYE = [14.2, 2.4, 11.5] as const;

const thing = (x: number, z: number, top: number): Standing => ({
  x,
  z,
  halfWidth: 0.4,
  halfDepth: 0.4,
  turn: 0,
  base: 0,
  top,
  hung: false,
});

it('clears the bed end next door that would be drawn over the bathroom floor', () => {
  expect(acrossTheWall(thing(12.6, 8.4, 1), EYE, HIM, [WALL])).toBe(true);
});

it('leaves a piece next door that covers only its own floor', () => {
  expect(acrossTheWall(thing(14.3, 7, 0.4), EYE, HIM, [WALL])).toBe(false);
});

it('leaves his own room, and an open room, as they are', () => {
  expect(acrossTheWall(thing(11.4, 8.5, 1), EYE, HIM, [WALL])).toBe(false);
  expect(acrossTheWall(thing(12.6, 8.4, 1), EYE, HIM, [])).toBe(false);
});

it('counts a piece taller than the lens as covering all behind it', () => {
  expect(acrossTheWall(thing(12.6, 8.4, 2.6), EYE, HIM, [WALL])).toBe(true);
});
