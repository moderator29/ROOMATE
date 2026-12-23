import { describe, expect, it } from 'vitest';
import { FLIGHTS, LANDING_PLACES, ROUTES, routeById } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { boardAt, checkInOpen, departureStatus, flightsFrom } from './schedule.js';
import {
  boardFlight,
  buyAtDesk,
  dropBag,
  fareFor,
  groupCalledAt,
  passSecurity,
  quoteWalkUp,
  deskDepartures,
  soldAtDesk,
} from './ticket.js';

const SEED = 4242;
const DAY = 1440;

describe('the departures from Riverside', () => {
  const day3 = flightsFrom('riverside-intl', 3, SEED);

  it('is the same flights on every call, for a seed and a day', () => {
    expect(flightsFrom('riverside-intl', 3, SEED)).toEqual(day3);
  });

  it('flies every departure of every route out of the airport', () => {
    const expected = ROUTES.filter((r) => r.from === 'riverside-intl').reduce(
      (n, r) => n + r.departures.length,
      0,
    );
    expect(day3).toHaveLength(expected);
  });

  it('never has two flights at one gate at once', () => {
    for (const a of day3) {
      for (const b of day3) {
        if (a === b || a.gate !== b.gate) continue;
        const aOpen = a.departsAt - FLIGHTS.boardingOpensSimMinutes;
        const bOpen = b.departsAt - FLIGHTS.boardingOpensSimMinutes;
        expect(aOpen >= b.departsAt || bOpen >= a.departsAt, `${a.flightId} ${b.flightId}`).toBe(
          true,
        );
      }
    }
  });

  it('names a flight by the airline and a number, never a two-letter code', () => {
    /* The airline is ROOMATE, written in capitals as the brand is (DECISIONS, 16 December). */
    for (const f of day3) expect(f.label).toMatch(/^ROOMATE \d{3}$/);
  });

  it('moves a flight through its phases in order', () => {
    const f = day3[0];
    if (f === undefined) throw new Error('no flights');
    const order = ['scheduled', 'check-in', 'boarding', 'closed', 'departed'];
    let last = 0;
    for (let t = f.departsAt - 400; t <= f.departsAt + 5; t++) {
      const at = order.indexOf(departureStatus(f, t));
      expect(at - last === 0 || at - last === 1).toBe(true);
      last = at;
    }
    expect(last).toBe(order.length - 1);
  });

  it('shows the next flights still to go on the board', () => {
    const now = 2 * DAY + 12 * 60;
    const board = boardAt('riverside-intl', now, SEED);
    expect(board.length).toBeLessThanOrEqual(FLIGHTS.boardRows);
    for (const f of board) expect(f.departsAt).toBeGreaterThan(now);
  });
});

describe('fares', () => {
  const route = routeById('riverside-whitepine');
  const flight = flightsFrom('riverside-intl', 3, SEED).find(
    (f) => f.routeId === 'riverside-whitepine' && f.carrier !== 'hopscotch',
  );

  it('costs more booked on the day, a little more the day before, the base after that', () => {
    if (route === undefined || flight === undefined) throw new Error('no route');
    const base = route.fares.economy ?? 0;
    const sameDay = fareFor(flight, 'economy', flight.scheduledAt - 60);
    const dayBefore = fareFor(flight, 'economy', flight.scheduledAt - DAY);
    const ahead = fareFor(flight, 'economy', flight.scheduledAt - 2 * DAY);
    expect(sameDay).toBe(Math.round((base * FLIGHTS.demandSameDayBp) / 10_000));
    expect(dayBefore).toBe(Math.round((base * FLIGHTS.demandNextDayBp) / 10_000));
    expect(ahead).toBe(base);
    for (const fare of [sameDay, dayBefore, ahead]) expect(Number.isInteger(fare)).toBe(true);
  });

  it('itemises a walk-up quote, and the lines add to the total', () => {
    if (flight === undefined) throw new Error('no flight');
    const quote = quoteWalkUp(flight, 'economy', true, flight.departsAt - 90);
    expect(quote).not.toBeNull();
    const sum = quote?.lines.reduce((n, l) => n + l.amountMinor, 0);
    expect(sum).toBe(quote?.totalMinor);
    for (const line of quote?.lines ?? []) expect(Number.isInteger(line.amountMinor)).toBe(true);
  });
});

describe('buying at the desk', () => {
  const flight = flightsFrom('riverside-intl', 3, SEED).filter(soldAtDesk)[0];
  if (flight === undefined) throw new Error('no flight');
  const open = flight.departsAt - 90;

  it('sells nothing to a purse that cannot cover it', () => {
    const quote = quoteWalkUp(flight, 'economy', false, open);
    const out = buyAtDesk({
      seed: FLIGHTS.scheduleSeed,
      departure: flight,
      cabin: 'economy',
      holdBag: false,
      now: open,
      purseMinor: (quote?.totalMinor ?? 0) - 1,
      rng: createRng(1),
      current: null,
    });
    expect(out).toEqual({ ok: false, reason: 'cannot-afford' });
  });

  it('charges exactly the quote and issues a ticket when the purse covers it', () => {
    const quote = quoteWalkUp(flight, 'economy', true, open);
    const out = buyAtDesk({
      seed: FLIGHTS.scheduleSeed,
      departure: flight,
      cabin: 'economy',
      holdBag: true,
      now: open,
      purseMinor: 1_000_000,
      rng: createRng(1),
      current: null,
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.chargeMinor).toBe(quote?.totalMinor);
    expect(out.ticket.paidMinor).toBe(out.chargeMinor);
    expect(out.ticket.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(out.ticket.cleared).toBe(false);
  });

  it('refuses before check-in opens and after it closes', () => {
    for (const now of [
      flight.departsAt - FLIGHTS.checkInOpensSimMinutes - 1,
      flight.departsAt - FLIGHTS.checkInClosesSimMinutes,
    ]) {
      expect(checkInOpen(flight, now)).toBe(false);
      const out = buyAtDesk({
        seed: FLIGHTS.scheduleSeed,
        departure: flight,
        cabin: 'economy',
        holdBag: false,
        now,
        purseMinor: 1_000_000,
        rng: createRng(1),
        current: null,
      });
      expect(out).toEqual({ ok: false, reason: 'closed' });
    }
  });

  it('lets a ticket through security until the flight goes, and nobody without one', () => {
    const out = buyAtDesk({
      seed: FLIGHTS.scheduleSeed,
      departure: flight,
      cabin: 'economy',
      holdBag: false,
      now: open,
      purseMinor: 1_000_000,
      rng: createRng(1),
      current: null,
    });
    if (!out.ok) throw new Error('not sold');
    expect(passSecurity(null, open)).toEqual({ ok: false, reason: 'no-ticket' });
    const through = passSecurity(out.ticket, open + 10);
    expect(through.ok && through.ticket.cleared).toBe(true);
    expect(passSecurity(out.ticket, flight.departsAt)).toEqual({ ok: false, reason: 'departed' });
  });
});

describe('bag drop and boarding', () => {
  const flight = flightsFrom('riverside-intl', 3, SEED).filter(soldAtDesk)[0];
  if (flight === undefined) throw new Error('no flight');
  const open = flight.departsAt - 90;
  const sold = buyAtDesk({
    seed: FLIGHTS.scheduleSeed,
    departure: flight,
    cabin: 'economy',
    holdBag: true,
    now: open,
    purseMinor: 1_000_000,
    rng: createRng(7),
    current: null,
  });
  if (!sold.ok) throw new Error('not sold');
  const ticket = sold.ticket;

  it('takes a hold bag once, while check-in is open', () => {
    const dropped = dropBag(ticket, open);
    expect(dropped.ok).toBe(true);
    if (!dropped.ok) return;
    expect(dropBag(dropped.ticket, open)).toEqual({ ok: false, reason: 'already-dropped' });
    expect(dropBag(ticket, flight.departsAt - FLIGHTS.checkInClosesSimMinutes)).toEqual({
      ok: false,
      reason: 'closed',
    });
    expect(dropBag(null, open)).toEqual({ ok: false, reason: 'no-ticket' });
  });

  it('boards only cleared, with the bag in, once the group is called and before the gate shuts', () => {
    const called = groupCalledAt(ticket);
    const GATE = ticket.gate;
    expect(boardFlight(ticket, called, GATE).ok).toBe(false);
    const dropped = dropBag(ticket, open);
    if (!dropped.ok) throw new Error('no bag');
    expect(boardFlight(dropped.ticket, called, GATE)).toEqual({ ok: false, reason: 'not-cleared' });
    const through = passSecurity(dropped.ticket, open + 5);
    if (!through.ok) throw new Error('not cleared');
    expect(boardFlight(through.ticket, called - 1, GATE)).toEqual({
      ok: false,
      reason: 'not-called',
    });
    const on = boardFlight(through.ticket, called, GATE);
    expect(on.ok && on.ticket.boarded).toBe(true);
    expect(
      boardFlight(through.ticket, flight.departsAt - FLIGHTS.gateClosesSimMinutes, GATE),
    ).toEqual({
      ok: false,
      reason: 'gate-closed',
    });
  });

  it('boards only at the ticket’s own gate', () => {
    const dropped = dropBag(ticket, open);
    if (!dropped.ok) throw new Error('no bag');
    const through = passSecurity(dropped.ticket, open + 5);
    if (!through.ok) throw new Error('not cleared');
    const elsewhere = ticket.gate === '1' ? '2' : '1';
    expect(boardFlight(through.ticket, groupCalledAt(ticket), elsewhere)).toEqual({
      ok: false,
      reason: 'wrong-gate',
    });
  });

  it('calls group one first and the others in turn', () => {
    const opens = 1000 - FLIGHTS.boardingOpensSimMinutes;
    expect(groupCalledAt({ departsAt: 1000, group: 1 })).toBe(opens);
    expect(groupCalledAt({ departsAt: 1000, group: 3 })).toBe(
      opens + 2 * FLIGHTS.groupCallSimMinutes,
    );
  });
});

describe('what the desk sells', () => {
  const day3 = flightsFrom('riverside-intl', 3, SEED);
  const elsewhere = day3.find((f) => !LANDING_PLACES.includes(f.to));

  it('lists only flights that land somewhere he can be', () => {
    const list = deskDepartures(3 * DAY - 1, SEED);
    expect(list.length).toBeGreaterThan(0);
    for (const f of list) expect(LANDING_PLACES).toContain(f.to);
  });

  it('refuses a seat on a flight with nowhere to land', () => {
    if (elsewhere === undefined) throw new Error('every route lands somewhere now');
    expect(soldAtDesk(elsewhere)).toBe(false);
    const out = buyAtDesk({
      seed: SEED,
      departure: elsewhere,
      cabin: 'economy',
      holdBag: false,
      now: elsewhere.departsAt - 90,
      purseMinor: 1_000_000,
      rng: createRng(1),
      current: null,
    });
    expect(out).toEqual({ ok: false, reason: 'not-sold' });
  });
});
