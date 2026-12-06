import { describe, expect, it } from 'vitest';
import {
  ancestorOfKind,
  ancestryOf,
  childOf,
  commonAncestor,
  contains,
  isPlaceId,
  kindOf,
  leafOf,
  parentOf,
  placeId,
} from './address.js';

const FLAT = placeId(
  'mainland',
  'riverside',
  'market-row',
  'block-a',
  'number-14',
  'f3',
  'flat-3b',
);

describe('place ids', () => {
  it('reads a kind straight off the depth', () => {
    expect(kindOf(placeId('mainland'))).toBe('country');
    expect(kindOf(placeId('mainland', 'riverside'))).toBe('city');
    expect(kindOf(FLAT)).toBe('unit');
    expect(kindOf(childOf(FLAT, 'kitchen'))).toBe('room');
  });

  it('refuses anything that would not round-trip', () => {
    expect(isPlaceId('Mainland')).toBe(false);
    expect(isPlaceId('main land')).toBe(false);
    expect(isPlaceId('')).toBe(false);
    expect(isPlaceId('a/b/c/d/e/f/g/h/i')).toBe(false);
    expect(() => placeId('mainland', 'River Side')).toThrow();
  });

  it('walks up without a lookup table', () => {
    expect(leafOf(FLAT)).toBe('flat-3b');
    expect(parentOf(FLAT)).toBe('mainland/riverside/market-row/block-a/number-14/f3');
    expect(parentOf(placeId('mainland'))).toBeNull();
    expect(ancestryOf(FLAT)).toHaveLength(7);
    expect(ancestorOfKind(FLAT, 'city')).toBe('mainland/riverside');
    expect(ancestorOfKind(FLAT, 'room')).toBeNull();
  });

  it('knows what holds what', () => {
    const other = placeId('mainland', 'riverside', 'market-row', 'block-b');
    expect(contains(placeId('mainland', 'riverside'), FLAT)).toBe(true);
    expect(contains(other, FLAT)).toBe(false);
    expect(commonAncestor(FLAT, other)).toBe('mainland/riverside/market-row');
    expect(commonAncestor(FLAT, placeId('elsewhere'))).toBeNull();
  });

  it('does not mistake a sibling prefix for a child', () => {
    const block = placeId('mainland', 'riverside', 'market-row', 'block-a');
    const decoy = placeId('mainland', 'riverside', 'market-row', 'block-ab');
    expect(contains(block, decoy)).toBe(false);
  });
});
