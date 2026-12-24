import { expect, it } from 'vitest';
import { Structure } from './structure.ts';
import { inStretches } from './stretches.ts';

it('cuts a long structure without losing any of it', () => {
  const s = new Structure();
  for (let x = -500; x <= 500; x += 50) s.box('dark', [x, 1, 0], [2, 2, 2]);
  const whole = s.build().get('dark');
  if (whole === undefined) throw new Error('nothing built');
  const count = whole.getAttribute('position').count;
  const pieces = inStretches(whole, [-100, 100]);
  expect(pieces).toHaveLength(3);
  expect(pieces.reduce((sum, g) => sum + g.getAttribute('position').count, 0)).toBe(count);
  const [west, middle, east] = pieces.map((g) => {
    g.computeBoundingBox();
    return g.boundingBox;
  });
  expect(west?.max.x).toBeLessThan(-90);
  expect(middle?.min.x).toBeGreaterThan(-110);
  expect(middle?.max.x).toBeLessThan(110);
  expect(east?.min.x).toBeGreaterThan(90);
});
