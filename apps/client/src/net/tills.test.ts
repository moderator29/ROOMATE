import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FORKYARD_PLACE, brandById, coins } from '@roomate/content';
import type { OrderAtCounterIntent } from '@roomate/shared';
import { useCounterOrder } from '../state/counterOrder.ts';
import { useGiftPress, type GiftPress } from '../state/giftPress.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { plugTills, unplugTills } from './tills.ts';

const NOON = { day: 2, minuteOfDay: 12 * 60 };
const line = brandById('long-pull')?.menu?.[0];
const order = { brandId: 'long-pull', lineId: line?.id ?? '', count: 1 };

function room(): {
  orders: OrderAtCounterIntent[];
  gifts: GiftPress[];
  orderAtCounter: (intent: OrderAtCounterIntent) => void;
  sendGift: (press: GiftPress) => void;
} {
  const orders: OrderAtCounterIntent[] = [];
  const gifts: GiftPress[] = [];
  return {
    orders,
    gifts,
    orderAtCounter: (intent) => {
      orders.push(intent);
    },
    sendGift: (press) => {
      gifts.push(press);
    },
  };
}

const hunger = (): number => useGameStore.getState().needs.hunger;

beforeEach(() => {
  useCounterOrder.setState({ waiting: null, answer: null, receipts: [], unanswered: null });
  useGiftPress.setState({ waiting: null });
  useProfile.setState({ coinsMinor: coins(500), name: 'Scrapper' });
  useGameStore.setState((s) => ({ needs: { ...s.needs, hunger: 20 } }));
});

afterEach(() => {
  unplugTills();
  vi.unstubAllEnvs();
});

describe('ordering at the food court with a server up', () => {
  it('is served there and then: a shared place has no purse to ask', () => {
    const court = room();
    plugTills(court, { status: 'connected', area: FORKYARD_PLACE });
    useCounterOrder.getState().place(order, NOON);
    expect(court.orders).toEqual([]);
    expect(useCounterOrder.getState().waiting).toBeNull();
    expect(useCounterOrder.getState().answer).toMatchObject({ ok: true });
    expect(hunger()).toBeGreaterThan(20);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - (line?.priceMinor ?? 0));
  });

  it('goes to the room only in a flat, and only while it is connected', () => {
    const flat = room();
    plugTills(flat, { status: 'reconnecting', area: undefined });
    useCounterOrder.getState().place(order, NOON);
    expect(flat.orders).toEqual([]);
    plugTills(flat, { status: 'connected', area: undefined });
    useCounterOrder.getState().place(order, NOON);
    expect(flat.orders).toHaveLength(1);
  });
});

describe('an answer that never came', () => {
  it('is asked for again under the same id, in the next room, and feeds him once', () => {
    const first = room();
    plugTills(first, { status: 'connected', area: undefined });
    const id = useCounterOrder.getState().place(order, NOON);
    expect(first.orders).toHaveLength(1);

    /* The line goes down with the order paid and the answer lost. */
    unplugTills();
    expect(useCounterOrder.getState().waiting).toBeNull();
    expect(hunger()).toBe(20);

    /* Walking through a shared place asks nobody. */
    const street = room();
    plugTills(street, { status: 'connected', area: 'somewhere-shared' });
    expect(street.orders).toEqual([]);

    const next = room();
    plugTills(next, { status: 'connected', area: undefined });
    expect(next.orders).toEqual([{ ...order, requestId: id }]);
    const served = {
      ok: true,
      requestId: id ?? '',
      ...order,
      paidMinor: line?.priceMinor ?? 0,
    } as const;
    useCounterOrder.getState().settle(served);
    const fed = hunger();
    expect(fed).toBeGreaterThan(20);

    /* Answered: neither a second word nor another cut feeds him again. */
    useCounterOrder.getState().settle(served);
    plugTills(next, { status: 'reconnecting', area: undefined });
    plugTills(next, { status: 'connected', area: undefined });
    expect(next.orders).toHaveLength(1);
    expect(hunger()).toBe(fed);
  });

  it('that turns out to be a refusal feeds nothing and is not asked again', () => {
    const flat = room();
    plugTills(flat, { status: 'connected', area: undefined });
    const requestId = useCounterOrder.getState().place(order, NOON) ?? '';
    plugTills(flat, { status: 'reconnecting', area: undefined });
    plugTills(flat, { status: 'connected', area: undefined });
    expect(flat.orders.map((sent) => sent.requestId)).toEqual([requestId, requestId]);
    useCounterOrder.getState().settle({
      ok: false,
      requestId,
      brandId: order.brandId,
      code: 'closed',
      reason: 'Shut.',
      shortByMinor: 0,
    });
    plugTills(flat, { status: 'reconnecting', area: undefined });
    plugTills(flat, { status: 'connected', area: undefined });
    expect(flat.orders).toHaveLength(2);
    expect(hunger()).toBe(20);
  });
});

describe('gifts', () => {
  it('have no line at all while sending Coin is shut', () => {
    vi.stubEnv('VITE_SEND_COIN', '');
    const flat = room();
    plugTills(flat, { status: 'connected', area: undefined });
    expect(useGiftPress.getState().press('sess-bo', 'brew')).toBeNull();
    expect(flat.gifts).toEqual([]);
  });

  it('go with the flat’s room while it is open, and the same press follows him to the next', () => {
    vi.stubEnv('VITE_SEND_COIN', '1');
    const flat = room();
    plugTills(flat, { status: 'connected', area: undefined });
    const id = useGiftPress.getState().press('sess-bo', 'brew');
    unplugTills();
    const next = room();
    plugTills(next, { status: 'connected', area: undefined });
    expect([...flat.gifts, ...next.gifts].map((press) => press.requestId)).toEqual([id, id]);
  });
});
