/**
 * What the flat's props cost in draw calls, counted without a browser.
 *
 * `mergeParts` groups geometry by surface, colour and opacity together, and
 * every group it makes is one mesh and one draw call. So the number of
 * distinct groups the flat's props ask for *is* the prop-side draw-call
 * cost, and it can be counted from the builders alone — which matters here,
 * because this container has no GPU and nothing measured in it may be called
 * a frame rate.
 *
 * It stood at 48 before the living-room rebuild of 8 December and at 47
 * after it, the saving being the wooden plant stem that was the only part in
 * the flat painted `woodWarm` on the swaying `leaf` surface. The ceiling is
 * that 48: a prop may be rebuilt as richly as it likes, but inventing a
 * colour for one object is a draw call the whole flat pays, and it has to be
 * argued for here rather than slipped in.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { modelInRoom } from './drawnAs.ts';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';

/** What `mergeParts` keys its batches on. */
const groupsOfFlat = (): ReadonlySet<string> => {
  const groups = new Set<string>();
  for (const object of FLAT_3B.objects) {
    const built = BUILDERS[object.kind](object);
    /* Drawn from its own model: its built parts never reach the merge. */
    if (modelInRoom(object, built) !== undefined) continue;
    for (const part of built) {
      groups.add(`${part.surface ?? 'solid'}|${part.colour}|${String(part.opacity ?? 1)}`);
    }
  }
  return groups;
};

describe('what the flat costs to draw', () => {
  it('asks for no more merged materials than it did before the rebuild', () => {
    // 49 since the interior kit (14 December): the flat lost its bunting, its
    // slogan sign and its clock and gained black-framed glazing, ceiling
    // lights, a fan and air conditioning, net one batch. Its floors left this
    // count altogether for the kit's own textured meshes.
    // 56 since the material swap (same night): an interior's swap is keyed on
    // colour, so every prop colour now has its own hex (`palette.test.ts`),
    // and porcelain, the book spines and the curtain band stopped sharing a
    // batch with the fridge, the bunting and the rug.
    // 58 since the real surfaces (15 December): the plaster and the oak
    // slats are a material each, and every kit wall now draws in one.
    // 51 since 23 December, and counted truly: a thing drawn from its own
    // model never reached the merge, and used to be counted here all the same.
    expect(groupsOfFlat().size).toBeLessThanOrEqual(51);
  });
});
