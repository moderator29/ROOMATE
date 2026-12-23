/** A missed flight moves to the next one there, once, for the change fee. */

import { describe, expect, it } from 'vitest';
import { FLIGHTS, coins } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { flightsFrom, type FlightDeparture } from './schedule.js';
import {
  boardFlight,
  buyAtDesk,
  dropBag,
  missedFlight,
  moveTicket,
  nextFlightFor,
  passSecurity,
  soldAtDesk,
  type Ticket,
} from './ticket.js';

const SEED = FLIGHTS.scheduleSeed;
const RNG = createRng(11);
const DAY = flightsFrom('riverside-intl', 2, SEED).filter(soldAtDesk);
const PURSE = coins(500);

function first(): FlightDeparture {
  const [flight] = DAY;
  if (flight === undefined) throw new Error('a flight is sold on day two');
  return flight;
}

/** Bought, bag on the belt, through security, and then not there. */
function held(departure: FlightDeparture): Ticket {
  const now = departure.departsAt - FLIGHTS.checkInClosesSimMinutes - 20;
  const bought = buyAtDesk({
    departure,
    cabin: 'economy',
    holdBag: true,
    now,
    purseMinor: coins(5000),
    rng: RNG,
    current: null,
    seed: SEED,
  });
  if (!bought.ok) throw new Error(bought.reason);
  const dropped = dropBag(bought.ticket, now);
  if (!dropped.ok) throw new Error(dropped.reason);
  const cleared = passSecurity(dropped.ticket, now);
  if (!cleared.ok) throw new Error(cleared.reason);
  return cleared.ticket;
}

const shut = (ticket: Ticket): number => ticket.departsAt - FLIGHTS.gateClosesSimMinutes;
const move = (
  ticket: Ticket | null,
  now: number,
  purseMinor = PURSE,
): ReturnType<typeof moveTicket> =>
  moveTicket({ ticket, now, purseMinor, rng: createRng(12), seed: SEED });

describe('moving a missed flight', () => {
  it('starts when the gate shuts, not a minute before, and not for whoever is on board', () => {
    const ticket = held(first());
    expect(move(ticket, shut(ticket) - 1)).toEqual({ ok: false, reason: 'not-missed' });
    expect(move(ticket, shut(ticket)).ok).toBe(true);
    expect(move({ ...ticket, boarded: true }, shut(ticket))).toEqual({
      ok: false,
      reason: 'not-missed',
    });
    expect(move(null, shut(ticket))).toEqual({ ok: false, reason: 'no-ticket' });
  });

  it('takes the fee in the data and gives a pass for the next flight to the same place', () => {
    const ticket = held(first());
    const done = move(ticket, shut(ticket));
    if (!done.ok) throw new Error(done.reason);
    expect(done.chargeMinor).toBe(FLIGHTS.changeFeeMinor);
    expect(done.ticket.toName).toBe(ticket.toName);
    expect(done.ticket.departsAt).toBeGreaterThan(ticket.departsAt);
    expect(done.ticket.cabin).toBe(ticket.cabin);
    expect(done.ticket.paidMinor).toBe(ticket.paidMinor + FLIGHTS.changeFeeMinor);
    expect(done.ticket.lines.reduce((sum, line) => sum + line.amountMinor, 0)).toBe(
      done.ticket.paidMinor,
    );
    /* The bag is on the belt already and goes with him; the pass is scanned again. */
    expect(done.ticket.bagDropped).toBe(true);
    expect(done.ticket.cleared).toBe(false);
  });

  it('gives a ticket that boards its own flight, and cannot be moved again until that is missed', () => {
    const ticket = held(first());
    const done = move(ticket, shut(ticket));
    if (!done.ok) throw new Error(done.reason);
    const moved = done.ticket;
    expect(moved.code).not.toBe(ticket.code);
    expect(missedFlight(moved, shut(ticket))).toBe(false);
    expect(move(moved, shut(ticket))).toEqual({ ok: false, reason: 'not-missed' });
    const scanned = passSecurity(moved, moved.departsAt - 50);
    if (!scanned.ok) throw new Error(scanned.reason);
    expect(boardFlight(scanned.ticket, shut(moved) - 1, moved.gate).ok).toBe(true);
    /* The old one is late for good. */
    expect(boardFlight(ticket, shut(ticket), ticket.gate)).toEqual({
      ok: false,
      reason: 'gate-closed',
    });
  });

  it('says so when he has less than the fee, and takes nothing', () => {
    const ticket = held(first());
    expect(move(ticket, shut(ticket), FLIGHTS.changeFeeMinor - 1)).toEqual({
      ok: false,
      reason: 'cannot-afford',
    });
    expect(move(ticket, shut(ticket), FLIGHTS.changeFeeMinor).ok).toBe(true);
  });

  it('goes over to tomorrow after the last flight of the day', () => {
    const last = DAY.filter((flight) => flight.toName === first().toName).at(-1);
    if (last === undefined) throw new Error('there is a last flight');
    const ticket = held(last);
    const next = nextFlightFor(ticket, shut(ticket), SEED);
    expect(next?.toName).toBe(ticket.toName);
    expect(Math.floor((next?.departsAt ?? 0) / 1440)).toBe(Math.floor(last.scheduledAt / 1440) + 1);
  });

  it('keeps one line for the fee however often he is late', () => {
    let ticket = held(first());
    for (let times = 1; times <= 3; times += 1) {
      const done = move(ticket, shut(ticket));
      if (!done.ok) throw new Error(done.reason);
      ticket = done.ticket;
      const fees = ticket.lines.filter((line) => line.id === 'change');
      expect(fees).toEqual([{ id: 'change', amountMinor: times * FLIGHTS.changeFeeMinor }]);
    }
  });

  it('moves a pass for a day that is far off again, free, when the clock itself started over', () => {
    const ticket = { ...held(first()), departsAt: 9 * 1440 + 600 };
    const done = move(ticket, 12 * 60, 0);
    if (!done.ok) throw new Error(done.reason);
    expect(done.chargeMinor).toBe(0);
    expect(done.ticket.departsAt - 12 * 60).toBeLessThan(2 * 1440);
    expect(done.ticket.paidMinor).toBe(ticket.paidMinor);
  });
});
