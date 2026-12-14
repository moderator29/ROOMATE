import { describe, expect, it } from 'vitest';
import {
  BOOKING_REFUSAL,
  ESTATES,
  EXAMPLE_GATE,
  GATE_LINES,
  MOVEMENT,
  estateDef,
  gatePortal,
} from '@roomate/content';
import { ledgerBalances, openWallet } from '../economy/wallet.js';
import { moveWithCollision, type Obstacles } from '../world/collision.js';
import {
  barrierLift,
  bookSlot,
  eventsOn,
  gateAskPoint,
  gateObstacles,
  guardPost,
  requestEntry,
  slotPrice,
  slotsOn,
  visitorBay,
  type Booking,
} from './estate.js';

const estate = estateDef('kingswell');
if (estate === undefined) throw new Error('no estate');
const noon = { day: 4, minuteOfDay: 12 * 60 };

describe('the estate gate', () => {
  it('lets a resident through without a word in the log', () => {
    const answer = requestEntry(estate, 'boss', '', noon, []);
    expect(answer.admitted).toBe(true);
    expect(answer.log).toHaveLength(0);
  });

  it('lets in a friend a resident is expecting, and writes it down', () => {
    const answer = requestEntry(estate, 'Scrapper', 'stonefold', noon, []);
    expect(answer.admitted).toBe(true);
    expect(answer.line).toBe(GATE_LINES.expected);
    expect(answer.log).toEqual([
      { day: 4, minuteOfDay: 720, visitor: 'scrapper', visiting: 'Stonefold', admitted: true },
    ]);
  });

  it('turns a stranger away politely, and writes that down too', () => {
    const answer = requestEntry(estate, 'nobody', 'Longview', noon, []);
    expect(answer.admitted).toBe(false);
    expect(answer.line).toBe(GATE_LINES.stranger);
    expect(answer.line).toMatch(/^Sorry/);
    expect(answer.log[0]?.admitted).toBe(false);
    /* A friend of one house is a stranger at another. */
    expect(requestEntry(estate, 'freeloader', 'Palmrow', noon, []).admitted).toBe(false);
    expect(requestEntry(estate, 'scrapper', 'No Such House', noon, []).line).toBe(
      GATE_LINES.nobodyHome,
    );
  });

  it('keeps the guard on a routine that covers the whole day', () => {
    const posts = new Set<string>();
    for (let hour = 0; hour < 24; hour += 0.25) posts.add(guardPost(estate, hour));
    expect(posts.size).toBeGreaterThanOrEqual(3);
    let cursor = 0;
    for (const shift of estate.routine) {
      expect(shift.from).toBe(cursor);
      cursor = shift.to;
    }
    expect(cursor).toBe(24);
  });

  it('asks a visitor to wait while the guard is at his tea, and logs nothing', () => {
    const tea = { day: 4, minuteOfDay: 10 * 60 + 5 };
    const answer = requestEntry(estate, 'scrapper', 'Stonefold', tea, []);
    expect(answer).toMatchObject({ admitted: false, wait: true, line: GATE_LINES.away });
    expect(answer.log).toHaveLength(0);
  });

  it('stops a walker at the barrier until it lifts', () => {
    const arena = { minX: -40, maxX: 40, minZ: -40, maxZ: 40 };
    const walkIn = (up: boolean): number => {
      const obstacles: Obstacles = { boxes: gateObstacles(EXAMPLE_GATE, up), arena };
      let at = { x: 0, z: -8 };
      for (let i = 0; i < 400; i += 1)
        at = moveWithCollision(at, 0, 0.05, MOVEMENT.radius, obstacles);
      return at.z;
    };
    expect(walkIn(false)).toBeLessThan(0);
    expect(walkIn(true)).toBeGreaterThan(8);
    expect(barrierLift(0)).toBe(0);
    expect(barrierLift(99)).toBe(1);
  });

  it('has somewhere to stand to ask, and bays that do not sit in the road', () => {
    const ask = gateAskPoint(EXAMPLE_GATE);
    expect(Math.abs(ask.x)).toBeLessThan(EXAMPLE_GATE.roadWidth / 2 + 0.5);
    for (let i = 0; i < EXAMPLE_GATE.visitorBays; i += 1) {
      expect(Math.abs(visitorBay(EXAMPLE_GATE, i).x)).toBeGreaterThan(EXAMPLE_GATE.roadWidth / 2);
    }
  });

  it('offers a portal hook the place system already understands', () => {
    const portal = gatePortal(EXAMPLE_GATE, 'lab/estate');
    expect(portal).toMatchObject({
      objectId: 'kingswell-gate',
      kind: 'street',
      to: 'lab/estate/clubhouse',
      from: 'lab/estate',
    });
    const shut = gatePortal(
      {
        ...EXAMPLE_GATE,
        portal: { to: null, label: 'Gate', shutLine: 'Residents only tonight.', seconds: 0 },
      },
      'x',
    );
    expect(shut.to).toBeNull();
    expect(shut.shutLine).toBe('Residents only tonight.');
  });
});

describe('the clubhouse', () => {
  const court = estate.facilities.find((one) => one.id === 'court');
  if (court === undefined) throw new Error('no court');

  it('books a court and takes exactly its price from the wallet', () => {
    const wallet = openWallet('scrapper', 10_000);
    const result = bookSlot(estate, [], wallet, 'court', 4, 15, noon);
    if (!result.ok) throw new Error(result.reason);
    expect(result.booking.paidMinor).toBe(court.guestMinor);
    expect(result.wallet.balanceMinor).toBe(10_000 - court.guestMinor);
    expect(ledgerBalances(result.wallet)).toBe(true);
    expect(result.wallet.ledger.at(-1)?.kind).toBe('spend');
    expect(result.bookings).toHaveLength(1);
  });

  it('charges a resident the resident price, and nothing for a swim', () => {
    expect(slotPrice(estate, court, 'boss')).toBe(court.residentMinor);
    const wallet = openWallet('boss', 0);
    const swim = bookSlot(estate, [], wallet, 'pool', 4, 18, noon);
    if (!swim.ok) throw new Error(swim.reason);
    expect(swim.wallet.balanceMinor).toBe(0);
    expect(swim.wallet.ledger).toHaveLength(wallet.ledger.length);
  });

  it('books nothing and moves no money when the wallet is short', () => {
    const wallet = openWallet('scrapper', court.guestMinor - 1);
    const result = bookSlot(estate, [], wallet, 'court', 4, 15, noon);
    expect(result.ok).toBe(false);
    expect(wallet.balanceMinor).toBe(court.guestMinor - 1);
  });

  it('refuses a full hour, the same hour twice, a shut hour and an hour gone', () => {
    const taken: Booking[] = [
      { facility: 'court', day: 4, hour: 15, username: 'boss', paidMinor: 2500 },
    ];
    const wallet = openWallet('scrapper', 50_000);
    expect(bookSlot(estate, taken, wallet, 'court', 4, 15, noon)).toEqual({
      ok: false,
      reason: BOOKING_REFUSAL.full,
    });
    const mine = bookSlot(estate, [], wallet, 'gym', 4, 16, noon);
    if (!mine.ok) throw new Error(mine.reason);
    expect(bookSlot(estate, mine.bookings, mine.wallet, 'gym', 4, 16, noon)).toEqual({
      ok: false,
      reason: BOOKING_REFUSAL.twice,
    });
    expect(bookSlot(estate, [], wallet, 'court', 4, 3, noon)).toEqual({
      ok: false,
      reason: BOOKING_REFUSAL.closed,
    });
    expect(bookSlot(estate, [], wallet, 'court', 4, 9, noon)).toEqual({
      ok: false,
      reason: BOOKING_REFUSAL.past,
    });
    expect(bookSlot(estate, [], wallet, 'court', 3, 15, noon)).toEqual({
      ok: false,
      reason: BOOKING_REFUSAL.past,
    });
  });

  it('shows each hour and how full it is', () => {
    const taken: Booking[] = [
      { facility: 'court', day: 4, hour: 15, username: 'scrapper', paidMinor: 4000 },
    ];
    const slots = slotsOn(court, 4, taken, 'scrapper');
    expect(slots).toHaveLength(court.closes - court.opens);
    expect(slots.find((slot) => slot.hour === 15)).toMatchObject({
      free: false,
      mine: true,
      taken: 1,
    });
    expect(slots.find((slot) => slot.hour === 16)).toMatchObject({ free: true, mine: false });
  });

  it('keeps a board of events with lines that fit, in the order they happen', () => {
    for (const one of ESTATES) {
      for (const event of one.events) expect(event.line.split(' ').length).toBeLessThanOrEqual(12);
      for (const facility of one.facilities) {
        expect(facility.line.split(' ').length).toBeLessThanOrEqual(12);
        expect(
          Number.isInteger(facility.residentMinor) && Number.isInteger(facility.guestMinor),
        ).toBe(true);
      }
    }
    expect(eventsOn(estate, 5).map((event) => event.id)).toEqual(['film']);
    expect(eventsOn(estate, 12).map((event) => event.id)).toEqual(['film']);
  });
});
