/**
 * The market stall, measured against the people standing at it.
 *
 * The founder's read of `docs/screens/laneS/afternoon-1440x900.jpg` was
 * that the stalls had become the weak link in the frame: white boxes
 * bigger than the people, with keepers cut off so a row of heads floated
 * on a slab. The cause was arithmetic rather than art — the counter stood
 * at 84% of a median townsperson, where a real market counter is about 53%
 * of an adult — so the fix is a number and this is the guard on it.
 *
 * The crowd's own constants are the measure. If a kind grows, this fails
 * before the stall swallows it.
 */

import { describe, expect, it } from 'vitest';
import {
  CROWD_KINDS,
  PERSON_SCALE,
  MARKET_STALL_BUILT,
  REST,
  SHOP_COUNTER,
  TOWNSPERSON_HEIGHT_M,
} from '@roomate/content';
import { FIGURE } from './life/body.ts';

/** How tall one of the crowd stands, at its kind's own scale. */
/*
 * How tall somebody of that build stands on the pavement, with the city's
 * ruler applied. `PERSON_SCALE` is the whole point: the figure is authored a
 * little over a metre tall and the street's people are scaled up to the
 * ruler the flat's raccoon and the architecture already use, so a prop is
 * measured against the person who will really stand beside it.
 */
function heightOf(scale: number): number {
  return (FIGURE.headY + FIGURE.headRadius) * scale * PERSON_SCALE;
}

/* Furniture is sized for grown-ups; a child at a counter looks up at it, as in life. */
const ADULT_KINDS = CROWD_KINDS.filter((kind) => kind.young !== true);
const SHORTEST = Math.min(...ADULT_KINDS.map((kind) => heightOf(kind.heightScale)));
const TALLEST = Math.max(...ADULT_KINDS.map((kind) => heightOf(kind.heightScale)));

describe('the market stall against the market', () => {
  it('keeps a counter under the chest of the shortest person at it', () => {
    /* Shoulders are at `shoulderY` in the body's own metres; a counter
       that reaches them hides the one thing a shopper looks at. */
    expect(MARKET_STALL_BUILT.height).toBeLessThan(SHORTEST * 0.7);
  });

  it('stands at a raccoon’s worktop, like every other counter', () => {
    expect(MARKET_STALL_BUILT.height).toBeCloseTo(REST.cutFor.worktopM, 5);
    expect(SHOP_COUNTER.height).toBeCloseTo(REST.cutFor.worktopM, 5);
  });

  it('never hides anybody behind it', () => {
    expect(MARKET_STALL_BUILT.height).toBeLessThan(SHORTEST);
  });

  it('hangs its canopy clear of the tallest head', () => {
    expect(MARKET_STALL_BUILT.awningHeight).toBeGreaterThan(TALLEST + 0.3);
  });

  it('stays a stall rather than a shed', () => {
    /* Wider than an adult is tall is a market stall; twice that is a hut. Judged
       on the world's ruler: the people got smaller on 14 December, the stall did not. */
    expect(MARKET_STALL_BUILT.width).toBeLessThan(TOWNSPERSON_HEIGHT_M * 2);
    expect(MARKET_STALL_BUILT.awningWidth).toBeLessThan(TOWNSPERSON_HEIGHT_M * 2.4);
  });
});
