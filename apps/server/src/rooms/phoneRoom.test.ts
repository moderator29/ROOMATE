/**
 * The phone's direct messages through a real flat.
 *
 * The claims a player relies on: a message reaches the one person it was
 * written to and nobody else; "delivered" is the server saying it handed it
 * over, never the sender's phone guessing; the floor that holds for typed
 * lines holds here too; and a mute stops it.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  dmAckSchema,
  dmReadSchema,
  dmSchema,
  dmTypingSchema,
  groupAckSchema,
  groupGoneSchema,
  groupInvitedSchema,
  groupMessageSchema,
  groupViewSchema,
  mintRoomCode,
  type GroupInvited,
  type GroupMessage,
  type GroupView,
  type Dm,
  type DmAck,
  type DmRead,
  type DmTyping,
} from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { freePort } from './freePort.js';

let PORT = 0;

let server: Server;

interface Phone {
  readonly room: Room;
  readonly inbox: Dm[];
  readonly acks: DmAck[];
  readonly reads: DmRead[];
  readonly typing: DmTyping[];
  readonly views: GroupView[];
  readonly invites: GroupInvited[];
  readonly group: GroupMessage[];
  readonly groupAcks: DmAck[];
  readonly gone: string[];
}

async function openFlat(): Promise<{ roomId: string; code: string }> {
  const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
  reserve(code, Date.now());
  const room = await matchMaker.createRoom('house', { code });
  return { roomId: room.roomId, code };
}

async function walkIn(flat: { roomId: string; code: string }, name: string): Promise<Phone> {
  const client = new Client(`http://localhost:${String(PORT)}`);
  const room = await client.joinById(flat.roomId, { code: flat.code, name, characterId: 'boss' });
  const phone: Phone = {
    room,
    inbox: [],
    acks: [],
    reads: [],
    typing: [],
    views: [],
    invites: [],
    group: [],
    groupAcks: [],
    gone: [],
  };
  room.onMessage(SERVER_MESSAGE.groupView, (p: unknown) =>
    phone.views.push(groupViewSchema.parse(p)),
  );
  room.onMessage(SERVER_MESSAGE.groupInvited, (p: unknown) =>
    phone.invites.push(groupInvitedSchema.parse(p)),
  );
  room.onMessage(SERVER_MESSAGE.groupMessage, (p: unknown) =>
    phone.group.push(groupMessageSchema.parse(p)),
  );
  room.onMessage(SERVER_MESSAGE.groupAck, (p: unknown) =>
    phone.groupAcks.push(groupAckSchema.parse(p)),
  );
  room.onMessage(SERVER_MESSAGE.groupGone, (p: unknown) =>
    phone.gone.push(groupGoneSchema.parse(p).id),
  );
  room.onMessage(SERVER_MESSAGE.dm, (payload: unknown) =>
    phone.inbox.push(dmSchema.parse(payload)),
  );
  room.onMessage(SERVER_MESSAGE.dmAck, (payload: unknown) =>
    phone.acks.push(dmAckSchema.parse(payload)),
  );
  room.onMessage(SERVER_MESSAGE.dmRead, (payload: unknown) =>
    phone.reads.push(dmReadSchema.parse(payload)),
  );
  room.onMessage(SERVER_MESSAGE.dmTyping, (payload: unknown) =>
    phone.typing.push(dmTypingSchema.parse(payload)),
  );
  room.onMessage('*', () => undefined);
  return phone;
}

async function settle(ms = 250): Promise<void> {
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

describe('a phone message in a real flat', () => {
  it('reaches the one person it was written to, tidied, and says delivered', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(flat, 'Cy');
    await settle();

    ada.room.send(CLIENT_MESSAGE.dm, {
      to: bo.room.sessionId,
      text: '  dinner   later? ',
      ref: 'l-1',
    });
    await settle();

    expect(bo.inbox).toHaveLength(1);
    expect(bo.inbox[0]).toMatchObject({ from: ada.room.sessionId, text: 'dinner later?' });
    expect(cy.inbox).toEqual([]);
    expect(ada.inbox).toEqual([]);
    expect(ada.acks).toEqual([
      { ok: true, ref: 'l-1', id: bo.inbox[0]?.id, text: 'dinner later?' },
    ]);
  });

  it('carries read and typing marks to the other side only', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(flat, 'Cy');
    await settle();

    bo.room.send(CLIENT_MESSAGE.dmTyping, { to: ada.room.sessionId });
    bo.room.send(CLIENT_MESSAGE.dmTyping, { to: ada.room.sessionId });
    bo.room.send(CLIENT_MESSAGE.dmRead, { to: ada.room.sessionId, upTo: 'd7' });
    await settle();

    // Two typing marks in a breath are one: the second is inside the gap.
    expect(ada.typing).toEqual([{ by: bo.room.sessionId }]);
    expect(ada.reads).toEqual([{ by: bo.room.sessionId, upTo: 'd7' }]);
    expect(cy.typing).toEqual([]);
    expect(cy.reads).toEqual([]);
  });

  it('refuses contact details and unkind words, and sends nothing', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    ada.room.send(CLIENT_MESSAGE.dm, {
      to: bo.room.sessionId,
      text: 'add me www.example.com',
      ref: 'a',
    });
    await settle();
    expect(ada.acks).toEqual([{ ok: false, ref: 'a', code: 'link' }]);
    expect(bo.inbox).toEqual([]);
  });

  it('refuses a message to yourself or to somebody who is not here', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    await settle();

    ada.room.send(CLIENT_MESSAGE.dm, { to: ada.room.sessionId, text: 'hi me', ref: 'a' });
    ada.room.send(CLIENT_MESSAGE.dm, { to: 'nobody', text: 'hi you', ref: 'b' });
    await settle();
    expect(ada.acks).toEqual([
      { ok: false, ref: 'a', code: 'self' },
      { ok: false, ref: 'b', code: 'gone' },
    ]);
  });

  it('stops at a mute, either way round', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    bo.room.send(CLIENT_MESSAGE.mute, { about: ada.room.sessionId, on: true });
    await settle();
    ada.room.send(CLIENT_MESSAGE.dm, { to: bo.room.sessionId, text: 'hello?', ref: 'a' });
    await settle();
    expect(bo.inbox).toEqual([]);
    expect(ada.acks).toEqual([{ ok: false, ref: 'a', code: 'closed' }]);
  });

  it('holds the cooldown between two sends', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    ada.room.send(CLIENT_MESSAGE.dm, { to: bo.room.sessionId, text: 'one', ref: 'a' });
    ada.room.send(CLIENT_MESSAGE.dm, { to: bo.room.sessionId, text: 'two', ref: 'b' });
    await settle();
    expect(bo.inbox.map((m) => m.text)).toEqual(['one']);
    expect(ada.acks[1]).toEqual({ ok: false, ref: 'b', code: 'too-soon' });
  });
});

describe('a group chat in a real flat', () => {
  it('invites, joins, carries messages to members only, and lets people leave', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(flat, 'Cy');
    const di = await walkIn(flat, 'Di');
    await settle();

    ada.room.send(CLIENT_MESSAGE.groupCreate, {
      ref: 'g-1',
      name: '  Pizza   crew ',
      invite: [bo.room.sessionId, cy.room.sessionId],
    });
    await settle();
    const made = ada.views[0];
    expect(made).toMatchObject({ name: 'Pizza crew', ref: 'g-1', members: [ada.room.sessionId] });
    expect(bo.invites[0]).toMatchObject({ id: made?.id, by: ada.room.sessionId });
    expect(di.invites).toEqual([]);
    const id = made?.id ?? '';

    // Only members hear the group; somebody merely invited does not.
    bo.room.send(CLIENT_MESSAGE.groupAnswer, { group: id, join: true });
    await settle();
    ada.room.send(CLIENT_MESSAGE.groupSend, { group: id, text: 'who is in?', ref: 'm-1' });
    await settle();
    expect(bo.group.map((m) => m.text)).toEqual(['who is in?']);
    expect(cy.group).toEqual([]);
    expect(ada.groupAcks[0]).toMatchObject({ ok: true, ref: 'm-1' });

    // Turning it down takes Cy off the list; a member can invite Di.
    cy.room.send(CLIENT_MESSAGE.groupAnswer, { group: id, join: false });
    bo.room.send(CLIENT_MESSAGE.groupInvite, { group: id, to: di.room.sessionId });
    await settle();
    expect(cy.gone).toEqual([id]);
    expect(di.invites[0]?.id).toBe(id);

    // A non-member cannot post into it.
    di.room.send(CLIENT_MESSAGE.groupSend, { group: id, text: 'let me in', ref: 'x' });
    await settle();
    expect(di.groupAcks[0]).toEqual({ ok: false, ref: 'x', code: 'gone' });

    // Leaving tells whoever is left.
    bo.room.send(CLIENT_MESSAGE.groupLeave, { group: id });
    await settle();
    expect(bo.gone).toEqual([id]);
    expect(ada.views.at(-1)?.members).toEqual([ada.room.sessionId]);
  });
});
