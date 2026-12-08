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
import { BUILDERS } from './registry.ts';

/** What `mergeParts` keys its batches on. */
const groupsOfFlat = (): ReadonlySet<string> => {
  const groups = new Set<string>();
  for (const object of FLAT_3B.objects) {
    for (const part of BUILDERS[object.kind](object)) {
      groups.add(`${part.surface ?? 'solid'}|${part.colour}|${String(part.opacity ?? 1)}`);
    }
  }
  return groups;
};

describe('what the flat costs to draw', () => {
  it('asks for no more merged materials than it did before the rebuild', () => {
    expect(groupsOfFlat().size).toBeLessThanOrEqual(48);
  });
});
