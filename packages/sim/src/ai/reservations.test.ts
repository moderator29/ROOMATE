import { describe, expect, it } from 'vitest';
import {
  NO_RESERVATIONS,
  holderOf,
  holdersOf,
  isFreeFor,
  releaseAll,
  reserve,
  seatOf,
} from './reservations.js';

describe('object reservation', () => {
  it('stops a second raccoon claiming the cooker', () => {
    const held = reserve(NO_RESERVATIONS, 'cooker', 'boss');
    expect(holderOf(held, 'cooker')).toBe('boss');
    expect(isFreeFor(held, 'cooker', 'billpayer')).toBe(false);
    expect(isFreeFor(held, 'cooker', 'boss')).toBe(true);
    expect(isFreeFor(held, 'sink', 'billpayer')).toBe(true);
  });

  it('gives everything back when a raccoon lets go', () => {
    const held = reserve(reserve(NO_RESERVATIONS, 'cooker', 'boss'), 'sink', 'billpayer');
    const freed = releaseAll(held, 'boss');
    expect(holderOf(freed, 'cooker')).toBeUndefined();
    expect(holderOf(freed, 'sink')).toBe('billpayer');
  });
});

describe('seats', () => {
  it('hands two claimants two different seats of a two-seater', () => {
    const first = reserve(NO_RESERVATIONS, 'sofa', 'boss', 2);
    const both = reserve(first, 'sofa', 'billpayer', 2);
    expect(seatOf(both, 'sofa', 'boss')).toBe(0);
    expect(seatOf(both, 'sofa', 'billpayer')).toBe(1);
    expect(holdersOf(both, 'sofa')).toHaveLength(2);
  });

  it('turns the third one away, and anyone who wants the whole thing', () => {
    const both = reserve(reserve(NO_RESERVATIONS, 'sofa', 'boss', 2), 'sofa', 'billpayer', 2);
    expect(isFreeFor(both, 'sofa', 'freeloader', 2)).toBe(false);
    // One sitter already there is enough to refuse a lie-down on it.
    const one = reserve(NO_RESERVATIONS, 'sofa', 'boss', 2);
    expect(isFreeFor(one, 'sofa', 'freeloader', 1)).toBe(false);
    expect(isFreeFor(one, 'sofa', 'freeloader', 2)).toBe(true);
  });

  it('keeps the seat a claimant already holds rather than taking a second', () => {
    const once = reserve(NO_RESERVATIONS, 'sofa', 'boss', 2);
    expect(reserve(once, 'sofa', 'boss', 2)).toEqual(once);
  });

  it('gives a seat back when its holder lets go', () => {
    const both = reserve(reserve(NO_RESERVATIONS, 'sofa', 'boss', 2), 'sofa', 'billpayer', 2);
    const freed = releaseAll(both, 'boss');
    expect(seatOf(freed, 'sofa', 'boss')).toBeUndefined();
    expect(seatOf(freed, 'sofa', 'billpayer')).toBe(1);
    expect(reserve(freed, 'sofa', 'freeloader', 2)).toHaveProperty('sofa#0', 'freeloader');
  });

  it('still keeps two raccoons off one cooker', () => {
    const held = reserve(NO_RESERVATIONS, 'cooker', 'boss', 1);
    expect(isFreeFor(held, 'cooker', 'billpayer', 1)).toBe(false);
    expect(seatOf(held, 'cooker', 'boss')).toBe(0);
  });
});
