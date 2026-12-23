import { expect, it } from 'vitest';
import { FLAT_3B, type InteriorDef } from '@roomate/content';
import { layFineGrid, navGridFor, routeBetween } from './navigate.js';

/** A home of its own: the same rooms, with a list of things nobody has seen before. */
const laidOut = (objects: InteriorDef['objects'] = [...FLAT_3B.objects]): InteriorDef => ({
  ...FLAT_3B,
  objects,
});
const steps = (home: InteriorDef): number => [...layFineGrid(home)].length;

it('is laid a row at a time, once for a home, and again when it is laid out anew', () => {
  const home = laidOut();
  expect(steps(home)).toBeGreaterThan(100);
  expect(steps(home)).toBe(0);
  expect(steps(laidOut())).toBeGreaterThan(100);
});

it('gives the same way through as one laid all at once', () => {
  const [ahead, atOnce] = [laidOut(), laidOut()];
  steps(ahead);
  for (const to of FLAT_3B.spawnPoints)
    for (const from of FLAT_3B.spawnPoints)
      expect(routeBetween(ahead, from, to)).toEqual(routeBetween(atOnce, from, to));
});

it('keeps the ordinary floor with the furniture too', () => {
  const home = laidOut();
  expect(navGridFor(home)).toBe(navGridFor(home));
  /* The same home by name with a wardrobe less: its old floor said the way was blocked. */
  const emptier = laidOut(home.objects.slice(1));
  expect(navGridFor(emptier)).not.toBe(navGridFor(home));
});
