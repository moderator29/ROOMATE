import { describe, expect, it } from 'vitest';
import { shares, type Still } from './rough.ts';

const still = (t: number): Still => ({ file: `${String(t)}.jpg`, t });

describe('a rough cut from stills', () => {
  it('shows each still until half way to the next, and fills the piece to the frame', () => {
    const parts = shares([still(0), still(2), still(4)], 0, 96);
    expect(parts.map((p) => [p.still.t, p.frames])).toEqual([
      [0, 25],
      [2, 48],
      [4, 23],
    ]);
  });
  it('starts where the piece starts in its shot', () => {
    expect(shares([still(0), still(4)], 72, 24).map((p) => [p.still.t, p.frames])).toEqual([
      [4, 24],
    ]);
  });
  it('has nothing to show without stills', () => {
    expect(shares([], 0, 24)).toEqual([]);
  });
});
