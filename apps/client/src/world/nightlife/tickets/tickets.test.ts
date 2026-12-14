import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NIGHT_LINES, PURSE, coins } from '@roomate/content';
import { nightEventById, nightWeekdayOf, type NightGuest } from '@roomate/sim';
import { useProfile } from '../../../state/profile.ts';
import { useTickets, parseTickets } from './ticketStore.ts';
import { ticketWire } from './ticketWire.ts';
import { nightSheet, tonightRows } from './tonight.ts';
import { useNetStore } from '../../../net/store.ts';

const SEED = 7;
/* Day 2 is a Saturday: the Headliner at The Deep End, Brass Night at Loud Neighbours. */
const SATURDAY = 2;
const AFTERNOON = { day: SATURDAY, minuteOfDay: 14 * 60 };

function event(id: string) {
  const found = nightEventById(id, SEED);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
}

const guest = (extra: Partial<NightGuest> = {}): NightGuest => ({
  wearing: ['denim-shirt'],
  energy: 80,
  sanity: 80,
  groupSize: 1,
  tickets: [],
  ...extra,
});

describe('the box office view model', () => {
  it('lists tonight then tomorrow, with prices and what is left', () => {
    expect(nightWeekdayOf(SATURDAY)).toBe(5);
    const rows = tonightRows(AFTERNOON, SEED, []);
    const tonight = rows.filter((row) => row.when === 'tonight').map((row) => row.event.seriesId);
    expect(tonight).toEqual(expect.arrayContaining(['headliner', 'brass-night', 'late-grill']));
    const headliner = rows.find((row) => row.event.seriesId === 'headliner');
    expect(headliner?.entry).toBe('Ticket 45');
    expect(headliner?.ticketed).toBe(true);
    expect(headliner?.soldOut).toBe(false);
    expect(headliner?.left).toBeGreaterThan(0);
    expect(rows.some((row) => row.when === 'tomorrow')).toBe(true);
  });

  it('marks a night held, and a night sold out once players hold the reserve', () => {
    const held = tonightRows(AFTERNOON, SEED, [
      {
        eventId: `headliner:${String(SATURDAY)}`,
        day: SATURDAY,
        paidMinor: coins(45),
        requestId: 'r',
      },
    ]);
    expect(held.find((row) => row.event.seriesId === 'headliner')?.held).toBe(true);
    const late = tonightRows({ day: SATURDAY, minuteOfDay: 22 * 60 }, SEED, []);
    expect(late.find((row) => row.event.seriesId === 'headliner')?.soldOut).toBe(false);
  });

  it('drops a night that has ended, and keeps last night running after midnight', () => {
    const afterMidnight = tonightRows({ day: SATURDAY + 1, minuteOfDay: 60 }, SEED, []);
    const tonight = afterMidnight
      .filter((row) => row.when === 'tonight')
      .map((r) => r.event.seriesId);
    expect(tonight).toContain('headliner');
    expect(tonight).not.toContain('brass-night');
  });

  it('says what the door will say to the player as they are', () => {
    const row = tonightRows(AFTERNOON, SEED, []).find((r) => r.event.seriesId === 'headliner');
    if (row === undefined) throw new Error('no headliner');
    expect(nightSheet(row, AFTERNOON, SEED, guest()).doorSays).toBe(NIGHT_LINES.ticketOnly);
    expect(nightSheet(row, AFTERNOON, SEED, guest({ wearing: ['pyjama-set'] })).doorSays).toBe(
      NIGHT_LINES.sleepwear,
    );
    const ok = nightSheet(
      row,
      AFTERNOON,
      SEED,
      guest({
        tickets: [{ eventId: row.event.id, day: SATURDAY, paidMinor: coins(45), requestId: 'r' }],
      }),
    );
    expect(ok.doorOk).toBe(true);
    expect(ok.menu.length).toBe(row.venue.menu.length);
  });
});

describe('the ticket store, alone', () => {
  beforeEach(() => {
    useProfile.getState().reset();
    useTickets.getState().reset();
    ticketWire.plug(null);
  });

  it('buys through the sim on the profile purse, once per request id', () => {
    const night = event(`brass-night:${String(SATURDAY)}`);
    useTickets.getState().buy(night, AFTERNOON, 'press-1');
    useTickets.getState().buy(night, AFTERNOON, 'press-1');
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start - coins(28));
    expect(useTickets.getState().tickets).toHaveLength(1);
    expect(useTickets.getState().answers[night.id]).toMatchObject({
      kind: 'bought',
      paidMinor: coins(28),
    });
  });

  it('refuses with the sentence and the shortfall, moving nothing', () => {
    useProfile.setState({ coinsMinor: coins(10) });
    const night = event(`brass-night:${String(SATURDAY)}`);
    useTickets.getState().buy(night, AFTERNOON, 'press-2');
    expect(useProfile.getState().coinsMinor).toBe(coins(10));
    expect(useTickets.getState().tickets).toHaveLength(0);
    expect(useTickets.getState().answers[night.id]).toEqual({
      kind: 'refused',
      reason: NIGHT_LINES.short,
      shortByMinor: coins(18),
    });
  });
});

describe('the ticket store, online in a flat', () => {
  beforeEach(() => {
    useProfile.getState().reset();
    useTickets.getState().reset();
  });

  it('sends the intent, holds nothing until ticketBought, and touches no local coins', () => {
    const sent: [string, string][] = [];
    ticketWire.plug({
      buyTicket: (eventId, requestId) => sent.push([eventId, requestId]),
      enterVenue: () => undefined,
      orderDrink: () => undefined,
    });
    useNetStore.getState().setStatus('connected');
    const night = event(`headliner:${String(SATURDAY)}`);
    useTickets.getState().buy(night, AFTERNOON, 'press-3');
    useTickets.getState().buy(night, AFTERNOON, 'press-3');
    expect(sent).toEqual([[night.id, 'press-3']]);
    expect(useTickets.getState().tickets).toHaveLength(0);
    expect(useTickets.getState().answers[night.id]).toEqual({
      kind: 'waiting',
      requestId: 'press-3',
    });

    useTickets.getState().receiveBought({
      requestId: 'press-3',
      eventId: night.id,
      paidMinor: coins(45),
      leftMinor: PURSE.start - coins(45),
    });
    expect(useTickets.getState().tickets).toEqual([
      { eventId: night.id, day: SATURDAY, paidMinor: coins(45), requestId: 'press-3' },
    ]);
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
    ticketWire.plug(null);
    useNetStore.getState().setStatus('idle');
  });

  it('gives the button back when the server never answers, and resends under the first id', () => {
    vi.useFakeTimers();
    const sent: [string, string][] = [];
    ticketWire.plug({
      buyTicket: (eventId, requestId) => sent.push([eventId, requestId]),
      enterVenue: () => undefined,
      orderDrink: () => undefined,
    });
    useNetStore.getState().setStatus('connected');
    const night = event(`headliner:${String(SATURDAY)}`);
    useTickets.getState().buy(night, AFTERNOON, 'press-7');
    vi.advanceTimersByTime(8000);
    expect(useTickets.getState().answers[night.id]).toBeUndefined();
    useTickets.getState().buy(night, AFTERNOON, 'press-8');
    expect(sent).toEqual([
      [night.id, 'press-7'],
      [night.id, 'press-7'],
    ]);
    ticketWire.plug(null);
    useNetStore.getState().setStatus('idle');
    vi.useRealTimers();
  });

  it('shows the server refusal as it was sent', () => {
    useTickets.getState().receiveRefused({
      requestId: 'press-4',
      eventId: 'big-room:1',
      code: 'sold-out',
      reason: NIGHT_LINES.soldOut,
      shortByMinor: 0,
    });
    expect(useTickets.getState().answers['big-room:1']).toMatchObject({
      reason: NIGHT_LINES.soldOut,
    });
  });

  it('reads back only well-formed tickets from storage', () => {
    expect(parseTickets([{ eventId: 'x:1', day: 1, paidMinor: 100, requestId: 'r' }])).toHaveLength(
      1,
    );
    expect(parseTickets([{ eventId: 'x', day: -1 }])).toEqual([]);
    expect(parseTickets('nonsense')).toEqual([]);
  });
});
