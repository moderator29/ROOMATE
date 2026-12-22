import { describe, expect, it } from 'vitest';
import { BUBBLE_GAP, settleBubbles, type BubbleBox } from './bubbleLayout.ts';

const box = (left: number, top: number, height = 60): BubbleBox => ({
  left,
  right: left + 160,
  top,
  height,
});
/* The status row across the screen, and an open objective card at the left. */
const ROW = { left: 0, right: 390, bottom: 48 };
const CARD = { left: 8, right: 220, bottom: 140 };
const FLOOR = 640;

describe('where bubbles over heads may stand', () => {
  it('leaves a bubble at its speaker where nothing is in the way', () => {
    expect(settleBubbles([box(100, 300)], [ROW, CARD], FLOOR)).toEqual([300]);
  });

  it('yields to the status row and to the objective card', () => {
    expect(settleBubbles([box(225, 10)], [ROW, CARD], FLOOR)).toEqual([48 + BUBBLE_GAP]);
    expect(settleBubbles([box(20, 60)], [ROW, CARD], FLOOR)).toEqual([140 + BUBBLE_GAP]);
  });

  it('never lays two bubbles on each other: the older one moves', () => {
    const [newest, older] = settleBubbles([box(100, 200), box(140, 210)], [ROW], FLOOR);
    expect(newest).toBe(200);
    expect(older).toBe(200 + 60 + BUBBLE_GAP);
  });

  it('keeps two speakers apart side by side where they stand', () => {
    expect(settleBubbles([box(10, 200), box(200, 200)], [ROW], FLOOR)).toEqual([200, 200]);
  });

  it('gives way when the keys or a sheet leave no room', () => {
    expect(settleBubbles([box(100, 600)], [ROW], FLOOR)).toEqual([null]);
    expect(settleBubbles([box(100, 100, 200), box(100, 120, 200)], [ROW], 400)).toEqual([
      100,
      null,
    ]);
  });
});
