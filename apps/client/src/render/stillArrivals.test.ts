import { expect, it } from 'vitest';
import { Arrivals } from './stillArrivals.ts';

it('draws a room filling up in well under half the draws of a new map for each piece', () => {
  const arrivals = new Arrivals();
  let baked = 110;
  let here = baked;
  let draws = 0;
  let everyTime = 0;
  /* Fifty pieces, one every fourth frame, and a few seconds after. */
  for (let frame = 0; frame < 500; frame += 1) {
    if (frame % 4 === 0 && frame < 200) {
      here += 1;
      everyTime += here;
    }
    if (here === baked) continue;
    if (arrivals.canWait(here - baked, here)) {
      draws += here - baked;
      continue;
    }
    arrivals.joined();
    baked = here;
    draws += here;
  }
  expect(baked).toBe(160);
  expect(draws).toBeLessThan(everyTime * 0.4);
});

it('joins even a single newcomer in the end', () => {
  const arrivals = new Arrivals();
  let frames = 0;
  while (arrivals.canWait(1, 21)) frames += 1;
  expect(frames).toBe(20);
});
