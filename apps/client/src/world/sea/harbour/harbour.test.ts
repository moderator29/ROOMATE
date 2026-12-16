import { describe, expect, it } from 'vitest';
import { BOARDING, BOAT_NAMES, BOAT_SPECS, HARBOUR, SEA_WAKE } from '@roomate/content';
import { BOARDING_CYCLE, boardingPose } from './boarding.ts';
import { harbourBerths, harbourLamps, isDark, registration } from './harbourLayout.ts';

describe('the harbour layout', () => {
  const berths = harbourBerths();

  it('fills the pontoon with more than one kind of boat', () => {
    const kinds = new Set(berths.map((b) => b.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(4);
    expect(berths.length).toBeGreaterThan(20);
  });

  it('names every boat from the list and registers it in the port mark', () => {
    for (const b of berths) {
      expect(BOAT_NAMES).toContain(b.name);
      expect(b.registration).toMatch(/^GP \d{3}$/);
    }
    expect(registration(3)).toBe(registration(3));
  });

  it('leaves the staged speedboat its berth by the gangway', () => {
    const half = HARBOUR.pontoon.fingerEvery / 2;
    expect(
      berths.some((b) => Math.abs(b.x - BOARDING.berthX) < half && b.z < HARBOUR.pontoon.spineZ),
    ).toBe(false);
  });

  it('keeps the landward boats clear of the quay', () => {
    for (const b of berths.filter((x) => x.z > HARBOUR.pontoon.spineZ)) {
      expect(b.z + BOAT_SPECS[b.kind].length / 2).toBeLessThan(HARBOUR.apron.quayZ);
    }
  });

  it('lights the quay, the mole and the pier', () => {
    expect(harbourLamps().length).toBeGreaterThan(20);
  });

  it('letters a dark hull light and a light hull dark', () => {
    expect(isDark('#1f3550')).toBe(true);
    expect(isDark('#f3f1ea')).toBe(false);
  });
});

describe('the staged boarding', () => {
  it('only moves the boat with both of them sat in it', () => {
    for (let s = 0; s < BOARDING_CYCLE; s += 0.5) {
      const pose = boardingPose(s);
      if (pose.boat.under > 0) expect(pose.people.every((p) => p.sitting)).toBe(true);
    }
  });

  it('repeats every cycle, the same on every device', () => {
    const a = boardingPose(37.5);
    const b = boardingPose(37.5 + BOARDING_CYCLE * 3);
    expect(b.boat.x).toBeCloseTo(a.boat.x, 6);
    expect(b.people[0]?.z).toBeCloseTo(a.people[0]?.z ?? 0, 6);
  });

  it('keeps the wake count the water can read', () => {
    expect(SEA_WAKE.max).toBeGreaterThanOrEqual(4);
  });
});
