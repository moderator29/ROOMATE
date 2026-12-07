import { describe, expect, it } from 'vitest';
import { boardsIn, shelve, type Cavity, type ShelvableThing } from './shelf.js';

const CHILLER: Cavity = {
  width: 0.62,
  depth: 0.52,
  floorY: 0.11,
  ceilingY: 1.15,
  shelves: 3,
  boardThickness: 0.022,
};

const tin = (lineId: number, count = 1): ShelvableThing => ({
  lineId,
  itemId: `tin-${lineId}`,
  count,
  size: [0.07, 0.1, 0.07],
});

describe('shelve', () => {
  it('puts nothing in an empty container', () => {
    const plan = shelve([], CHILLER);
    expect(plan.things).toHaveLength(0);
    expect(plan.leftOut).toBe(0);
  });

  it('stands one thing up for every one of a stack', () => {
    const plan = shelve([tin(1, 3)], CHILLER);
    expect(plan.things).toHaveLength(3);
    expect(new Set(plan.things.map((t) => t.key)).size).toBe(3);
    expect(plan.things.every((t) => t.lineId === 1)).toBe(true);
  });

  it('is the same shelf every time, for the same lines', () => {
    const lines = [tin(1, 2), tin(7), tin(9, 4)];
    expect(shelve(lines, CHILLER)).toEqual(shelve(lines, CHILLER));
  });

  it('keeps everything inside the cavity', () => {
    const plan = shelve([tin(1, 10)], CHILLER);
    for (const thing of plan.things) {
      expect(Math.abs(thing.x)).toBeLessThanOrEqual(CHILLER.width / 2);
      expect(Math.abs(thing.z)).toBeLessThanOrEqual(CHILLER.depth / 2);
      expect(thing.y).toBeGreaterThanOrEqual(CHILLER.floorY);
      expect(thing.y).toBeLessThan(CHILLER.ceilingY);
    }
  });

  it('rolls onto the next bay instead of overlapping', () => {
    const plan = shelve([tin(1, 14)], CHILLER);
    const bays = new Set(plan.things.map((t) => t.y.toFixed(4)));
    expect(bays.size).toBeGreaterThan(1);
  });

  it('leaves out what a bay is too short for, rather than standing it through a board', () => {
    const pole: ShelvableThing = { lineId: 3, itemId: 'pole', count: 2, size: [0.06, 2, 0.06] };
    const plan = shelve([pole], CHILLER);
    expect(plan.things).toHaveLength(0);
    expect(plan.leftOut).toBe(2);
  });

  it('divides the cavity into one board fewer than its bays', () => {
    expect(boardsIn(CHILLER)).toHaveLength(3);
    expect(boardsIn({ ...CHILLER, shelves: 0 })).toHaveLength(0);
  });
});
