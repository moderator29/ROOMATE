/** The player turns, tips and pulls the view about by hand, everywhere: the lens is never inside a thing. */
import { describe, expect, it } from 'vitest';
import { INTERIORS, interiorSetting } from '@roomate/content';
import { insideAny } from './clearance.ts';
import { middles, Walk } from './walkThrough.testkit.ts';

const PLACES = [...new Map(Object.values(INTERIORS).map((one) => [one.id, one])).values()].filter(
  ({ id }) => interiorSetting(id).openAir !== true,
);

describe('with his own hand on the view', () => {
  it.each(PLACES.map((place) => [place.id, place] as const))('%s', (id, place) => {
    const spots = [
      ...middles(place),
      ...(id === 'forkyard' ? [{ id: 'plants', x: 11, z: 16 }] : []),
    ];
    for (const { x, z } of spots) {
      const walk = new Walk(place, { x, z, facing: 0 });
      for (const tilt of [-5, 5, 20, 40])
        for (let turn = 0; turn < 360; turn += 3) {
          walk.frame({ x: 0, z: 0, run: false }, { his: true, handTurn: 3, tilt });
          const { eye } = walk.lens;
          const where = `${x.toFixed(1)}, ${z.toFixed(1)} turned ${String(turn)} at ${String(tilt)}`;
          expect(insideAny(walk.room.boxes, eye.x, eye.y, eye.z, 0.04), where).toBe(false);
          expect(insideAny(walk.room.soft, eye.x, eye.y, eye.z, 0.06), where).toBe(false);
        }
      walk.done();
    }
  });
});
