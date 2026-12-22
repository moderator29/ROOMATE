/**
 * Whatever a player is offered to sit or lie on has somewhere to do it.
 *
 * A verb whose clip is a sit, on a piece with no resting place, sits him down
 * on nothing beside it: no error, only a raccoon squatting in the air. That
 * is how every toilet in the city was until 22 December. This asks every
 * home and public place, and names what is still without one.
 */

import { describe, expect, it } from 'vitest';
import { INTERACTIONS, INTERIORS, KIND_POINTS, type InteriorObjectDef } from '@roomate/content';
import { restFrameFor } from './rest.js';

/**
 * Still without: each is a verb on something that is not itself a seat, and
 * wants the seat beside it (a desk's chair, the sofa facing the set), or a
 * sofa with no place to lie. Take a line out when it is put right.
 */
const WITHOUT: readonly string[] = ['desk sit', 'lamp sit', 'sofa lie', 'table sit', 'tv sit'];

interface Offered {
  readonly name: string;
  readonly object: InteriorObjectDef;
  readonly anim: 'sit' | 'lie';
}

function offered(): Offered[] {
  return Object.entries(INTERIORS).flatMap(([place, { objects }]) =>
    objects
      .filter(({ verbs }) => (verbs?.length ?? 0) > 0)
      .flatMap((object) =>
        INTERACTIONS.flatMap(({ id, kinds, anim }) =>
          (anim === 'sit' || anim === 'lie') && kinds.includes(object.kind)
            ? [{ name: `${place}/${object.id} ${id}`, object, anim }]
            : [],
        ),
      ),
  );
}

describe('every seat a player is offered', () => {
  const all = offered();

  it('is looked for in every place there is', () => {
    expect(all.length).toBeGreaterThan(50);
  });

  it('has somewhere to sit or lie, but for the ones named', () => {
    const missing = new Set(
      all
        .filter(({ object, anim }) => restFrameFor(object, anim, 0) === undefined)
        .map(({ object, anim }) => `${object.kind} ${anim}`),
    );
    expect([...missing].sort()).toEqual(WITHOUT);
  });

  it('sits him on every toilet, at the height the one table of seats says', () => {
    const toilets = Object.entries(INTERIORS).flatMap(([place, { objects }]) =>
      objects.filter(({ kind }) => kind === 'toilet').map((object) => ({ place, object })),
    );
    const seat = KIND_POINTS.toilet?.find(({ use }) => use === 'seat');
    expect(toilets.length).toBeGreaterThan(4);
    for (const { place, object } of toilets) {
      const frame = restFrameFor(object, 'sit', 0);
      const name = `${place}/${object.id}`;
      expect(frame, name).toBeDefined();
      if (frame === undefined) continue;
      /* On it, not beside it, and facing the way it does. */
      const off = Math.hypot(frame.head.x - object.x, frame.head.z - object.z);
      expect(off, name).toBeLessThan(object.depth / 2);
      expect(Math.cos(frame.facing - (object.rotation * Math.PI) / 180), name).toBeCloseTo(1, 6);
      expect(frame.origin.y, name).toBeCloseTo((seat?.surfaceY ?? 0) - 0.2, 6);
    }
  });
});
