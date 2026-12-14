import {
  DEEP_END,
  EVENT_SERIES,
  HALF_MEASURES,
  LOUD_NEIGHBOURS,
  NIGHT_DOOR,
  NIGHT_LINES,
  NIGHT_TICKETS,
  NIGHT_VENUES,
  SMALL_HOURS,
  THIN_AIR,
  coins,
  nightVenueById,
  type NightVenue,
} from '@roomate/content';
import { describe, expect, it } from 'vitest';
import type { SimClock } from '../../clock/clock.js';
import { ledgerBalances, openWallet, type Wallet } from '../../economy/wallet.js';
import { orderAtBar } from './bar.js';
import { admitGuest, admissionKey, checkEntry, dressRefusal, type NightGuest } from './entry.js';
import { occupancyAt, queueWait } from './occupancy.js';
import {
  nightEventById,
  nightEventId,
  programmeFor,
  venueNightAt,
  type NightEvent,
} from './programme.js';
import { buyTicket, ticketsLeft, ticketsSoldToCity, type NightTicket } from './tickets.js';
import { nightWeekdayOf } from './time.js';

const SEED = 4242;

function venue(id: string): NightVenue {
  const found = nightVenueById(id);
  if (found === undefined) throw new Error(`no venue ${id}`);
  return found;
}

/** The first sim day at or after `from` that falls on `weekday`. */
function dayOn(weekday: number, from = 1): number {
  for (let day = from; day < from + 7; day += 1) if (nightWeekdayOf(day) === weekday) return day;
  throw new Error('unreachable');
}

function at(day: number, hour: number, minute = 0): SimClock {
  return { day, minuteOfDay: hour * 60 + minute };
}

function eventOf(seriesId: string, day: number): NightEvent {
  const event = nightEventById(nightEventId(seriesId, day), SEED);
  if (event === undefined) throw new Error(`no ${seriesId} on ${day}`);
  return event;
}

const HEADLINER_DAY = dayOn(5, 8);
const DEEP_NIGHT_DAY = dayOn(4, 8);
const NEW_NOISE_DAY = dayOn(2, 8);

const rich = (): Wallet => openWallet('ada', coins(500));
const guest = (extra: Partial<NightGuest> = {}): NightGuest => ({
  wearing: ['denim-shirt'],
  energy: 80,
  sanity: 80,
  groupSize: 1,
  tickets: [],
  ...extra,
});

describe('night content', () => {
  it('runs at most one series per venue per weekday, each at a real venue', () => {
    const seen = new Set<string>();
    for (const series of EVENT_SERIES) {
      expect(nightVenueById(series.venueId)).toBeDefined();
      const key = `${series.venueId}:${series.weekday}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      expect(series.acts.length).toBeGreaterThan(0);
      if (series.entry.kind === 'ticket') expect(series.entry.priceMinor).toBeGreaterThan(0);
    }
  });

  it('prices every menu line in whole positive minor units, combos cheaper than their parts', () => {
    for (const place of NIGHT_VENUES) {
      for (const line of place.menu) {
        expect(Number.isInteger(line.priceMinor)).toBe(true);
        expect(line.priceMinor).toBeGreaterThan(0);
        if (line.contains !== undefined) {
          const parts = line.contains.map(
            (id) => place.menu.find((entry) => entry.id === id)?.priceMinor ?? 0,
          );
          expect(parts.every((price) => price > 0)).toBe(true);
          expect(line.priceMinor).toBeLessThan(parts.reduce((a, b) => a + b, 0));
        }
      }
    }
  });
});

describe('programmeFor', () => {
  it('returns the same nights for the same day and seed', () => {
    for (let day = 1; day <= 14; day += 1) {
      expect(programmeFor(day, SEED)).toEqual(programmeFor(day, SEED));
    }
  });

  it('only lists series whose weekday it is, with stable ids', () => {
    for (let day = 1; day <= 7; day += 1) {
      for (const night of programmeFor(day, SEED)) {
        const series = EVENT_SERIES.find((entry) => entry.id === night.seriesId);
        expect(series?.weekday).toBe(nightWeekdayOf(day));
        expect(night.id).toBe(`${night.seriesId}:${day}`);
      }
    }
  });

  it('books every act from its own series, never from another venue', () => {
    for (let day = 1; day <= 60; day += 1) {
      for (const night of programmeFor(day, SEED)) {
        const series = EVENT_SERIES.find((entry) => entry.id === night.seriesId);
        expect(series?.acts).toContain(night.actId);
        expect(night.venueId).toBe(series?.venueId);
      }
    }
  });

  it('rotates the headliner across nights for one seed', () => {
    const acts = new Set<string>();
    for (let week = 0; week < 12; week += 1)
      acts.add(eventOf('headliner', HEADLINER_DAY + week * 7).actId);
    expect(acts.size).toBeGreaterThan(1);
  });

  it('move-in day is a Friday with Deep Night on', () => {
    expect(nightWeekdayOf(1)).toBe(4);
    expect(programmeFor(1, SEED).map((night) => night.seriesId)).toContain('deep-night');
  });

  it('refuses ids that are malformed, unknown, or on the wrong weekday', () => {
    expect(nightEventById('headliner', SEED)).toBeUndefined();
    expect(nightEventById('nothing:3', SEED)).toBeUndefined();
    expect(nightEventById('headliner:-1', SEED)).toBeUndefined();
    expect(nightEventById('headliner:1e3', SEED)).toBeUndefined();
    expect(nightEventById(`headliner:${HEADLINER_DAY + 1}`, SEED)).toBeUndefined();
    expect(nightEventById(`headliner:${HEADLINER_DAY}`, SEED)?.venueId).toBe(DEEP_END);
  });

  it('holds a venue night across midnight to the night it started on', () => {
    const night = venueNightAt(DEEP_END, at(HEADLINER_DAY + 1, 2), SEED);
    expect(night?.window.day).toBe(HEADLINER_DAY);
    expect(night?.event?.seriesId).toBe('headliner');
    expect(venueNightAt(DEEP_END, at(HEADLINER_DAY, 12), SEED)).toBeUndefined();
    expect(venueNightAt('nowhere', at(HEADLINER_DAY, 23), SEED)).toBeUndefined();
  });
});

describe('buyTicket', () => {
  const event = eventOf('headliner', HEADLINER_DAY);
  const before = at(HEADLINER_DAY - 3, 14);

  it('debits exactly the content price and adds the ticket after the debit', () => {
    const wallet = rich();
    const result = buyTicket({
      wallet,
      tickets: [],
      event,
      clock: before,
      requestId: 'r1',
      soldToPlayers: 0,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(event.entry.kind === 'ticket' && event.entry.priceMinor).toBe(coins(45));
    expect(wallet.balanceMinor - result.wallet.balanceMinor).toBe(coins(45));
    expect(result.ticket).toEqual({
      eventId: event.id,
      day: HEADLINER_DAY,
      paidMinor: coins(45),
      requestId: 'r1',
    });
    expect(result.tickets).toHaveLength(1);
    expect(result.txn?.kind).toBe('spend');
    expect(result.txn?.note).toBe('Ticket, The Deep End');
    expect(ledgerBalances(result.wallet)).toBe(true);
  });

  it('a repeated request id moves no money and returns the first ticket', () => {
    const first = buyTicket({
      wallet: rich(),
      tickets: [],
      event,
      clock: before,
      requestId: 'tap',
      soldToPlayers: 0,
    });
    if (!first.ok) throw new Error('first sale failed');
    const again = buyTicket({
      wallet: first.wallet,
      tickets: first.tickets,
      event,
      clock: before,
      requestId: 'tap',
      soldToPlayers: 1,
    });
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.repeat).toBe(true);
    expect(again.txn).toBeUndefined();
    expect(again.wallet).toBe(first.wallet);
    expect(again.tickets).toHaveLength(1);
  });

  it('a second request for a night already held is refused and moves nothing', () => {
    const first = buyTicket({
      wallet: rich(),
      tickets: [],
      event,
      clock: before,
      requestId: 'a',
      soldToPlayers: 0,
    });
    if (!first.ok) throw new Error('first sale failed');
    const second = buyTicket({
      wallet: first.wallet,
      tickets: first.tickets,
      event,
      clock: before,
      requestId: 'b',
      soldToPlayers: 1,
    });
    expect(second).toMatchObject({ ok: false, code: 'holding', reason: NIGHT_LINES.holding });
  });

  it('refuses when short with the exact shortfall and announces nothing', () => {
    const wallet = openWallet('ada', coins(39));
    const result = buyTicket({
      wallet,
      tickets: [],
      event,
      clock: before,
      requestId: 'r',
      soldToPlayers: 0,
    });
    expect(result).toEqual({
      ok: false,
      code: 'short',
      reason: NIGHT_LINES.short,
      shortMinor: coins(6),
    });
    expect(wallet.ledger).toHaveLength(1);
  });

  it('refuses a sold-out night', () => {
    const left = ticketsLeft(event, before, 0);
    expect(left).toBeGreaterThan(0);
    const result = buyTicket({
      wallet: rich(),
      tickets: [],
      event,
      clock: before,
      requestId: 'r',
      soldToPlayers: left,
    });
    expect(result).toMatchObject({ ok: false, code: 'sold-out', reason: NIGHT_LINES.soldOut });
  });

  it('never sells the players\u2019 reserve to the city, so a night sells out only to players', () => {
    for (const minute of [0, 12 * 60, 22 * 60, 22 * 60 + 59]) {
      const left = ticketsLeft(event, at(HEADLINER_DAY, Math.floor(minute / 60), minute % 60), 0);
      expect(left).toBeGreaterThanOrEqual(Math.floor(380 * NIGHT_TICKETS.playerReserve));
    }
    const reserve = ticketsLeft(event, at(HEADLINER_DAY, 22, 59), 0);
    expect(ticketsLeft(event, at(HEADLINER_DAY, 22, 59), reserve)).toBe(0);
  });

  it('lets a player on move-in day buy every ticketed night, at any hour before its doors', () => {
    for (const night of programmeFor(1, SEED)) {
      if (night.entry.kind !== 'ticket') continue;
      for (let minute = 0; minute < night.starts; minute += 30) {
        const sale = buyTicket({
          wallet: rich(),
          tickets: [],
          event: night,
          clock: { day: 1, minuteOfDay: minute },
          requestId: `r${String(minute)}`,
          soldToPlayers: 0,
        });
        expect(sale.ok, `${night.id} at ${String(minute)}`).toBe(true);
      }
    }
    /* And every ticketed night in the first week, an hour before its doors. */
    for (let day = 1; day <= 7; day += 1) {
      for (const night of programmeFor(day, SEED)) {
        if (night.entry.kind !== 'ticket') continue;
        const sale = buyTicket({
          wallet: rich(),
          tickets: [],
          event: night,
          clock: { day, minuteOfDay: night.starts - 60 },
          requestId: 'r',
          soldToPlayers: 0,
        });
        expect(sale.ok, night.id).toBe(true);
      }
    }
  });

  it('sells faster nearer the night', () => {
    const weekOut = ticketsSoldToCity(event, at(HEADLINER_DAY - 7, 23));
    const dayOut = ticketsSoldToCity(event, at(HEADLINER_DAY - 1, 23));
    expect(dayOut).toBeGreaterThan(weekOut);
    expect(event.entry.kind === 'ticket' && weekOut).toBe(
      Math.floor(380 * NIGHT_TICKETS.earlyShare * NIGHT_TICKETS.headlineBoost),
    );
  });

  it('refuses a night that has been and gone, and one not yet on sale', () => {
    const past = buyTicket({
      wallet: rich(),
      tickets: [],
      event,
      clock: at(HEADLINER_DAY + 1, 5),
      requestId: 'r',
      soldToPlayers: 0,
    });
    expect(past).toMatchObject({ ok: false, code: 'past' });
    const early = buyTicket({
      wallet: rich(),
      tickets: [],
      event,
      clock: at(HEADLINER_DAY - 8, 12),
      requestId: 'r',
      soldToPlayers: 0,
    });
    expect(early).toMatchObject({ ok: false, code: 'not-on-sale' });
  });

  it('refuses a ticket for a door night', () => {
    const door = eventOf('deep-night', DEEP_NIGHT_DAY);
    const result = buyTicket({
      wallet: rich(),
      tickets: [],
      event: door,
      clock: at(DEEP_NIGHT_DAY, 12),
      requestId: 'r',
      soldToPlayers: 0,
    });
    expect(result).toMatchObject({ ok: false, code: 'door-only', reason: NIGHT_LINES.doorOnly });
  });
});

describe('checkEntry', () => {
  const deep = venue(DEEP_END);
  const nightFor = (clock: SimClock) => venueNightAt(DEEP_END, clock, SEED);
  const friday = at(DEEP_NIGHT_DAY, 23);

  it('lets a dressed, rested guest in on a door night and names the door price', () => {
    const check = checkEntry(deep, guest(), friday, nightFor(friday), 100);
    expect(check).toEqual({
      ok: true,
      line: NIGHT_LINES.welcome,
      owedMinor: coins(40),
      nightDay: DEEP_NIGHT_DAY,
    });
  });

  it('refuses sleepwear at The Deep End, but never bare paws', () => {
    const check = checkEntry(
      deep,
      guest({ wearing: ['pyjama-set'] }),
      friday,
      nightFor(friday),
      100,
    );
    expect(check).toMatchObject({ ok: false, code: 'sleepwear', line: NIGHT_LINES.sleepwear });
    expect(checkEntry(deep, guest({ wearing: [] }), friday, nightFor(friday), 100).ok).toBe(true);
  });

  it('refuses a non-smart guest at Thin Air, and lets a blazer in', () => {
    const thin = venue(THIN_AIR);
    const clock = at(DEEP_NIGHT_DAY, 19);
    const night = venueNightAt(THIN_AIR, clock, SEED);
    expect(checkEntry(thin, guest({ wearing: ['hoodie'] }), clock, night, 10)).toMatchObject({
      ok: false,
      code: 'not-smart',
    });
    expect(checkEntry(thin, guest({ wearing: ['smart-blazer'] }), clock, night, 10)).toMatchObject({
      ok: true,
      owedMinor: 0,
    });
    expect(dressRefusal('smart', ['smart-blazer', 'dressing-gown'])).toBe('sleepwear');
  });

  it('refuses a group over the cap', () => {
    expect(checkEntry(deep, guest({ groupSize: 7 }), friday, nightFor(friday), 0)).toMatchObject({
      ok: false,
      code: 'group',
    });
  });

  it('refuses over capacity', () => {
    expect(
      checkEntry(deep, guest({ groupSize: 2 }), friday, nightFor(friday), deep.capacity - 1),
    ).toMatchObject({ ok: false, code: 'full' });
  });

  it('refuses a wobbly guest where the venue says so, not at Small Hours', () => {
    expect(checkEntry(deep, guest({ energy: 10 }), friday, nightFor(friday), 0)).toMatchObject({
      ok: false,
      code: 'wobbly',
    });
    const small = venue(SMALL_HOURS);
    const clock = at(DEEP_NIGHT_DAY, 23);
    expect(
      checkEntry(small, guest({ sanity: 5 }), clock, venueNightAt(SMALL_HOURS, clock, SEED), 0).ok,
    ).toBe(true);
  });

  it('refuses no ticket on a ticketed night, and lets a ticket in free', () => {
    const clock = at(HEADLINER_DAY, 23, 30);
    const night = nightFor(clock);
    expect(checkEntry(deep, guest(), clock, night, 50)).toMatchObject({
      ok: false,
      code: 'ticket-only',
    });
    const ticket: NightTicket = {
      eventId: nightEventId('headliner', HEADLINER_DAY),
      day: HEADLINER_DAY,
      paidMinor: coins(45),
      requestId: 'r',
    };
    expect(checkEntry(deep, guest({ tickets: [ticket] }), clock, night, 50)).toMatchObject({
      ok: true,
      owedMinor: 0,
    });
  });

  it('refuses after last entry and when shut', () => {
    const late = at(DEEP_NIGHT_DAY + 1, 3, 10);
    expect(checkEntry(deep, guest(), late, nightFor(late), 0)).toMatchObject({
      ok: false,
      code: 'last-entry',
    });
    const noon = at(DEEP_NIGHT_DAY, 12);
    expect(checkEntry(deep, guest(), noon, nightFor(noon), 0)).toMatchObject({
      ok: false,
      code: 'shut',
      line: NIGHT_LINES.shut,
    });
  });

  it('charges the venue door price on a night with no event', () => {
    const monday = dayOn(0, 8);
    const clock = at(monday, 23);
    expect(checkEntry(deep, guest(), clock, nightFor(clock), 0)).toMatchObject({
      ok: true,
      owedMinor: coins(40),
    });
    const half = venue(HALF_MEASURES);
    const evening = at(monday, 20);
    expect(
      checkEntry(half, guest(), evening, venueNightAt(HALF_MEASURES, evening, SEED), 0),
    ).toMatchObject({ ok: true, owedMinor: 0 });
  });
});

describe('admitGuest', () => {
  const deep = venue(DEEP_END);
  const clock = at(DEEP_NIGHT_DAY, 23);
  const night = venueNightAt(DEEP_END, clock, SEED);

  it('charges the door price exactly once a night', () => {
    const first = admitGuest({
      venue: deep,
      guest: guest(),
      wallet: rich(),
      admissions: [],
      clock,
      night,
      occupancy: 100,
    });
    if (!first.ok) throw new Error('refused');
    expect(first.paidMinor).toBe(coins(40));
    expect(first.txn?.note).toBe('Door, The Deep End');
    expect(first.admissions).toEqual([admissionKey(DEEP_END, DEEP_NIGHT_DAY)]);
    const later = at(DEEP_NIGHT_DAY + 1, 1);
    const back = admitGuest({
      venue: deep,
      guest: guest(),
      wallet: first.wallet,
      admissions: first.admissions,
      clock: later,
      night: venueNightAt(DEEP_END, later, SEED),
      occupancy: 300,
    });
    expect(back).toMatchObject({ ok: true, paidMinor: 0 });
    if (back.ok) expect(back.wallet).toBe(first.wallet);
  });

  it('refuses when the door price is more than the wallet, moving nothing', () => {
    const wallet = openWallet('ada', coins(15));
    const result = admitGuest({
      venue: deep,
      guest: guest(),
      wallet,
      admissions: [],
      clock,
      night,
      occupancy: 0,
    });
    expect(result).toEqual({
      ok: false,
      code: 'short',
      line: NIGHT_LINES.short,
      shortMinor: coins(25),
    });
  });

  it('passes refusals from the door straight through', () => {
    const result = admitGuest({
      venue: deep,
      guest: guest({ wearing: ['dressing-gown'] }),
      wallet: rich(),
      admissions: [],
      clock,
      night,
      occupancy: 0,
    });
    expect(result).toMatchObject({ ok: false, code: 'sleepwear' });
  });
});

describe('occupancy and the queue', () => {
  const deep = venue(DEEP_END);

  it('is empty when shut and full-ish at the peak', () => {
    expect(occupancyAt(deep, at(5, 12), false)).toBe(0);
    const peak = occupancyAt(deep, at(5, 1), false);
    expect(peak).toBe(Math.round(deep.capacity * 0.92));
    expect(occupancyAt(deep, at(5, 1), true)).toBe(deep.capacity);
  });

  it('eases between the hourly marks', () => {
    const quarter = occupancyAt(deep, at(5, 22, 15), false);
    expect(quarter).toBe(Math.round(deep.capacity * (0.25 + (0.6 - 0.25) * 0.25)));
  });

  it('is deterministic', () => {
    expect(occupancyAt(deep, at(9, 23, 17), true)).toBe(occupancyAt(deep, at(9, 23, 17), true));
  });

  it('has no queue below the threshold and none when shut', () => {
    const clock = at(5, 23);
    expect(
      queueWait(deep, Math.floor(deep.capacity * (NIGHT_DOOR.queueFrom - 0.01)), clock),
    ).toEqual({ length: 0, minutes: 0, atLimit: false });
    expect(queueWait(deep, deep.capacity, at(5, 12))).toEqual({
      length: 0,
      minutes: 0,
      atLimit: false,
    });
  });

  it('grows with the crowd and reaches the limit when full', () => {
    const clock = at(5, 23);
    const busy = queueWait(deep, Math.round(deep.capacity * 0.85), clock);
    const busier = queueWait(deep, Math.round(deep.capacity * 0.95), clock);
    expect(busy.length).toBeGreaterThan(0);
    expect(busier.minutes).toBeGreaterThanOrEqual(busy.minutes);
    const full = queueWait(deep, deep.capacity, clock);
    expect(full.minutes).toBe(NIGHT_DOOR.longestWaitMinutes);
    expect(full.atLimit).toBe(true);
  });

  it('a live venue moves its queue faster than a club at the same share', () => {
    const live = venue(LOUD_NEIGHBOURS);
    const clock = at(5, 21);
    const club = queueWait(deep, Math.round(deep.capacity * 0.85), at(5, 23));
    const gig = queueWait(live, Math.round(live.capacity * 0.85), clock);
    expect(gig.minutes).toBeLessThanOrEqual(club.minutes);
  });
});

describe('orderAtBar', () => {
  const deep = venue(DEEP_END);
  const open = at(5, 23);
  const water = deep.menu.reduce((low, line) => (line.priceMinor < low.priceMinor ? line : low));

  it('debits the menu price and names the line', () => {
    const wallet = rich();
    const result = orderAtBar(wallet, deep, water.id, open);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(wallet.balanceMinor - result.wallet.balanceMinor).toBe(water.priceMinor);
    expect(result.txn.note).toBe(`${water.name}, The Deep End`);
    expect(ledgerBalances(result.wallet)).toBe(true);
  });

  it('refuses a line from another venue, a shut bar, and a short wallet', () => {
    const other = venue(SMALL_HOURS).menu[0];
    expect(other).toBeDefined();
    expect(orderAtBar(rich(), deep, other?.id ?? '', open)).toMatchObject({
      ok: false,
      code: 'not-on-menu',
    });
    expect(orderAtBar(rich(), deep, water.id, at(5, 12))).toMatchObject({
      ok: false,
      code: 'bar-shut',
    });
    const broke = openWallet('ada', 1);
    expect(orderAtBar(broke, deep, water.id, open)).toEqual({
      ok: false,
      code: 'short',
      reason: NIGHT_LINES.short,
      shortMinor: water.priceMinor - 1,
    });
  });
});
