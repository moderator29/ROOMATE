import { describe, expect, it } from 'vitest';
import { alongPath, facingTowards, glide, stateAt, turnBetween, type Beat } from './script.ts';

const BEATS: readonly Beat[] = [
  { from: 0, to: 2, at: [0, 0], facing: 0, action: 'stand-use' },
  {
    from: 2,
    to: 6,
    path: [
      [0, 0],
      [4, 0],
    ],
    carry: ['cushion-pair'],
    clip: 'carry',
  },
  { from: 6, to: 10, at: [4, 0], facing: 180, clip: 'wave', expression: 'happy' },
];

describe('a staged raccoon', () => {
  it('stands where its first beat says, doing what it says', () => {
    const state = stateAt(BEATS, 1);
    expect([state.x, state.z, state.speed]).toEqual([0, 0, 0]);
    expect(state.action).toBe('stand-use');
  });

  it('walks a path at an even pace, facing the way it goes', () => {
    const state = stateAt(BEATS, 4);
    expect(state.x).toBeCloseTo(2);
    expect(state.speed).toBeCloseTo(1);
    expect(state.carry).toEqual(['cushion-pair']);
    expect(state.facing).toBeCloseTo(Math.PI / 2);
  });

  it('turns into a new facing over a moment rather than snapping', () => {
    const start = stateAt(BEATS, 6);
    const later = stateAt(BEATS, 7);
    expect(start.facing).toBeCloseTo(Math.PI / 2);
    expect(Math.cos(later.facing)).toBeCloseTo(-1);
    expect(later.expression).toBe('happy');
  });

  it('is the same at a time however it is reached', () => {
    expect(stateAt(BEATS, 3.3)).toEqual(stateAt(BEATS, 3.3));
  });

  it('holds still after the last beat ends', () => {
    expect(stateAt(BEATS, 99).speed).toBe(0);
  });
});

describe('the helpers', () => {
  it('finds points along a path', () => {
    const at = alongPath(
      [
        [0, 0],
        [0, 2],
        [2, 2],
      ],
      0.75,
    );
    expect([at.x, at.z]).toEqual([1, 2]);
  });

  it('turns the short way round', () => {
    expect(turnBetween(0.1, -0.1, 1)).toBeCloseTo(-0.1);
    expect(turnBetween(3, -3, 1)).toBeCloseTo(3 + (2 * Math.PI - 6));
  });

  it('faces one point from another', () => {
    expect(facingTowards([0, 0], [1, 0])).toBeCloseTo(90);
    expect(facingTowards([0, 0], [0, -1])).toBeCloseTo(180);
  });
});

describe('the camera glide', () => {
  const keys = [
    { t: 0, values: [0, 10] },
    { t: 1, values: [1, 20] },
    { t: 2, values: [2, 30] },
  ];
  it('passes through every key', () => {
    expect(glide(keys, 1)).toEqual([1, 20]);
  });
  it('holds outside the keys', () => {
    expect(glide(keys, -1)).toEqual([0, 10]);
    expect(glide(keys, 5)).toEqual([2, 30]);
  });
  it('moves smoothly between them', () => {
    const [x] = glide(keys, 0.5);
    expect(x).toBeGreaterThan(0.4);
    expect(x).toBeLessThan(0.6);
  });
});
