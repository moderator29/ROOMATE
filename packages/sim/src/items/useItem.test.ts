import { describe, expect, it } from 'vitest';
import { NEEDS } from '@roomate/content';
import { useItem, usableItems } from './useItem.js';
import { createNeeds } from '../needs/needs.js';

describe('using something you bought', () => {
  it('fills the need the item is for and spends one', () => {
    const needs = createNeeds({ hunger: 20 });
    const result = useItem(needs, { 'instant-noodles': 2 }, 'instant-noodles');
    if (!result.ok) throw new Error(result.reason);
    expect(result.effects.needs.hunger).toBe(54);
    expect(result.effects.owned['instant-noodles']).toBe(1);
    expect(result.effects.wasLast).toBe(false);
    expect(result.effects.line.split(' ').length).toBeLessThanOrEqual(12);
  });

  it('removes the entry when the last one goes, rather than leaving a zero', () => {
    const result = useItem(createNeeds({ energy: 30 }), { 'good-coffee': 1 }, 'good-coffee');
    if (!result.ok) throw new Error(result.reason);
    expect(result.effects.wasLast).toBe(true);
    expect('good-coffee' in result.effects.owned).toBe(false);
  });

  it('refuses when you are carrying none', () => {
    const result = useItem(createNeeds(), {}, 'instant-noodles');
    expect(result.ok).toBe(false);
  });

  it('refuses a keepsake: a rug is not a snack', () => {
    const result = useItem(createNeeds(), { 'hall-rug': 1 }, 'hall-rug');
    expect(result.ok).toBe(false);
  });

  it('refuses an item the shop has never heard of', () => {
    const result = useItem(createNeeds(), { 'ghost-item': 3 }, 'ghost-item');
    expect(result.ok).toBe(false);
  });

  it('will not spend one for nothing when the need is already full', () => {
    // The whole point of the gate: a full raccoon who taps Eat keeps the
    // noodles. Losing one for no change is what a player never forgives.
    const full = createNeeds({ hunger: NEEDS.max });
    const result = useItem(full, { 'instant-noodles': 1 }, 'instant-noodles');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason.length).toBeGreaterThan(0);
  });

  it('still allows it when only one of the item s needs has room', () => {
    const result = useItem(
      createNeeds({ hunger: NEEDS.max, sanity: 40 }),
      { 'biscuit-tin': 1 },
      'biscuit-tin',
    );
    if (!result.ok) throw new Error(result.reason);
    expect(result.effects.needs.hunger).toBe(NEEDS.max);
    expect(result.effects.needs.sanity).toBe(49);
  });

  it('never pushes a need past the top of its bar', () => {
    const result = useItem(
      createNeeds({ hunger: 95 }),
      { 'instant-noodles': 1 },
      'instant-noodles',
    );
    if (!result.ok) throw new Error(result.reason);
    expect(result.effects.needs.hunger).toBe(NEEDS.max);
  });

  it('leaves the needs it does not name alone', () => {
    const before = createNeeds({ hunger: 40, hygiene: 33 });
    const result = useItem(before, { 'instant-noodles': 1 }, 'instant-noodles');
    if (!result.ok) throw new Error(result.reason);
    expect(result.effects.needs.hygiene).toBe(before.hygiene);
  });

  it('does not change what it was given', () => {
    const needs = createNeeds({ hunger: 10 });
    const owned = { 'instant-noodles': 2 };
    useItem(needs, owned, 'instant-noodles');
    expect(needs.hunger).toBe(10);
    expect(owned['instant-noodles']).toBe(2);
  });

  it('lists only what can actually be used', () => {
    expect(usableItems({ 'instant-noodles': 1, 'hall-rug': 1, 'good-coffee': 0 })).toEqual([
      'instant-noodles',
    ]);
  });
});
