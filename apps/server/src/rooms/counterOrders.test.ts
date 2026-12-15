/**
 * The counters, one rule and then through a real flat: the price is read
 * from the brand's menu, a repeat tap buys once, a malformed intent is
 * ignored, and the wallet moves only on a yes.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import { CLOCK, PURSE, brandById } from '@roomate/content';
import { openWallet } from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  counterRefusedSchema,
  counterServedSchema,
  mintRoomCode,
  type CounterRefusedMessage,
  type CounterServedMessage,
} from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { serveOrder } from './counterOrders.js';
import { freePort } from './freePort.js';

const menu = brandById('bunline')?.menu;
if (menu?.[0] === undefined) throw new Error('bunline has no menu');
const line = menu[0];
const afternoon = { day: CLOCK.startDay, minuteOfDay: CLOCK.startHour * 60 };

describe('serveOrder', () => {
  it('serves at the menu price and reports what is left', () => {
    const answer = serveOrder({
      wallet: openWallet('ada', 10_000),
      receipts: [],
      brandId: 'bunline',
      lineId: line.id,
      count: 2,
      requestId: 'q1',
      clock: afternoon,
    });
    if (!answer.ok) throw new Error(answer.message.reason);
    expect(answer.message).toEqual({
      requestId: 'q1',
      brandId: 'bunline',
      lineId: line.id,
      count: 2,
      paidMinor: line.priceMinor * 2,
      leftMinor: 10_000 - line.priceMinor * 2,
    });
  });

  it('refuses with the code and the words, moving nothing', () => {
    const answer = serveOrder({
      wallet: openWallet('ada', 1),
      receipts: [],
      brandId: 'bunline',
      lineId: line.id,
      count: 1,
      requestId: 'q1',
      clock: afternoon,
    });
    expect(answer).toMatchObject({
      ok: false,
      message: { code: 'short', shortByMinor: line.priceMinor - 1 },
    });
  });
});

let PORT = 0;
let server: Server;

interface Box {
  readonly room: Room;
  readonly served: CounterServedMessage[];
  readonly refused: CounterRefusedMessage[];
}

async function walkIntoFlat(): Promise<Box> {
  const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
  reserve(code, Date.now());
  const created = await matchMaker.createRoom('house', { code });
  const client = new Client(`http://localhost:${String(PORT)}`);
  const room = await client.joinById(created.roomId, { code, name: 'Ada', characterId: 'boss' });
  const box: Box = { room, served: [], refused: [] };
  room.onMessage(SERVER_MESSAGE.counterServed, (payload: unknown) => {
    box.served.push(counterServedSchema.parse(payload));
  });
  room.onMessage(SERVER_MESSAGE.counterRefused, (payload: unknown) => {
    box.refused.push(counterRefusedSchema.parse(payload));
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

describe('orderAtCounter through a real flat', () => {
  it('serves once per request id at the menu price, whatever price is sent', async () => {
    const box = await walkIntoFlat();
    await settle();
    const order = { brandId: 'bunline', lineId: line.id, count: 1, requestId: 'tap-1' };
    box.room.send(CLIENT_MESSAGE.orderAtCounter, { ...order, priceMinor: 1 });
    box.room.send(CLIENT_MESSAGE.orderAtCounter, { ...order, priceMinor: 1 });
    await settle();
    expect(box.refused).toEqual([]);
    expect(box.served).toHaveLength(2);
    expect(box.served[0]).toMatchObject({
      paidMinor: line.priceMinor,
      leftMinor: PURSE.start - line.priceMinor,
    });
    expect(box.served[1]).toEqual(box.served[0]);
    await box.room.leave();
  });

  it('ignores a malformed intent and refuses a line from another menu', async () => {
    const box = await walkIntoFlat();
    await settle();
    box.room.send(CLIENT_MESSAGE.orderAtCounter, { brandId: 'Bunline', lineId: line.id });
    box.room.send(CLIENT_MESSAGE.orderAtCounter, { brandId: 'bunline', count: 0 });
    box.room.send(CLIENT_MESSAGE.orderAtCounter, 'bunline');
    await settle();
    expect(box.served).toEqual([]);
    expect(box.refused).toEqual([]);

    box.room.send(CLIENT_MESSAGE.orderAtCounter, {
      brandId: 'bunline',
      lineId: 'not-a-line',
      count: 1,
      requestId: 'r',
    });
    await settle();
    expect(box.refused).toMatchObject([{ code: 'not-on-menu', brandId: 'bunline' }]);
    await box.room.leave();
  });
});
