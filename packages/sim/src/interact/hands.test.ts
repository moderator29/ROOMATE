import { describe, expect, it } from 'vitest';
import { FLAT_3B, INTERACTIONS, PICKED_UP, TAKEN_ALONG } from '@roomate/content';
import { interactSpot } from './interact.js';
import { stillInHand, takenAlong } from './hands.js';

const spotOf = (id: string): { x: number; z: number } => {
  const object = FLAT_3B.objects.find((o) => o.id === id);
  if (object === undefined) throw new Error(`no ${id}`);
  return interactSpot(object);
};

describe('what he takes along', () => {
  it('is a thing he picked up, put down at something the flat has', () => {
    for (const [id, taken] of Object.entries(TAKEN_ALONG)) {
      expect(INTERACTIONS.some((def) => def.id === id)).toBe(true);
      expect(PICKED_UP[id]).toBe(taken.tool);
      expect(FLAT_3B.objects.some((object) => object.kind === taken.downAt)).toBe(true);
    }
    expect(takenAlong('sweep-floor')).toBeNull();
  });

  it('is the bin bag, from the kitchen all the way to the front door', () => {
    const bag = takenAlong('bins-out');
    if (bag === null) throw new Error('no bag');
    const [from, to] = [spotOf('bin-bag'), spotOf('door-front')];
    const at = (share: number): { x: number; z: number } => ({
      x: from.x + (to.x - from.x) * share,
      z: from.z + (to.z - from.z) * share,
    });
    expect(stillInHand(bag, at(0), FLAT_3B.objects)).toBe(bag);
    expect(stillInHand(bag, at(0.5), FLAT_3B.objects)).toBe(bag);
    expect(stillInHand(bag, at(1), FLAT_3B.objects)).toBeNull();
  });
});
