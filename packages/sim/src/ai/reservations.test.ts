import { describe, expect, it } from 'vitest';
import { NO_RESERVATIONS, holderOf, isFreeFor, releaseAll, reserve } from './reservations.js';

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
