import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { bathroomWet, TONES, toneWeights } from './roomTone.ts';

/** The middle of a room, where its own bed should be the only one playing. */
function centre(id: string): { x: number; z: number } {
  const room = FLAT_3B.rooms.find((candidate) => candidate.id === id);
  if (!room) throw new Error(`no room ${id}`);
  return { x: (room.x[0] + room.x[1]) / 2, z: (room.z[0] + room.z[1]) / 2 };
}

function sum(weights: Readonly<Record<string, number>>): number {
  return TONES.reduce((total, tone) => total + (weights[tone] ?? 0), 0);
}

describe('toneWeights', () => {
  it('always hands out exactly one bed, wherever the raccoon stands', () => {
    for (let x = -1; x <= 13; x += 0.5) {
      for (let z = -1; z <= 10; z += 0.5) {
        expect(sum(toneWeights(x, z))).toBeCloseTo(1, 5);
      }
    }
  });

  it('plays the kitchen in the kitchen and the bathroom in the bathroom', () => {
    const kitchen = centre('kitchen');
    expect(toneWeights(kitchen.x, kitchen.z).toneKitchen).toBeGreaterThan(0.95);
    const bathroom = centre('bathroom');
    expect(toneWeights(bathroom.x, bathroom.z).toneBathroom).toBeGreaterThan(0.95);
    const living = centre('living');
    expect(toneWeights(living.x, living.z).toneRoom).toBeGreaterThan(0.95);
  });

  it('cross-fades through the kitchen doorway instead of switching', () => {
    // The wall between the living room and the kitchen stands at x = 8.
    const z = 3;
    const before = toneWeights(7.4, z);
    const inside = toneWeights(8.6, z);
    expect(before.toneKitchen).toBeGreaterThan(0.2);
    expect(before.toneKitchen).toBeLessThan(0.5);
    expect(inside.toneKitchen).toBeGreaterThan(0.5);
    expect(inside.toneKitchen).toBeLessThan(0.8);
    // And the hand-over is monotonic: no step, no dip in the middle.
    let last = 0;
    for (let x = 6.8; x <= 9.2; x += 0.1) {
      const now = toneWeights(x, z).toneKitchen;
      expect(now).toBeGreaterThanOrEqual(last - 1e-9);
      last = now;
    }
  });

  it('keeps the bathroom audible a step before the door', () => {
    // The bathroom's north edge is z = 6; the corridor runs above it.
    expect(toneWeights(10.5, 5.6).toneBathroom).toBeGreaterThan(0.1);
    // ...and inaudible from the far end of the flat.
    expect(toneWeights(1, 2).toneBathroom).toBe(0);
  });

  it('opens the reverb inside the bathroom and nowhere through its walls', () => {
    const bathroom = centre('bathroom');
    expect(bathroomWet(bathroom.x, bathroom.z)).toBe(1);
    // Stepping in from the corridor: half open in the doorway.
    expect(bathroomWet(10.5, 5.75)).toBeCloseTo(0.5, 1);
    // The balcony is next door behind a wall, and must stay dry.
    expect(bathroomWet(8.2, 7.5)).toBe(0);
  });
});
