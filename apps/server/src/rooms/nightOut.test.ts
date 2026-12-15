/**
 * The door and the bar, one rule at a time and then through a real flat.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import { DEEP_END, NIGHT_LINES, PURSE, coins } from '@roomate/content';
import { openWallet } from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  drinkRefusedSchema,
  drinkServedSchema,
  mintRoomCode,
  venueEnteredSchema,
  venueRefusedSchema,
} from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { atTheBar, atTheDoor } from './nightOut.js';
import { freePort } from './freePort.js';

const SEED = 77;
/* Day 1 is a Friday: Deep Night at The Deep End, door 40. */
const FRIDAY_LATE = { day: 1, minuteOfDay: 23 * 60 };

describe('atTheDoor', () => {
  const base = {
    wallet: openWallet('ada', coins(100)),
    admissions: [] as readonly string[],
    tickets: [],
    venueId: DEEP_END,
    wearing: [] as readonly string[],
    requestId: 'd',
    clock: FRIDAY_LATE,
    seed: SEED,
  };

  it('charges the content door price once a night', () => {
    const first = atTheDoor(base);
    expect(first).toMatchObject({
      ok: true,
      message: { paidMinor: coins(40), leftMinor: coins(60) },
    });
    if (!first.ok) return;
    const again = atTheDoor({ ...base, wallet: first.wallet, admissions: first.admissions });
    expect(again).toMatchObject({ ok: true, message: { paidMinor: 0 } });
  });

  it('refuses sleepwear, an unknown venue, a shut door and a short purse', () => {
    expect(atTheDoor({ ...base, wearing: ['pyjama-set'] })).toMatchObject({
      ok: false,
      message: { code: 'sleepwear', line: NIGHT_LINES.sleepwear },
    });
    expect(atTheDoor({ ...base, venueId: 'nowhere' })).toMatchObject({
      ok: false,
      message: { code: 'unknown' },
    });
    expect(atTheDoor({ ...base, clock: { day: 1, minuteOfDay: 12 * 60 } })).toMatchObject({
      ok: false,
      message: { code: 'shut' },
    });
    expect(atTheDoor({ ...base, wallet: openWallet('ada', coins(15)) })).toMatchObject({
      ok: false,
      message: { code: 'short', shortByMinor: coins(25) },
    });
  });
});

describe('atTheBar', () => {
  it('serves only a guest the door let in tonight, at the menu price', () => {
    const wallet = openWallet('ada', coins(100));
    const order = {
      wallet,
      venueId: DEEP_END,
      lineId: 'deep-end-cooler',
      requestId: 'b',
      clock: FRIDAY_LATE,
      seed: SEED,
    };
    expect(atTheBar({ ...order, admissions: [] })).toMatchObject({
      ok: false,
      message: { code: 'not-in', reason: NIGHT_LINES.notIn },
    });
    expect(atTheBar({ ...order, admissions: ['deep-end:1'] })).toMatchObject({
      ok: true,
      message: { paidMinor: coins(18), leftMinor: coins(82) },
    });
    expect(
      atTheBar({ ...order, admissions: ['deep-end:1'], lineId: 'small-hours-tea' }),
    ).toMatchObject({
      ok: false,
      message: { code: 'not-on-menu' },
    });
  });
});

let PORT = 0;
let server: Server;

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

async function settle(ms = 300): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

describe('the door and the bar through a real flat', () => {
  it('answers from the room: no drink before the door, a refusal for pyjamas, no price from the wire', async () => {
    const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
    reserve(code, Date.now());
    const created = await matchMaker.createRoom('house', { code });
    const client = new Client(`http://localhost:${String(PORT)}`);
    const room: Room = await client.joinById(created.roomId, {
      code,
      name: 'Ada',
      characterId: 'boss',
    });
    const answers: { name: string; payload: unknown }[] = [];
    for (const name of [
      SERVER_MESSAGE.venueEntered,
      SERVER_MESSAGE.venueRefused,
      SERVER_MESSAGE.drinkServed,
      SERVER_MESSAGE.drinkRefused,
    ]) {
      room.onMessage(name, (payload: unknown) => answers.push({ name, payload }));
    }
    room.onMessage('*', () => undefined);
    await settle();

    /* The room opens at move-in, 14:00 on a Friday: the club is shut, the bar too. */
    room.send(CLIENT_MESSAGE.orderDrink, {
      venueId: DEEP_END,
      lineId: 'deep-end-cooler',
      requestId: 'b1',
      priceMinor: 0,
    });
    room.send(CLIENT_MESSAGE.enterVenue, {
      venueId: DEEP_END,
      requestId: 'd1',
      wearing: ['pyjama-set'],
    });
    room.send(CLIENT_MESSAGE.enterVenue, { venueId: 'Deep End', requestId: 'd2', wearing: [] });
    await settle();
    expect(answers).toHaveLength(2);
    expect(drinkRefusedSchema.parse(answers[0]?.payload)).toMatchObject({ code: 'bar-shut' });
    expect(venueRefusedSchema.parse(answers[1]?.payload)).toMatchObject({ code: 'shut' });

    /* A repeat of an answered request gets the same answer and moves nothing. */
    room.send(CLIENT_MESSAGE.enterVenue, { venueId: DEEP_END, requestId: 'd1', wearing: [] });
    await settle();
    expect(answers[2]).toEqual(answers[1]);
    expect(answers.some((a) => a.name === SERVER_MESSAGE.venueEntered)).toBe(false);
    expect(answers.some((a) => a.name === SERVER_MESSAGE.drinkServed)).toBe(false);
    expect(() => venueEnteredSchema.parse({})).toThrow();
    expect(() => drinkServedSchema.parse({})).toThrow();
    await room.leave();
    expect(PURSE.start).toBeGreaterThan(0);
  });
});
