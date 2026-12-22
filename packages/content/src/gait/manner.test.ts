import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../characters.js';
import { CARRY_WEIGHT, GAIT_MANNER, PLAIN_MANNER, ladenManner } from './manner.js';

describe('each raccoon walks his own way', () => {
  it('has a manner for every member of the cast, inside what the shared clips can carry', () => {
    expect(Object.keys(GAIT_MANNER).sort()).toEqual(CHARACTERS.map((c) => c.id).sort());
    for (const character of CHARACTERS) {
      const own = GAIT_MANNER[character.id];
      expect(own.quick, character.id).toBeGreaterThanOrEqual(0.8);
      expect(own.quick, character.id).toBeLessThanOrEqual(1.2);
      expect(own.long, character.id).toBeGreaterThanOrEqual(0.9);
      expect(own.long, character.id).toBeLessThanOrEqual(1.1);
      expect(Math.abs(own.lean), character.id).toBeLessThanOrEqual(8);
      expect(Math.abs(own.roll), character.id).toBeLessThanOrEqual(8);
      expect(own.heft, character.id).toBeLessThanOrEqual(6);
      expect(Math.abs(own.head), character.id).toBeLessThanOrEqual(8);
      expect(Math.abs(own.wide), character.id).toBeLessThanOrEqual(0.04);
    }
  });

  it('gives no two of them the same walk', () => {
    const seen = new Set(CHARACTERS.map((c) => JSON.stringify(GAIT_MANNER[c.id])));
    expect(seen.size).toBe(CHARACTERS.length);
    expect(seen.has(JSON.stringify(PLAIN_MANNER))).toBe(false);
  });

  it('is the walk the founder named for the four he named', () => {
    const { boss, rider, gymbro, nightowl } = GAIT_MANNER;
    /* Boss: a heavy roll. The most roll of anybody, slow, little bounce. */
    for (const character of CHARACTERS) {
      expect(boss.heft).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].heft);
      expect(boss.roll).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].roll);
      /* Rider: a quick step. The quickest of anybody. */
      expect(rider.quick).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].quick);
      /* Gym Bro: a wide swagger. The widest feet and the biggest arm swing. */
      expect(gymbro.wide).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].wide);
      expect(gymbro.armSwing).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].armSwing);
      /* Night Owl: a slouch. The most forward and the lowest head. */
      expect(nightowl.lean).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].lean);
      expect(nightowl.head).toBeGreaterThanOrEqual(GAIT_MANNER[character.id].head);
    }
    expect(boss.quick).toBeLessThan(1);
    expect(boss.bounce).toBeLessThan(1);
  });
});

describe('with something heavy in his arms', () => {
  it('leans back against it and stops swinging, and keeps his own steps', () => {
    for (const own of Object.values(GAIT_MANNER)) {
      const laden = ladenManner(own, CARRY_WEIGHT['bin-bag'] ?? 0);
      expect(laden.lean).toBeLessThan(own.lean - 4);
      expect(laden.armSwing).toBeLessThan(own.armSwing / 2);
      expect(laden.roll).toBeGreaterThan(own.roll);
      expect([laden.quick, laden.long, laden.wide]).toEqual([own.quick, own.long, own.wide]);
    }
  });

  it('is nothing for a mug', () => {
    expect(ladenManner(GAIT_MANNER.boss, CARRY_WEIGHT.mug ?? 0)).toBe(GAIT_MANNER.boss);
  });
});
