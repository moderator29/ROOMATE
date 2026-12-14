import { beforeEach, describe, expect, it } from 'vitest';
import { DEEP_END, NIGHT_LINES, PURSE, coins, nightVenueById } from '@roomate/content';
import type { NightGuest } from '@roomate/sim';
import { useProfile } from '../../../state/profile.ts';
import { useNightOut } from './nightOutStore.ts';
import { ticketState } from './tonight.ts';

const SEED = 7;
/* Day 1 is a Friday: Deep Night at The Deep End, door 40. */
const FRIDAY_LATE = { day: 1, minuteOfDay: 23 * 60 };

const guest = (extra: Partial<NightGuest> = {}): NightGuest => ({
  wearing: [],
  energy: 90,
  sanity: 90,
  groupSize: 1,
  tickets: [],
  ...extra,
});

describe('the door and the bar, through the purse', () => {
  beforeEach(() => {
    useProfile.getState().reset();
    useNightOut.getState().reset();
  });

  it('reads the queue from how full the club is', () => {
    const queue = useNightOut.getState().joinQueue(DEEP_END, { day: 2, minuteOfDay: 60 }, SEED);
    expect(queue.length).toBeGreaterThan(0);
    expect(useNightOut.getState().queues[DEEP_END]).toEqual(queue);
  });

  it('lets a guest in and charges the door price once a night', () => {
    const first = useNightOut.getState().atDoor(DEEP_END, guest(), FRIDAY_LATE, SEED);
    expect(first).toEqual({ ok: true, line: NIGHT_LINES.welcome, paidMinor: coins(40) });
    const again = useNightOut
      .getState()
      .atDoor(DEEP_END, guest(), { day: 2, minuteOfDay: 60 }, SEED);
    expect(again).toMatchObject({ ok: true, paidMinor: 0 });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start - coins(40));
  });

  it('turns away pyjamas with the door line, charging nothing', () => {
    const answer = useNightOut
      .getState()
      .atDoor(DEEP_END, guest({ wearing: ['pyjama-set'] }), FRIDAY_LATE, SEED);
    expect(answer).toEqual({ ok: false, line: NIGHT_LINES.sleepwear, shortByMinor: 0 });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
  });

  it('says how short the purse is at the door', () => {
    useProfile.setState({ coinsMinor: coins(15) });
    const answer = useNightOut.getState().atDoor(DEEP_END, guest(), FRIDAY_LATE, SEED);
    expect(answer).toEqual({ ok: false, line: NIGHT_LINES.short, shortByMinor: coins(25) });
  });

  it('orders from the bar through the purse, and refuses when short', () => {
    const venue = nightVenueById(DEEP_END);
    const water = venue?.menu.find((line) => line.id === 'deep-end-water');
    expect(water).toBeDefined();
    const served = useNightOut.getState().order(DEEP_END, 'deep-end-water', FRIDAY_LATE);
    expect(served).toMatchObject({ ok: true, paidMinor: water?.priceMinor });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start - (water?.priceMinor ?? 0));
    useProfile.setState({ coinsMinor: 1 });
    expect(useNightOut.getState().order(DEEP_END, 'deep-end-cooler', FRIDAY_LATE)).toMatchObject({
      ok: false,
      reason: NIGHT_LINES.short,
    });
    expect(useProfile.getState().coinsMinor).toBe(1);
  });
});

describe('a ticket in the Papers', () => {
  it('is coming up, then on, then been and gone', () => {
    const ticket = { eventId: 'headliner:2', day: 2, paidMinor: coins(45), requestId: 'r' };
    expect(ticketState(ticket, { day: 2, minuteOfDay: 12 * 60 }, SEED)).toBe('upcoming');
    expect(ticketState(ticket, { day: 3, minuteOfDay: 60 }, SEED)).toBe('on');
    expect(ticketState(ticket, { day: 3, minuteOfDay: 5 * 60 }, SEED)).toBe('gone');
    expect(ticketState({ ...ticket, eventId: 'nothing:2' }, { day: 2, minuteOfDay: 0 }, SEED)).toBe(
      'gone',
    );
  });
});
