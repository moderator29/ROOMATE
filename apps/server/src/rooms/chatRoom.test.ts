/**
 * Typed lines and voice notes through a real flat.
 *
 * `chat.test.ts` proves the rules one function at a time. This proves the
 * room uses them: a real Colyseus server on a real port, real clients on
 * the SDK the game ships, two flats side by side. The claim it exists to
 * test is the one a player cares about most — that something said in one
 * flat never reaches a raccoon in another.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import { CHAT_GUARD } from '@roomate/content';
import {
  CHAT_WIRE,
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  chatLineSchema,
  mintRoomCode,
  socialRefusedSchema,
  rtcSignalSchema,
  type RtcSignal,
  voiceNoteSchema,
  type ChatLine,
  type SocialRefused,
  type VoiceNote,
} from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { freePort } from './freePort.js';

let PORT = 0;

let server: Server;

/** One player's ears: everything the server sent them, as it arrived. */
interface Ears {
  readonly room: Room;
  readonly lines: ChatLine[];
  readonly notes: VoiceNote[];
  readonly refused: SocialRefused[];
  readonly signals: RtcSignal[];
}

async function openFlat(): Promise<{ roomId: string; code: string }> {
  const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
  reserve(code, Date.now());
  const room = await matchMaker.createRoom('house', { code });
  return { roomId: room.roomId, code };
}

async function walkIn(flat: { roomId: string; code: string }, name: string): Promise<Ears> {
  const client = new Client(`http://localhost:${String(PORT)}`);
  const room = await client.joinById(flat.roomId, { code: flat.code, name, characterId: 'boss' });
  const ears: Ears = { room, lines: [], notes: [], refused: [], signals: [] };
  room.onMessage(SERVER_MESSAGE.rtcSignal, (payload: unknown) => {
    ears.signals.push(rtcSignalSchema.parse(payload));
  });
  room.onMessage(SERVER_MESSAGE.chat, (payload: unknown) => {
    ears.lines.push(chatLineSchema.parse(payload));
  });
  room.onMessage(SERVER_MESSAGE.voice, (payload: unknown) => {
    ears.notes.push(voiceNoteSchema.parse(payload));
  });
  room.onMessage(SERVER_MESSAGE.socialRefused, (payload: unknown) => {
    ears.refused.push(socialRefusedSchema.parse(payload));
  });
  // Every other message is somebody else's business; registering it keeps the SDK quiet.
  room.onMessage('*', () => undefined);
  return ears;
}

async function settle(ms = 250): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Send a clip the way the client does: a head, then pieces under the frame limit. */
function sendClip(ears: Ears, clipId: string, data: Uint8Array, durationMs = 2_000): void {
  const chunks = Math.ceil(data.byteLength / CHAT_WIRE.voiceChunkBytes);
  ears.room.send(CLIENT_MESSAGE.voiceStart, {
    clipId,
    mime: 'audio/webm',
    durationMs,
    bytes: data.byteLength,
    chunks,
  });
  for (let index = 0; index < chunks; index += 1) {
    const start = index * CHAT_WIRE.voiceChunkBytes;
    ears.room.send(CLIENT_MESSAGE.voiceChunk, {
      clipId,
      index,
      data: data.slice(start, start + CHAT_WIRE.voiceChunkBytes),
    });
  }
}

function webm(size: number): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(size);
  data.set([0x1a, 0x45, 0xdf, 0xa3], 0);
  for (let i = 4; i < size; i += 1) data[i] = i % 251;
  return data;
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

describe('a typed line in a real flat', () => {
  it('reaches everyone in the flat, and nobody in the flat next door', async () => {
    const flat = await openFlat();
    const nextDoor = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(nextDoor, 'Cy');
    await settle();

    ada.room.send(CLIENT_MESSAGE.chat, { text: '  Another day in   this crazy house... ' });
    await settle();

    expect(bo.lines.map((line) => line.text)).toEqual(['Another day in this crazy house...']);
    expect(bo.lines[0]?.by).toBe(ada.room.sessionId);
    // The speaker's own bubble comes from what the server carried.
    expect(ada.lines.map((line) => line.text)).toEqual(['Another day in this crazy house...']);
    expect(cy.lines).toEqual([]);

    // And the other way: next door talking reaches nobody here.
    cy.room.send(CLIENT_MESSAGE.chat, { text: 'anyone there' });
    await settle();
    expect(bo.lines).toHaveLength(1);
    expect(ada.lines).toHaveLength(1);
    expect(cy.lines).toHaveLength(1);

    for (const ears of [ada, bo, cy]) await ears.room.leave();
  });

  it('refuses a malformed or oversize line without carrying anything', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    ada.room.send(CLIENT_MESSAGE.chat, { text: 'x'.repeat(CHAT_WIRE.textMaxChars + 1) });
    ada.room.send(CLIENT_MESSAGE.chat, { text: 12345 });
    ada.room.send(CLIENT_MESSAGE.chat, { words: 'hello' });
    await settle();

    expect(bo.lines).toEqual([]);
    expect(ada.refused.filter((r) => r.of === 'chat')).toHaveLength(3);

    for (const ears of [ada, bo]) await ears.room.leave();
  });

  it('refuses a link and a slur, and tells only the sender', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    ada.room.send(CLIENT_MESSAGE.chat, { text: 'add me at www.elsewhere.test' });
    ada.room.send(CLIENT_MESSAGE.chat, { text: 'you f u c k' });
    await settle();

    expect(bo.lines).toEqual([]);
    expect(bo.refused).toEqual([]);
    expect(ada.refused).toEqual([
      { of: 'chat', code: 'link' },
      { of: 'chat', code: 'unkind' },
    ]);
    for (const ears of [ada, bo]) await ears.room.leave();
  });

  it('bites on a flood: the second line inside the cooldown does not go', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    ada.room.send(CLIENT_MESSAGE.chat, { text: 'one' });
    ada.room.send(CLIENT_MESSAGE.chat, { text: 'two' });
    ada.room.send(CLIENT_MESSAGE.chat, { text: 'three' });
    await settle();

    expect(bo.lines.map((line) => line.text)).toEqual(['one']);
    expect(ada.refused).toEqual([
      { of: 'chat', code: 'too-soon' },
      { of: 'chat', code: 'too-soon' },
    ]);
    for (const ears of [ada, bo]) await ears.room.leave();
  });

  it('stops at a mute and at a switched-off setting, and the quick lines still work', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(flat, 'Cy');
    await settle();

    bo.room.send(CLIENT_MESSAGE.mute, { about: ada.room.sessionId, on: true });
    cy.room.send(CLIENT_MESSAGE.chatPrefs, { text: false, voice: true, live: true });
    const said: unknown[] = [];
    cy.room.onMessage(SERVER_MESSAGE.simEvents, (events: unknown) => said.push(events));
    await settle();

    ada.room.send(CLIENT_MESSAGE.chat, { text: 'hello all' });
    await settle(CHAT_GUARD.textCooldownMs);
    ada.room.send(CLIENT_MESSAGE.say, { phraseId: 'hi' });
    await settle();

    expect(bo.lines).toEqual([]);
    expect(cy.lines).toEqual([]);
    expect(JSON.stringify(said)).toContain('"phraseId":"hi"');

    // A mute is the muter's to lift.
    bo.room.send(CLIENT_MESSAGE.mute, { about: ada.room.sessionId, on: false });
    await settle();
    ada.room.send(CLIENT_MESSAGE.chat, { text: 'hello again' });
    await settle();
    expect(bo.lines.map((line) => line.text)).toEqual(['hello again']);

    for (const ears of [ada, bo, cy]) await ears.room.leave();
  });
});

describe('a voice note in a real flat', () => {
  it('comes up in pieces and goes down whole, to this flat only', async () => {
    const flat = await openFlat();
    const nextDoor = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(nextDoor, 'Cy');
    await settle();

    const clip = webm(CHAT_WIRE.voiceChunkBytes * 3 + 100);
    sendClip(ada, 'one', clip, 3_200);
    await settle(400);

    expect(bo.notes).toHaveLength(1);
    expect(bo.notes[0]?.by).toBe(ada.room.sessionId);
    expect(bo.notes[0]?.durationMs).toBe(3_200);
    expect(new Uint8Array(bo.notes[0]?.data ?? [])).toEqual(clip);
    expect(cy.notes).toEqual([]);

    for (const ears of [ada, bo, cy]) await ears.room.leave();
  });

  it('refuses an oversize piece and a clip that is not audio, and relays neither', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    await settle();

    // Over the piece limit but under the transport's frame limit, so zod is what stops it.
    ada.room.send(CLIENT_MESSAGE.voiceStart, {
      clipId: 'big',
      mime: 'audio/webm',
      durationMs: 2000,
      bytes: 3500,
      chunks: 2,
    });
    ada.room.send(CLIENT_MESSAGE.voiceChunk, {
      clipId: 'big',
      index: 0,
      data: webm(CHAT_WIRE.voiceChunkBytes + 200),
    });
    sendClip(ada, 'fake', new Uint8Array(500).fill(9));
    ada.room.send(CLIENT_MESSAGE.voiceStart, {
      clipId: 'long',
      mime: 'audio/webm',
      durationMs: CHAT_WIRE.voiceMaxMs + 1,
      bytes: 10,
      chunks: 1,
    });
    await settle(400);

    expect(bo.notes).toEqual([]);
    expect(ada.refused.filter((r) => r.of === 'voice').length).toBeGreaterThanOrEqual(3);
    for (const ears of [ada, bo]) await ears.room.leave();
  });

  it('never reaches somebody who has turned voice off', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    bo.room.send(CLIENT_MESSAGE.chatPrefs, { text: true, voice: false, live: true });
    await settle();

    sendClip(ada, 'quiet', webm(800));
    await settle(400);

    expect(bo.notes).toEqual([]);
    expect(ada.notes).toHaveLength(1);
    for (const ears of [ada, bo]) await ears.room.leave();
  });
});

/** Switch live voice on, the way the client does when the player asks for it. */
function wantsLive(ears: Ears): void {
  ears.room.send(CLIENT_MESSAGE.chatPrefs, { text: true, voice: true, live: true });
}

describe('live voice signalling in a real flat', () => {
  it('relays a signal to the one player named, in this flat only', async () => {
    const flat = await openFlat();
    const nextDoor = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(flat, 'Cy');
    const dee = await walkIn(nextDoor, 'Dee');
    for (const ears of [ada, bo, cy, dee]) wantsLive(ears);
    await settle();

    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: bo.room.sessionId, kind: 'offer', data: 'v=0' });
    // A player next door is not in this room, so naming them reaches nobody.
    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: dee.room.sessionId, kind: 'offer', data: 'v=0' });
    // Oversize and malformed signals are refused by zod.
    ada.room.send(CLIENT_MESSAGE.rtcSignal, {
      to: bo.room.sessionId,
      kind: 'offer',
      data: 'x'.repeat(3_601),
    });
    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: bo.room.sessionId, kind: 'shout', data: '' });
    await settle();

    expect(bo.signals).toEqual([{ from: ada.room.sessionId, kind: 'offer', data: 'v=0' }]);
    expect(cy.signals).toEqual([]);
    expect(dee.signals).toEqual([]);
    for (const ears of [ada, bo, cy, dee]) await ears.room.leave();
  });

  it('stops at a mute, and at live voice switched off', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    const cy = await walkIn(flat, 'Cy');
    for (const ears of [ada, bo]) wantsLive(ears);
    bo.room.send(CLIENT_MESSAGE.mute, { about: ada.room.sessionId, on: true });
    cy.room.send(CLIENT_MESSAGE.chatPrefs, { text: true, voice: true, live: false });
    await settle();

    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: bo.room.sessionId, kind: 'offer', data: 'v=0' });
    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: cy.room.sessionId, kind: 'offer', data: 'v=0' });
    // And the switched-off player cannot start one either.
    cy.room.send(CLIENT_MESSAGE.rtcSignal, { to: ada.room.sessionId, kind: 'offer', data: 'v=0' });
    await settle();

    expect(bo.signals).toEqual([]);
    expect(cy.signals).toEqual([]);
    expect(ada.signals).toEqual([]);
    for (const ears of [ada, bo, cy]) await ears.room.leave();
  });

  /**
   * Audit 2026-12-09, finding 1. The leak rode on the defaults: live voice
   * was on for everybody who had never looked at the switch, so an offer
   * reached them and their client answered it. Nobody is in it by default
   * now, at either end.
   */
  it('reaches nobody who has not switched live voice on', async () => {
    const flat = await openFlat();
    const ada = await walkIn(flat, 'Ada');
    const bo = await walkIn(flat, 'Bo');
    wantsLive(ada);
    await settle();

    // Bo has touched nothing: he is not reachable, and Ada's offer goes nowhere.
    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: bo.room.sessionId, kind: 'offer', data: 'v=0' });
    await settle();
    expect(bo.signals).toEqual([]);

    // He asks for it, and the same offer arrives.
    wantsLive(bo);
    await settle();
    ada.room.send(CLIENT_MESSAGE.rtcSignal, { to: bo.room.sessionId, kind: 'offer', data: 'v=0' });
    await settle();
    expect(bo.signals).toEqual([{ from: ada.room.sessionId, kind: 'offer', data: 'v=0' }]);

    for (const ears of [ada, bo]) await ears.room.leave();
  });
});
