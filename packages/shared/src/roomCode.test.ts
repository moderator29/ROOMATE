import { describe, expect, it } from 'vitest';
import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  isUsableRoomCode,
  mintRoomCode,
  normaliseRoomCode,
} from './roomCode.js';

describe('the room code alphabet', () => {
  it('has no vowels and no look-alike letters', () => {
    for (const letter of 'AEIOUYQ') {
      expect(ROOM_CODE_ALPHABET.includes(letter), letter).toBe(false);
    }
  });

  it('is long enough to be unguessable', () => {
    expect(ROOM_CODE_ALPHABET.length ** ROOM_CODE_LENGTH).toBeGreaterThan(100_000);
  });
});

describe('isUsableRoomCode', () => {
  it('accepts a plain code', () => {
    expect(isUsableRoomCode('BCDF')).toBe(true);
  });

  it('refuses vowels, the wrong length, one repeated letter and denied fragments', () => {
    for (const bad of ['BCDA', 'BCD', 'BCDFG', 'BBBB', 'FCKS', 'SSHT']) {
      expect(isUsableRoomCode(bad), bad).toBe(false);
    }
  });
});

describe('mintRoomCode', () => {
  it('only ever mints usable codes', () => {
    let seed = 1;
    const random = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 2000; i += 1) {
      expect(isUsableRoomCode(mintRoomCode(random))).toBe(true);
    }
  });

  it('gives up loudly rather than return an unusable code', () => {
    // A source stuck at its top value can only ever produce ZZZZ, which the
    // one-repeated-letter rule refuses.
    expect(() => mintRoomCode(() => 0.999999999)).toThrow();
  });
});

describe('normaliseRoomCode', () => {
  it('cleans up what a thumb types', () => {
    expect(normaliseRoomCode(' bc-df ')).toBe('BCDF');
    expect(normaliseRoomCode('bcdfgh')).toBe('BCDF');
  });
});
