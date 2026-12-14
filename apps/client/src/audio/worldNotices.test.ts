import { describe, expect, it } from 'vitest';
import { rentNotice } from './worldNotices.ts';

describe('rentNotice', () => {
  it('chimes when rent comes into view and when it is due today', () => {
    expect(rentNotice(4, 3, 3)).toBe(true);
    expect(rentNotice(1, 0, 3)).toBe(true);
  });

  it('stays quiet inside the window, on a new lease, and on no change', () => {
    expect(rentNotice(3, 2, 3)).toBe(false);
    expect(rentNotice(0, 7, 3)).toBe(false);
    expect(rentNotice(2, 2, 3)).toBe(false);
    expect(rentNotice(9, 8, 3)).toBe(false);
  });

  it('stays quiet when a restored save jumps the count', () => {
    expect(rentNotice(7, 2, 3)).toBe(false);
    expect(rentNotice(7, 0, 3)).toBe(false);
  });
});
