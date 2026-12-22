import { describe, expect, it } from 'vitest';
import { AIRLINER_CABIN as C, cabinSeatX, seatBody } from '@roomate/content';
import { cabinCrowd, crowdBuild, type CabinSitter } from './cabinCrowd.ts';

const CREW: readonly CabinSitter[] = [
  { row: 14, seat: 0, who: 'gymbro' },
  { row: 14, seat: 1, who: 'freeloader' },
  { row: 14, seat: 2, who: 'boss' },
  { row: 15, seat: 1, who: 'nightowl' },
];

/** Everybody aboard: where his head is across the cabin, and how wide it is either side. */
function aboard(seated: readonly CabinSitter[]) {
  const named = [...C.passengers.map(([row, seat, who]) => ({ row, seat, who })), ...seated];
  const crowd = cabinCrowd(null, seated);
  return [
    ...named.map(({ row, seat, who }) => ({ row, seat, half: seatBody(who).head })),
    ...crowd.people.map((person) => {
      const [, row, seat] = person.id.split('-').map(Number);
      const model = crowd.models.get(person.id);
      if (model === undefined) throw new Error(`${person.id} was not cast`);
      return {
        row: row ?? -1,
        seat: seat ?? -1,
        half: crowdBuild(model, person.look).head,
      };
    }),
  ];
}

describe('who sits where in the cabin', () => {
  it('puts one body in a seat, a scene’s own cast included', () => {
    const seats = aboard(CREW).map(({ row, seat }) => `${String(row)}:${String(seat)}`);
    expect(new Set(seats).size).toBe(seats.length);
  });

  it('never sits two heads through each other', () => {
    const people = aboard([]);
    for (const a of people) {
      for (const b of people) {
        if (a.row !== b.row || b.seat <= a.seat) continue;
        const apart = Math.abs(cabinSeatX(a.seat) - cabinSeatX(b.seat));
        expect(apart - a.half - b.half, `row ${String(a.row)}`).toBeGreaterThan(-0.03);
      }
    }
  });

  it('is still a full flight', () => {
    expect(aboard([]).length).toBeGreaterThan(C.rows * 6 * 0.7);
  });
});
