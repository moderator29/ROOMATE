import { describe, expect, it } from 'vitest';
import { ROOM_BUDGET } from '../../packages/content/src/perf/budgets.ts';
import { roomFaults, shareOf, usual } from './roomBudget.ts';

const { drawCalls, triangles } = ROOM_BUDGET;

describe('a room against its budget', () => {
  it('passes at the limit and fails past it, saying which', () => {
    expect(roomFaults({ id: 'a', frames: [[drawCalls, triangles]] })).toEqual([]);
    expect(roomFaults({ id: 'a', frames: [[drawCalls + 1, triangles]] })).toHaveLength(1);
    expect(roomFaults({ id: 'a', frames: [[drawCalls, triangles + 1]] })[0]).toContain('triangles');
  });

  it('goes by the usual frame, not the one that drew a still shadow again', () => {
    const frames = [
      [100, 1000],
      [300, 900_000],
      [102, 1200],
    ] as const;
    expect(usual({ id: 'a', frames })).toEqual({ calls: 102, triangles: 1200 });
  });

  it('does not pass a room nobody saw', () => {
    expect(roomFaults({ id: 'a', frames: [] })).toEqual(['Nothing was drawn.']);
  });

  it('is run in shares that miss no room', () => {
    const rooms = [1, 2, 3, 4, 5];
    const parts = ['1/3', '2/3', '3/3'].flatMap((part) => shareOf(rooms, part));
    expect(parts.sort()).toEqual(rooms);
    expect(() => shareOf(rooms, '4/3')).toThrow();
  });
});
