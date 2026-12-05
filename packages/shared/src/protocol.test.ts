import { describe, expect, it } from 'vitest';
import {
  joinOptionsSchema,
  moveIntentSchema,
  roomCodeSchema,
  playerNameSchema,
} from './protocol.js';

describe('room codes', () => {
  it('accepts four allowed letters', () => {
    expect(roomCodeSchema.safeParse('BCDF').success).toBe(true);
  });

  it('refuses the wrong length, lower case, vowels and look-alike letters', () => {
    for (const bad of ['BCD', 'BCDFG', 'bcdf', 'BC1F', 'AIOD', 'BCDQ']) {
      expect(roomCodeSchema.safeParse(bad).success, `${bad} should be refused`).toBe(false);
    }
  });
});

describe('player names', () => {
  it('accepts ordinary and non-Latin names', () => {
    for (const good of ['Sam', "O'Hara", 'Ana-Lu', 'さくら']) {
      expect(playerNameSchema.safeParse(good).success, good).toBe(true);
    }
  });

  it('refuses empty, overlong and markup-bearing names', () => {
    for (const bad of ['', '   ', 'x'.repeat(17), '<script>', 'a;b']) {
      expect(playerNameSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('move intents', () => {
  it('accepts a normal input', () => {
    expect(moveIntentSchema.safeParse({ seq: 1, x: 0.5, z: -1, run: false }).success).toBe(true);
  });

  it('refuses out-of-range, non-finite and negative sequence values', () => {
    const bad = [
      { seq: 1, x: 2, z: 0, run: false },
      { seq: 1, x: Number.NaN, z: 0, run: false },
      { seq: 1, x: Number.POSITIVE_INFINITY, z: 0, run: false },
      { seq: -1, x: 0, z: 0, run: false },
      { seq: 1.5, x: 0, z: 0, run: false },
    ];
    for (const input of bad) {
      expect(moveIntentSchema.safeParse(input).success, JSON.stringify(input)).toBe(false);
    }
  });
});

describe('join options', () => {
  it('allows joining without a code, to create a room', () => {
    expect(joinOptionsSchema.safeParse({ characterId: 'boss', name: 'Sam' }).success).toBe(true);
  });

  it('refuses an unknown character', () => {
    expect(joinOptionsSchema.safeParse({ characterId: 'dog', name: 'Sam' }).success).toBe(false);
  });
});
