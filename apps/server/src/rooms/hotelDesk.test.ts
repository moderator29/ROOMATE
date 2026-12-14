/**
 * The hotel desk and the roof bar on the server: priced from content, paid
 * from the wallet the server holds, refused with a line, and never moved by
 * a price or a room number from the wire.
 */

import { describe, expect, it } from 'vitest';
import { OVERNIGHT_COPY, THE_OVERNIGHT, coins } from '@roomate/content';
import { openWallet, type SimClock } from '@roomate/sim';
import {
  STAY_REFUSALS,
  barOrderIntentSchema,
  stayCheckInIntentSchema,
  stayCheckedInSchema,
  stayRefusedSchema,
} from '@roomate/shared';
import { barServe, deskCheckIn } from './hotelDesk.js';

const EVENING: SimClock = { day: 4, minuteOfDay: 17 * 60 };
const NIGHT = THE_OVERNIGHT.rooms.find((room) => room.id === 'double')?.nightMinor ?? 0;

const desk = (balance: number, extra: Partial<Parameters<typeof deskCheckIn>[0]> = {}) =>
  deskCheckIn({
    wallet: openWallet('ada', balance),
    stays: [],
    roomStays: [],
    hotelId: 'the-overnight',
    roomType: 'double',
    nights: 2,
    requestId: 'q1',
    clock: EVENING,
    ...extra,
  });

describe('deskCheckIn', () => {
  it('charges two nights at the content price and hands back room 904', () => {
    const answer = desk(coins(1250));
    expect(answer.ok).toBe(true);
    if (!answer.ok) return;
    expect(stayCheckedInSchema.parse(answer.message)).toEqual(answer.message);
    expect(answer.message.paidMinor).toBe(NIGHT * 2);
    expect(answer.message.leftMinor).toBe(coins(1250) - NIGHT * 2);
    expect(answer.message.roomNumber).toBe('904');
    expect(answer.wallet.balanceMinor).toBe(answer.message.leftMinor);
  });

  it('refuses a short purse with the line and the gap, and moves nothing', () => {
    const answer = desk(NIGHT);
    expect(answer.ok).toBe(false);
    if (answer.ok) return;
    expect(stayRefusedSchema.parse(answer.message).code).toBe('short');
    expect(answer.message.reason).toBe(OVERNIGHT_COPY.refusal.short);
    expect(answer.message.shortByMinor).toBe(NIGHT);
  });

  it('will not give one room to two guests in the same flat', () => {
    const first = desk(coins(2000));
    if (!first.ok) throw new Error('refused');
    const second = desk(coins(2000), { roomStays: first.stays, requestId: 'q2' });
    expect(!second.ok && second.message.code).toBe('no-rooms');
  });

  it('answers a repeated request with the first stay and no second charge', () => {
    const first = desk(coins(2000));
    if (!first.ok) throw new Error('refused');
    const again = desk(coins(2000), { wallet: first.wallet, stays: first.stays });
    expect(again.ok && again.message.paidMinor).toBe(0);
    expect(again.ok && again.wallet.balanceMinor).toBe(first.wallet.balanceMinor);
  });
});

describe('barServe', () => {
  it('charges the menu price and remembers the request', () => {
    const item = THE_OVERNIGHT.bar[1];
    if (item === undefined) throw new Error('no menu');
    const answer = barServe({
      wallet: openWallet('ada', coins(50)),
      served: [],
      hotelId: 'the-overnight',
      itemId: item.id,
      requestId: 'd1',
      clock: { day: 4, minuteOfDay: 21 * 60 },
    });
    expect(answer.ok && answer.message.paidMinor).toBe(item.priceMinor);
    expect(answer.ok && answer.served).toEqual(['d1']);
  });

  it('refuses when the bar is shut', () => {
    const answer = barServe({
      wallet: openWallet('ada', coins(50)),
      served: [],
      hotelId: 'the-overnight',
      itemId: 'the-overnight-room-tea',
      requestId: 'd2',
      clock: { day: 4, minuteOfDay: 8 * 60 },
    });
    expect(!answer.ok && answer.message.code).toBe('bar-closed');
  });
});

describe('the intents on the wire', () => {
  it('carries no price and no room number, and rejects anything malformed', () => {
    const ok = stayCheckInIntentSchema.safeParse({
      hotelId: 'the-overnight',
      roomType: 'double',
      nights: 1,
      requestId: 'x',
      priceMinor: 1,
      roomNumber: '101',
    });
    expect(ok.success && 'priceMinor' in ok.data).toBe(false);
    expect(ok.success && 'roomNumber' in ok.data).toBe(false);
    for (const bad of [
      { hotelId: 'The Overnight', roomType: 'double', nights: 1, requestId: 'x' },
      { hotelId: 'the-overnight', roomType: 'double', nights: 0, requestId: 'x' },
      { hotelId: 'the-overnight', roomType: 'double', nights: 1.5, requestId: 'x' },
      { hotelId: 'the-overnight', roomType: 'double', nights: 1 },
    ]) {
      expect(stayCheckInIntentSchema.safeParse(bad).success).toBe(false);
    }
    expect(barOrderIntentSchema.safeParse({ hotelId: 'the-overnight', itemId: 'X' }).success).toBe(
      false,
    );
  });

  it('names every refusal the sim can give', () => {
    expect([...STAY_REFUSALS].sort()).toEqual(Object.keys(OVERNIGHT_COPY.refusal).sort());
  });
});
