import { describe, expect, it } from 'vitest';
import { FLIGHTS } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { boardAt, checkInOpen } from './schedule.js';
import { cabinRows, freeSeats, parseSeat, seatInCabin, takenSeats } from './seats.js';
import { buyAtDesk, quoteWalkUp, soldAtDesk } from './ticket.js';

const SEED = FLIGHTS.scheduleSeed;
const NOON = 13 * 60;

function openFlight() {
  const found = boardAt('riverside-intl', NOON, SEED).find(
    (d) => soldAtDesk(d) && checkInOpen(d, NOON),
  );
  if (found === undefined) throw new Error('a flight should be checking in at 13:00');
  return found;
}

describe('the cabin plan', () => {
  it('splits the rows front to back without a gap or an overlap', () => {
    const business = cabinRows('business');
    const comfort = cabinRows('comfort');
    const economy = cabinRows('economy');
    expect(business.first).toBe(1);
    expect(comfort.first).toBe(business.last + 1);
    expect(economy.first).toBe(comfort.last + 1);
    expect(economy.last).toBe(FLIGHTS.jetRows);
  });

  it('reads a seat label and refuses one that is not a seat', () => {
    expect(parseSeat('14C')).toEqual({ row: 14, letter: 'C' });
    expect(parseSeat('14G')).toBeNull();
    expect(parseSeat('0A')).toBeNull();
    expect(parseSeat(`${FLIGHTS.jetRows + 1}A`)).toBeNull();
    expect(seatInCabin('1A', 'business')).toBe(true);
    expect(seatInCabin('1A', 'economy')).toBe(false);
  });

  it('draws the same taken seats on every client, and a different plane differs', () => {
    expect([...takenSeats('RV-101', SEED)]).toEqual([...takenSeats('RV-101', SEED)]);
    expect([...takenSeats('RV-101', SEED)]).not.toEqual([...takenSeats('RV-202', SEED)]);
  });

  it('leaves free seats, none of them taken', () => {
    const taken = takenSeats('RV-101', SEED);
    const free = freeSeats('RV-101', SEED, 'economy');
    expect(free.length).toBeGreaterThan(0);
    for (const seat of free) expect(taken.has(seat)).toBe(false);
  });
});

describe('choosing a seat at the desk', () => {
  const flight = openFlight();
  const base = {
    departure: flight,
    cabin: 'economy' as const,
    holdBag: false,
    now: NOON,
    purseMinor: 1_000_000,
    rng: createRng(7),
    current: null,
    seed: SEED,
  };

  it('charges the seat fee and seats you where you chose', () => {
    const seat = freeSeats(flight.flightId, SEED, 'economy')[0];
    if (seat === undefined) throw new Error('economy should have a free seat');
    const out = buyAtDesk({ ...base, seat });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.ticket.seat).toBe(seat);
    const plain = quoteWalkUp(flight, 'economy', false, NOON);
    expect(out.chargeMinor).toBe((plain?.totalMinor ?? 0) + FLIGHTS.seatChoiceMinor);
    expect(out.ticket.lines.some((line) => line.id === 'seat')).toBe(true);
  });

  it('refuses a seat someone holds, or one in another cabin', () => {
    const taken = [...takenSeats(flight.flightId, SEED)].find((s) => seatInCabin(s, 'economy'));
    if (taken === undefined) throw new Error('economy should have a taken seat');
    expect(buyAtDesk({ ...base, seat: taken })).toEqual({ ok: false, reason: 'seat-taken' });
    expect(buyAtDesk({ ...base, seat: '1A' })).toEqual({ ok: false, reason: 'seat-taken' });
  });

  it('picks a free seat in your cabin when you leave it to the desk', () => {
    const out = buyAtDesk({ ...base, seat: null });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(freeSeats(flight.flightId, SEED, 'economy')).toContain(out.ticket.seat);
    expect(out.ticket.lines.some((line) => line.id === 'seat')).toBe(false);
  });
});
