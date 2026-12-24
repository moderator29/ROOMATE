/**
 * Whoever rides the train has his knees over the front of his seat.
 *
 * On 24 December the Boss's legs went down through the cushion with his toes
 * out of its front: the ride sat all twenty with one clip, keyed for one leg.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS, RAIL_SEAT } from '@roomate/content';
import { loadBody } from '../../../scene/clips/posedBody.testkit.ts';
import { railSeatFrame } from './railSeat.ts';

/** The toe joint is this far over the sole at most, in the thickest shoe, metres. */
const SHOE_M = 0.08;

describe('a place on the train', () => {
  it.each(CHARACTERS.flatMap(({ id, model }) => (model === undefined ? [] : [{ id, model }])))(
    'has $id with his feet on the floor in front of it',
    async ({ model }) => {
      const body = await loadBody(model);
      const { toes } = body.sit(railSeatFrame(0, 0, 0));
      expect(toes.length).toBe(2);
      for (const { y, z } of toes) {
        expect(z).toBeGreaterThan(RAIL_SEAT.depthM / 2);
        expect(y).toBeGreaterThan(-0.01);
        expect(y).toBeLessThan(SHOE_M);
      }
    },
    30_000,
  );
});
