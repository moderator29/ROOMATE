import { describe, expect, it } from 'vitest';
import { cannotPress } from './hands.ts';

const PHONE = { width: 960, height: 540 };

describe('a hand', () => {
  it('presses only what is in the picture and on top', () => {
    expect(cannotPress({ x: 180, y: 500 }, true, PHONE)).toBeNull();
    /* The row of his own home, under the edge of the list. */
    expect(cannotPress({ x: 180, y: 640 }, false, PHONE)).toBe('is outside the picture');
    expect(cannotPress({ x: 180, y: 500 }, false, PHONE)).toBe('lies under something else');
  });
});
