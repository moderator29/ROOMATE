/**
 * The cabin plan: which rows each cabin has, and which seats other
 * passengers already hold.
 *
 * The taken seats come from the flight's own id and the world's flight
 * seed, so every client draws the same map for the same departure and the
 * server can check a chosen seat without storing anything.
 */

import { FLIGHTS, type CabinId } from '@roomate/content';
import { createRng, nextInt, seedFromString } from '../core/rng.js';

/** The six seats across a row, window to window. */
export const SEAT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export type SeatLetter = (typeof SEAT_LETTERS)[number];

/** The first and last row of a cabin, inclusive. */
export function cabinRows(cabin: CabinId): { readonly first: number; readonly last: number } {
  if (cabin === 'business') return { first: 1, last: FLIGHTS.businessRows };
  if (cabin === 'comfort') {
    return { first: FLIGHTS.businessRows + 1, last: FLIGHTS.businessRows + FLIGHTS.comfortRows };
  }
  return { first: FLIGHTS.businessRows + FLIGHTS.comfortRows + 1, last: FLIGHTS.jetRows };
}

/** A seat label, "14C", split into its row and letter, or null if it is not one. */
export function parseSeat(
  seat: string,
): { readonly row: number; readonly letter: SeatLetter } | null {
  const match = /^(\d{1,2})([A-F])$/.exec(seat);
  if (match === null) return null;
  const row = Number(match[1]);
  const letter = SEAT_LETTERS.find((l) => l === match[2]);
  if (letter === undefined || row < 1 || row > FLIGHTS.jetRows) return null;
  return { row, letter };
}

/** Whether a seat label is a real seat in this cabin. */
export function seatInCabin(seat: string, cabin: CabinId): boolean {
  const parsed = parseSeat(seat);
  if (parsed === null) return false;
  const { first, last } = cabinRows(cabin);
  return parsed.row >= first && parsed.row <= last;
}

/** The seats other passengers hold on this departure, the same on every client. */
export function takenSeats(flightId: string, seed: number): ReadonlySet<string> {
  let rng = createRng(seedFromString(flightId) ^ seed);
  const taken = new Set<string>();
  for (let row = 1; row <= FLIGHTS.jetRows; row += 1) {
    for (const letter of SEAT_LETTERS) {
      const roll = nextInt(rng, 10_000);
      rng = roll.state;
      if (roll.value < FLIGHTS.seatsTakenBp) taken.add(`${row}${letter}`);
    }
  }
  return taken;
}

/** The free seats of a cabin, front to back, A to F. */
export function freeSeats(flightId: string, seed: number, cabin: CabinId): string[] {
  const taken = takenSeats(flightId, seed);
  const { first, last } = cabinRows(cabin);
  const free: string[] = [];
  for (let row = first; row <= last; row += 1) {
    for (const letter of SEAT_LETTERS) {
      const seat = `${row}${letter}`;
      if (!taken.has(seat)) free.push(seat);
    }
  }
  return free;
}
