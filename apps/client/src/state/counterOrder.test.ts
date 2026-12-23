/**
 * The counter order store: solo, the pure rule settles before a coin moves;
 * live, nothing settles until the room answers that very request.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { brandById } from '@roomate/content';
import type { OrderAtCounterIntent } from '@roomate/shared';
import { useCounterOrder } from './counterOrder.ts';
import { useProfile } from './profile.ts';

const NOON = { day: 2, minuteOfDay: 12 * 60 };
const line = brandById('long-pull')?.menu?.[0];

function reset(coinsMinor: number): void {
  useCounterOrder.setState({
    waiting: null,
    answer: null,
    receipts: [],
    unanswered: null,
    sender: null,
  });
  useProfile.setState({ coinsMinor, name: 'Scrapper' });
}

describe('ordering at a counter', () => {
  beforeEach(() => reset(10_000));

  it('solo: charges the menu price once, even for a double tap', () => {
    if (line === undefined) throw new Error('long-pull has no menu');
    const order = { brandId: 'long-pull', lineId: line.id, count: 1 };
    useCounterOrder.getState().place(order, NOON, 'tap-1');
    useCounterOrder.getState().place(order, NOON, 'tap-1');
    expect(useProfile.getState().coinsMinor).toBe(10_000 - line.priceMinor);
    expect(useCounterOrder.getState().answer).toMatchObject({
      ok: true,
      paidMinor: line.priceMinor,
    });
  });

  it('solo: refuses when short and moves nothing', () => {
    if (line === undefined) throw new Error('long-pull has no menu');
    reset(1);
    useCounterOrder.getState().place({ brandId: 'long-pull', lineId: line.id, count: 1 }, NOON);
    expect(useProfile.getState().coinsMinor).toBe(1);
    expect(useCounterOrder.getState().answer).toMatchObject({ ok: false, code: 'short' });
  });

  it('live: sends an intent with no price and announces nothing until the room answers', () => {
    if (line === undefined) throw new Error('long-pull has no menu');
    const sent: OrderAtCounterIntent[] = [];
    useCounterOrder.getState().setSender((intent) => sent.push(intent));
    const id = useCounterOrder
      .getState()
      .place({ brandId: 'long-pull', lineId: line.id, count: 2 }, NOON);
    expect(sent).toHaveLength(1);
    expect(Object.keys(sent[0] ?? {}).sort()).toEqual(['brandId', 'count', 'lineId', 'requestId']);
    expect(useCounterOrder.getState().answer).toBeNull();
    expect(useProfile.getState().coinsMinor).toBe(10_000);
    // A second tap while the till is busy sends nothing.
    expect(
      useCounterOrder.getState().place({ brandId: 'long-pull', lineId: line.id, count: 1 }, NOON),
    ).toBeNull();
    // An answer to some other request settles nothing.
    useCounterOrder.getState().settle({
      ok: true,
      requestId: 'other',
      brandId: 'long-pull',
      lineId: line.id,
      count: 2,
      paidMinor: 1,
    });
    expect(useCounterOrder.getState().answer).toBeNull();
    useCounterOrder.getState().settle({
      ok: true,
      requestId: id ?? '',
      brandId: 'long-pull',
      lineId: line.id,
      count: 2,
      paidMinor: line.priceMinor * 2,
    });
    expect(useCounterOrder.getState()).toMatchObject({ waiting: null, answer: { ok: true } });
  });
});
