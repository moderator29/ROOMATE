import { describe, expect, it } from 'vitest';
import { AIRPORT_NIGHT_FRONT } from '@roomate/content';
import { frontSpan, nightStreaks } from './nightStreaks.ts';

describe('nightStreaks', () => {
  const streaks = nightStreaks();
  const [x0, x1] = frontSpan();

  it('keeps every streak on the kerb in front of the hall', () => {
    expect(streaks.length).toBeGreaterThan(10);
    for (const s of streaks) {
      expect(s.x).toBeGreaterThanOrEqual(x0);
      expect(s.x).toBeLessThanOrEqual(x1);
      expect(s.weight).toBeGreaterThan(0);
      expect(s.weight).toBeLessThanOrEqual(1);
    }
  });

  it('lays a yellow streak for each zone post and a red one for no waiting', () => {
    const colours = new Set(streaks.map((s) => s.colour));
    expect(colours.has(AIRPORT_NIGHT_FRONT.streaks.yellow)).toBe(true);
    expect(colours.has(AIRPORT_NIGHT_FRONT.streaks.red)).toBe(true);
    expect(colours.has(AIRPORT_NIGHT_FRONT.streaks.orange)).toBe(true);
  });
});
