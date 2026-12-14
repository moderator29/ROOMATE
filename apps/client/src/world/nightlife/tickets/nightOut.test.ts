import { beforeEach, describe, expect, it } from 'vitest';
import { DEEP_END, NIGHT_LINES, PURSE, SMALL_HOURS, coins, nightVenueById } from '@roomate/content';
import { createNeeds, type NightGuest } from '@roomate/sim';
import { useGameStore } from '../../../game/store.ts';
import { useNetStore } from '../../../net/store.ts';
import { useProfile } from '../../../state/profile.ts';
import { useNightOut } from './nightOutStore.ts';
import { ticketWire } from './ticketWire.ts';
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

const door = () => useNightOut.getState().door[DEEP_END];
const bar = (venueId = DEEP_END) => useNightOut.getState().bar[venueId];

describe('the door and the bar, alone, through the purse', () => {
  beforeEach(() => {
    useProfile.getState().reset();
    useNightOut.getState().reset();
    ticketWire.plug(null);
  });

  it('reads the queue from how full the club is', () => {
    const queue = useNightOut.getState().joinQueue(DEEP_END, { day: 2, minuteOfDay: 60 }, SEED);
    expect(queue.length).toBeGreaterThan(0);
    expect(useNightOut.getState().queues[DEEP_END]).toEqual(queue);
  });

  it('lets a guest in and charges the door price once a night', () => {
    useNightOut.getState().atDoor(DEEP_END, guest(), FRIDAY_LATE, SEED, 'd1');
    expect(door()).toEqual({ kind: 'in', line: NIGHT_LINES.welcome, paidMinor: coins(40) });
    useNightOut.getState().atDoor(DEEP_END, guest(), { day: 2, minuteOfDay: 60 }, SEED, 'd2');
    expect(door()).toMatchObject({ kind: 'in', paidMinor: 0 });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start - coins(40));
  });

  it('turns away pyjamas with the door line, charging nothing', () => {
    useNightOut
      .getState()
      .atDoor(DEEP_END, guest({ wearing: ['pyjama-set'] }), FRIDAY_LATE, SEED, 'd');
    expect(door()).toEqual({ kind: 'refused', line: NIGHT_LINES.sleepwear, shortByMinor: 0 });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
  });

  it('says how short the purse is at the door', () => {
    useProfile.setState({ coinsMinor: coins(15) });
    useNightOut.getState().atDoor(DEEP_END, guest(), FRIDAY_LATE, SEED, 'd');
    expect(door()).toEqual({ kind: 'refused', line: NIGHT_LINES.short, shortByMinor: coins(25) });
  });

  it('orders from the bar through the purse, and refuses when short', () => {
    const water = nightVenueById(DEEP_END)?.menu.find((line) => line.id === 'deep-end-water');
    useNightOut.getState().order(DEEP_END, 'deep-end-water', FRIDAY_LATE, 'b1');
    expect(bar()).toMatchObject({ kind: 'served', paidMinor: water?.priceMinor });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start - (water?.priceMinor ?? 0));
    useProfile.setState({ coinsMinor: 1 });
    useNightOut.getState().order(DEEP_END, 'deep-end-cooler', FRIDAY_LATE, 'b2');
    expect(bar()).toMatchObject({ kind: 'refused', reason: NIGHT_LINES.short });
    expect(useProfile.getState().coinsMinor).toBe(1);
  });

  it('applies what a dish restores, through the sim, once served', () => {
    const noodles = nightVenueById(SMALL_HOURS)?.menu.find(
      (line) => line.restores?.hunger !== undefined,
    );
    expect(noodles).toBeDefined();
    useGameStore.getState().patch({ needs: createNeeds({ hunger: 20 }) });
    useNightOut
      .getState()
      .order(SMALL_HOURS, noodles?.id ?? '', { day: 1, minuteOfDay: 23 * 60 }, 'f');
    expect(useGameStore.getState().needs.hunger).toBe(
      Math.min(100, 20 + (noodles?.restores?.hunger ?? 0)),
    );
  });
});

describe('the door and the bar, online in a flat', () => {
  beforeEach(() => {
    useProfile.getState().reset();
    useNightOut.getState().reset();
  });

  it('defers to the room: waits, then shows its answer, and moves no local coins', () => {
    const sent: string[] = [];
    ticketWire.plug({
      buyTicket: () => undefined,
      enterVenue: (venueId, requestId, wearing) =>
        sent.push(`door:${venueId}:${requestId}:${wearing.join(',')}`),
      orderDrink: (venueId, lineId, requestId) =>
        sent.push(`bar:${venueId}:${lineId}:${requestId}`),
    });
    useNetStore.getState().setStatus('connected');
    useNightOut
      .getState()
      .atDoor(DEEP_END, guest({ wearing: ['denim-shirt'] }), FRIDAY_LATE, SEED, 'd9');
    useNightOut.getState().atDoor(DEEP_END, guest(), FRIDAY_LATE, SEED, 'd9');
    expect(sent).toEqual(['door:deep-end:d9:denim-shirt']);
    expect(door()).toEqual({ kind: 'waiting', requestId: 'd9' });
    useNightOut.getState().receiveEntered({
      requestId: 'd9',
      venueId: DEEP_END,
      line: NIGHT_LINES.welcome,
      paidMinor: coins(40),
      leftMinor: PURSE.start - coins(40),
    });
    expect(door()).toMatchObject({ kind: 'in', paidMinor: coins(40) });

    useNightOut.getState().order(DEEP_END, 'deep-end-cooler', FRIDAY_LATE, 'b9');
    expect(sent[1]).toBe('bar:deep-end:deep-end-cooler:b9');
    useNightOut.getState().receiveServed({
      requestId: 'b9',
      venueId: DEEP_END,
      lineId: 'deep-end-cooler',
      paidMinor: coins(18),
      leftMinor: PURSE.start - coins(58),
    });
    expect(bar()).toMatchObject({ kind: 'served', name: 'Neon cooler', paidMinor: coins(18) });
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
    useNightOut.getState().receiveDrinkRefused({
      requestId: 'b10',
      venueId: DEEP_END,
      lineId: 'deep-end-cooler',
      code: 'short',
      reason: NIGHT_LINES.short,
      shortByMinor: coins(3),
    });
    expect(bar()).toEqual({ kind: 'refused', reason: NIGHT_LINES.short, shortByMinor: coins(3) });
    ticketWire.plug(null);
    useNetStore.getState().setStatus('idle');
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
