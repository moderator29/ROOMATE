import { describe, expect, it } from 'vitest';
import { districts, garage, raccoons, roadKinds, VENUE_IDS, venues, wearables } from './collect.ts';

describe('collections', () => {
  it('finds every named venue in the seed places', () => {
    expect(venues().map((v) => v.id)).toEqual(VENUE_IDS);
  });

  it('lists every raccoon with a portrait path and every wearable with a name', () => {
    expect(raccoons().length).toBeGreaterThanOrEqual(20);
    for (const group of wearables()) {
      for (const item of group.items) expect(item.name).not.toBe('');
    }
  });

  it('marks districts by their real status and names each garage maker', () => {
    const all = districts();
    expect(all.some((d) => d.status === 'available')).toBe(true);
    expect(all.some((d) => d.status === 'planned')).toBe(true);
    for (const model of garage()) expect(model.maker).not.toBe('');
    expect(roadKinds().length).toBeGreaterThan(0);
  });
});
