/**
 * The box office, one rule at a time and then through a real flat.
 *
 * The pure half proves the sale is decided from content and the room's own
 * calendar; the room half proves the server answers, writes the wallet
 * only on a yes, never reads a price from the wire and ignores a malformed
 * intent outright.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import { CLOCK, NIGHT_LINES, PURSE, coins } from '@roomate/content';
import {
  calendarAt,
  nightWeekdayOf,
  openCalendar,
  openWallet,
  type NightTicket,
} from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  mintRoomCode,
  ticketBoughtSchema,
  ticketRefusedSchema,
  type TicketBoughtMessage,
  type TicketRefusedMessage,
} from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { sellTicket } from './nightTickets.js';
import { freePort } from './freePort.js';

const SEED = 77;
const OPENED = 1_000_000;
const CALENDAR = openCalendar(OPENED);

describe('sellTicket', () => {
  const clock = calendarAt(CALENDAR, OPENED);
  /* Saturday's Brass Night at Loud Neighbours, ticketed at 28. */
  const eventId = `brass-night:${String(CLOCK.startDay + 1)}`;

  it('sells at the content price and reports what is left', () => {
    expect(nightWeekdayOf(CLOCK.startDay + 1)).toBe(5);
    const wallet = openWallet('ada', coins(100));
    const answer = sellTicket({
      wallet,
      tickets: [],
      roomTickets: [],
      eventId,
      requestId: 'r1',
      clock,
      seed: SEED,
    });
    expect(answer.ok).toBe(true);
    if (!answer.ok) return;
    expect(answer.message).toEqual({
      requestId: 'r1',
      eventId,
      paidMinor: coins(28),
      leftMinor: coins(72),
    });
    expect(answer.wallet.balanceMinor).toBe(coins(72));
    expect(answer.tickets).toHaveLength(1);
  });

  it('sells the move-in Friday headline night that afternoon', () => {
    expect(nightWeekdayOf(CLOCK.startDay)).toBe(4);
    const answer = sellTicket({
      wallet: openWallet('ada', coins(100)),
      tickets: [],
      roomTickets: [],
      eventId: `big-room:${String(CLOCK.startDay)}`,
      requestId: 'first-night',
      clock,
      seed: SEED,
    });
    expect(answer).toMatchObject({ ok: true, message: { paidMinor: coins(32) } });
  });

  it('sells the move-in Friday headline night an hour before its doors', () => {
    const answer = sellTicket({
      wallet: openWallet('ada', coins(100)),
      tickets: [],
      roomTickets: [],
      eventId: `big-room:${String(CLOCK.startDay)}`,
      requestId: 'r',
      clock: calendarAt(CALENDAR, OPENED + 5 * CLOCK.secondsPerSimHour * 1000),
      seed: SEED,
    });
    expect(answer).toMatchObject({ ok: true, message: { paidMinor: coins(32) } });
  });

  it('refuses a night that does not exist, or is on the wrong day', () => {
    for (const id of ['nothing:1', `brass-night:${String(CLOCK.startDay)}`]) {
      const answer = sellTicket({
        wallet: openWallet('ada', coins(100)),
        tickets: [],
        roomTickets: [],
        eventId: id,
        requestId: 'r',
        clock,
        seed: SEED,
      });
      expect(answer).toEqual({
        ok: false,
        message: {
          requestId: 'r',
          eventId: id,
          code: 'unknown',
          reason: NIGHT_LINES.unknown,
          shortByMinor: 0,
        },
      });
    }
  });

  it('refuses when short, with how short, and moves nothing', () => {
    const wallet = openWallet('ada', coins(22));
    const answer = sellTicket({
      wallet,
      tickets: [],
      roomTickets: [],
      eventId,
      requestId: 'r',
      clock,
      seed: SEED,
    });
    expect(answer).toMatchObject({
      ok: false,
      message: { code: 'short', shortByMinor: coins(6), reason: NIGHT_LINES.short },
    });
  });

  it('counts the room’s tickets towards selling out', () => {
    const held: NightTicket[] = Array.from({ length: 600 }, (_, i) => ({
      eventId,
      day: CLOCK.startDay + 1,
      paidMinor: coins(28),
      requestId: `x${String(i)}`,
    }));
    const answer = sellTicket({
      wallet: openWallet('ada', coins(100)),
      tickets: [],
      roomTickets: held,
      eventId,
      requestId: 'r',
      clock,
      seed: SEED,
    });
    expect(answer).toMatchObject({ ok: false, message: { code: 'sold-out' } });
  });
});

let PORT = 0;
let server: Server;

interface Box {
  readonly room: Room;
  readonly bought: TicketBoughtMessage[];
  readonly refused: TicketRefusedMessage[];
}

async function walkIntoFlat(): Promise<Box> {
  const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
  reserve(code, Date.now());
  const created = await matchMaker.createRoom('house', { code });
  const client = new Client(`http://localhost:${String(PORT)}`);
  const room = await client.joinById(created.roomId, { code, name: 'Ada', characterId: 'boss' });
  const box: Box = { room, bought: [], refused: [] };
  room.onMessage(SERVER_MESSAGE.ticketBought, (payload: unknown) => {
    box.bought.push(ticketBoughtSchema.parse(payload));
  });
  room.onMessage(SERVER_MESSAGE.ticketRefused, (payload: unknown) => {
    box.refused.push(ticketRefusedSchema.parse(payload));
  });
  room.onMessage('*', () => undefined);
  return box;
}

async function settle(ms = 300): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

beforeAll(async () => {
  const http = createServer();
  server = new Server({ transport: new WebSocketTransport({ server: http }) });
  server.define('house', HouseRoom).filterBy(['code']);
  PORT = await freePort();
  await server.listen(PORT);
});

afterAll(async () => {
  await server.gracefullyShutdown(false);
});

describe('the flat room’s calendar', () => {
  it('is published in the room state from the first patch: move-in day, the start hour', async () => {
    const box = await walkIntoFlat();
    await settle();
    const calendar = (box.room.state as { calendar?: { day: number; minuteOfDay: number } })
      .calendar;
    expect(calendar?.day).toBe(CLOCK.startDay);
    // A sim minute is 1.5 real seconds, so the join and the settle are a minute at most.
    expect(calendar?.minuteOfDay).toBeGreaterThanOrEqual(CLOCK.startHour * 60);
    expect(calendar?.minuteOfDay).toBeLessThanOrEqual(CLOCK.startHour * 60 + 1);
    await box.room.leave();
  });
});

describe('buyTicket through a real flat', () => {
  it('sells once per request id at the content price, whatever price is sent', async () => {
    const box = await walkIntoFlat();
    await settle();
    const eventId = `brass-night:${String(CLOCK.startDay + 1)}`;
    box.room.send(CLIENT_MESSAGE.buyTicket, { eventId, requestId: 'tap-1', priceMinor: 1 });
    box.room.send(CLIENT_MESSAGE.buyTicket, { eventId, requestId: 'tap-1', priceMinor: 1 });
    await settle();
    expect(box.refused).toEqual([]);
    expect(box.bought).toHaveLength(2);
    expect(box.bought[0]).toEqual({
      requestId: 'tap-1',
      eventId,
      paidMinor: coins(28),
      leftMinor: PURSE.start - coins(28),
    });
    expect(box.bought[1]).toEqual(box.bought[0]);

    box.room.send(CLIENT_MESSAGE.buyTicket, { eventId, requestId: 'tap-2' });
    await settle();
    expect(box.refused).toMatchObject([{ requestId: 'tap-2', code: 'holding' }]);
    await box.room.leave();
  });

  it('ignores a malformed intent and refuses an unknown night', async () => {
    const box = await walkIntoFlat();
    await settle();
    box.room.send(CLIENT_MESSAGE.buyTicket, { eventId: 'Big Room', requestId: 'r' });
    box.room.send(CLIENT_MESSAGE.buyTicket, { requestId: 'r' });
    box.room.send(CLIENT_MESSAGE.buyTicket, 'headliner:2');
    await settle();
    expect(box.bought).toEqual([]);
    expect(box.refused).toEqual([]);

    box.room.send(CLIENT_MESSAGE.buyTicket, { eventId: 'big-room:2', requestId: 'r' });
    await settle();
    expect(box.refused).toMatchObject([{ code: 'unknown', eventId: 'big-room:2' }]);
    expect(box.bought).toEqual([]);
    await box.room.leave();
  });
});
