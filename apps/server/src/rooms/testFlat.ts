/**
 * A real server and real SDK clients, for the tests that need more than one
 * player. Not part of the build's behaviour: nothing but tests imports it.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import { HOUSE_ROOM, mintRoomCode } from '@roomate/shared';
import type { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { freePort } from './freePort.js';

export interface TestServer {
  readonly server: Server;
  readonly endpoint: string;
  readonly stop: () => Promise<void>;
}

export async function startServer(room: typeof HouseRoom): Promise<TestServer> {
  const http = createServer();
  const server = new Server({ transport: new WebSocketTransport({ server: http }) });
  server.define(HOUSE_ROOM, room).filterBy(['code']);
  const port = await freePort();
  await server.listen(port);
  return {
    server,
    endpoint: `http://localhost:${String(port)}`,
    stop: () => server.gracefullyShutdown(false),
  };
}

export interface Flat {
  readonly roomId: string;
  readonly code: string;
}

/** A new flat, as this home when one is named and the room under test serves it. */
export async function openFlat(home?: string): Promise<Flat> {
  const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
  reserve(code, Date.now());
  const room = await matchMaker.createRoom(HOUSE_ROOM, {
    code,
    ...(home === undefined ? {} : { home }),
  });
  return { roomId: room.roomId, code };
}

export interface Standing {
  readonly x: number;
  readonly z: number;
}

/** One player: their room, and every message the server sent them by name. */
export interface Player {
  readonly room: Room;
  readonly got: { readonly name: string; readonly payload: unknown }[];
}

export async function walkIn(
  endpoint: string,
  flat: Flat,
  name: string,
  at?: Standing,
  extra: Readonly<Record<string, unknown>> = {},
): Promise<Player> {
  const room = await new Client(endpoint).joinById(flat.roomId, {
    code: flat.code,
    name,
    characterId: 'boss',
    ...(at === undefined ? {} : { pose: { x: at.x, z: at.z, facing: 0, speed: 0 } }),
    ...extra,
  });
  const player: Player = { room, got: [] };
  room.onMessage('*', (type: string | number, payload: unknown) => {
    player.got.push({ name: String(type), payload });
  });
  return player;
}

export function received(player: Player, name: string): unknown[] {
  return player.got.filter((entry) => entry.name === name).map((entry) => entry.payload);
}

export async function settle(ms = 250): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/** Wait for something to become true, or fail saying what never happened. */
export async function until(what: string, check: () => boolean, ms = 4000): Promise<void> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error(`never happened: ${what}`);
    await settle(25);
  }
}

interface RawHold {
  objectId: string;
  seat: number;
  by: string;
  verb: string;
  phase: string;
}
interface RawPlayer {
  x: number;
  z: number;
  connected: boolean;
  coinsMinor: number;
  worn?: { forEach: (cb: (itemId: string) => void) => void };
}
interface RawState {
  holds?: { forEach: (cb: (hold: RawHold, slot: string) => void) => void };
  players?: { forEach: (cb: (player: RawPlayer, id: string) => void) => void };
}

/** The room's holds as this client has decoded them, by slot. */
export function holdsSeenBy(player: Player): Record<string, RawHold> {
  const out: Record<string, RawHold> = {};
  (player.room.state as RawState | undefined)?.holds?.forEach((hold, slot) => {
    out[slot] = {
      objectId: hold.objectId,
      seat: hold.seat,
      by: hold.by,
      verb: hold.verb,
      phase: hold.phase,
    };
  });
  return out;
}

/** What each raccoon has on, as this client has decoded it. */
export function wornSeenBy(player: Player): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  (player.room.state as RawState | undefined)?.players?.forEach((seen, id) => {
    const worn: string[] = [];
    seen.worn?.forEach((itemId) => worn.push(itemId));
    out[id] = worn;
  });
  return out;
}

export function playersSeenBy(player: Player): Record<string, RawPlayer> {
  const out: Record<string, RawPlayer> = {};
  (player.room.state as RawState | undefined)?.players?.forEach((seen, id) => {
    out[id] = { x: seen.x, z: seen.z, connected: seen.connected, coinsMinor: seen.coinsMinor };
  });
  return out;
}

/**
 * Kill one player's socket from the server's side, with no close handshake:
 * what a phone going through a tunnel looks like to both ends.
 */
export function killSocket(flat: Flat, sessionId: string): void {
  const room = matchMaker.getLocalRoomById(flat.roomId);
  const client = room.clients.find((candidate) => candidate.sessionId === sessionId);
  if (client === undefined) throw new Error('no such client to kill');
  (client as unknown as { ref: { terminate: () => void } }).ref.terminate();
}
