import { describe, expect, it } from 'vitest';
import {
  NEIGHBOURS,
  NEIGHBOUR_3C,
  WORKERS,
  neighbourAt,
  type NeighbourDef,
} from '@roomate/content';
import { knockLine, neighbourIsHome } from './neighbours.js';
import { atWorkState } from './rota.js';

/** Move-in day is a Friday, so day 7 is a Thursday. */
const THURSDAY = 7;
const at = (day: number, hour: number) => ({ day, minuteOfDay: hour * 60 });

function nurse(): NeighbourDef {
  const found = neighbourAt(NEIGHBOUR_3C);
  if (found === null) throw new Error('nobody in 3C');
  return found;
}

describe('the doors of Number 14', () => {
  it('never say somebody is in while that raccoon is on a shift', () => {
    let onShift = 0;
    for (const neighbour of NEIGHBOURS) {
      const worker = WORKERS.find(
        ({ castId }) => castId !== null && castId === neighbour.character,
      );
      if (worker === undefined) continue;
      for (let day = 2; day <= 9; day += 1)
        for (let minuteOfDay = 0; minuteOfDay < 1440; minuteOfDay += 5) {
          const clock = { day, minuteOfDay };
          const { kind } = atWorkState(worker, clock);
          if (kind !== 'on-post' && kind !== 'on-break') continue;
          onShift += 1;
          expect(
            neighbourIsHome(neighbour, clock),
            `${neighbour.plate} ${JSON.stringify(clock)}`,
          ).toBe(false);
          expect(knockLine(neighbour, clock)).toBe(neighbour.away);
        }
    }
    expect(onShift).toBeGreaterThan(0);
  });

  it('knows the Night Nurse is out from seven on a Thursday, and in on her night off', () => {
    expect(knockLine(nurse(), at(THURSDAY, 15))).toBe(nurse().knock);
    expect(knockLine(nurse(), at(THURSDAY, 19))).toBe(nurse().away);
    expect(knockLine(nurse(), at(THURSDAY, 20.5))).toBe(nurse().away);
    /* Thursday's shift ends on Friday morning, and she has Friday night to herself. */
    expect(neighbourIsHome(nurse(), at(THURSDAY + 1, 3))).toBe(false);
    expect(neighbourIsHome(nurse(), at(THURSDAY + 1, 7))).toBe(true);
    expect(neighbourIsHome(nurse(), at(THURSDAY + 1, 22))).toBe(true);
  });

  it('gives a neighbour with no job the hours on their own door', () => {
    for (const neighbour of NEIGHBOURS) {
      if (neighbour.atHome === 'rota') continue;
      for (const [from, to] of neighbour.atHome) {
        expect(neighbourIsHome(neighbour, at(2, from))).toBe(true);
        expect(neighbourIsHome(neighbour, at(2, (from + to) / 2))).toBe(true);
      }
      expect(neighbourIsHome(neighbour, at(2, 12))).toBe(false);
    }
  });
});
