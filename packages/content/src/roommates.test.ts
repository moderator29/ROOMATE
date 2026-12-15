import { describe, expect, it } from 'vitest';
import { FLATMATES } from './roommates.js';

describe('roommates', () => {
  it('never gives two roommates the same bed', () => {
    const beds = FLATMATES.map((mate) => mate.bedObjectId);
    expect(new Set(beds).size).toBe(beds.length);
  });
});
