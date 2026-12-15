import { describe, expect, it } from 'vitest';
import { PROP_KIT, propKitEntry } from './kit.js';

describe('the prop kit', () => {
  it('names every prop once, by a kit id and a matching gallery id', () => {
    const ids = PROP_KIT.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of PROP_KIT) {
      expect(entry.id).toMatch(/^kit\/[a-z]+\/[a-z0-9-]+$/);
      expect(entry.tags).toContain(entry.group);
    }
  });

  it('measures every prop in real metres: nothing tiny, nothing indoors taller than a room', () => {
    for (const entry of PROP_KIT) {
      // Street furniture (a square's clock, a lamp) may stand taller than a flat's ceiling.
      const largest = entry.group === 'street' ? 6 : 3;
      for (const side of entry.footprint) {
        expect(side, entry.id).toBeGreaterThan(0.005);
        expect(side, entry.id).toBeLessThan(largest);
      }
    }
  });

  it('finds a prop by either id', () => {
    const first = PROP_KIT[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(propKitEntry(first.id)).toBe(first);
    expect(propKitEntry(first.gallery)).toBe(first);
  });
});
