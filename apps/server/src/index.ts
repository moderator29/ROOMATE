/**
 * The ROOMATE game server.
 *
 * One Colyseus room per house, reached by a four-letter code. Railway sets
 * PORT; everything else has a working default so `pnpm dev` needs no setup.
 */

import { createServer } from 'node:http';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, roomCodeSchema } from '@roomate/shared';
import { HouseRoom } from './rooms/HouseRoom.js';

const PORT = Number(process.env['PORT'] ?? 2567);
const ROOM_NAME = 'house';

const app = express();
app.use(express.json({ limit: '8kb' }));

// Railway and the client both poll this.
app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: ROOM_NAME, at: new Date().toISOString() });
});

/**
 * Mint a room code that is not already taken.
 * Four letters from an alphabet without look-alikes gives 331,776 codes, which
 * is plenty for a demo and short enough to read down a phone line.
 */
function makeCode(): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    const index = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[index];
  }
  return code;
}

const RATE = { windowMs: 60_000, maxPerIp: 20 };
const createBudget = new Map<string, { windowStart: number; count: number }>();

function withinRate(ip: string): boolean {
  const now = Date.now();
  const entry = createBudget.get(ip);
  if (!entry || now - entry.windowStart > RATE.windowMs) {
    createBudget.set(ip, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE.maxPerIp;
}

/** Create a house and return its code. Rate limited per address. */
app.post('/rooms', (req, res) => {
  const ip = req.ip ?? 'unknown';
  if (!withinRate(ip)) {
    res.status(429).json({ error: 'Too many houses from here. Try again in a minute.' });
    return;
  }

  void (async () => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const code = makeCode();
      const existing = await matchMaker.query({ name: ROOM_NAME, code });
      if (existing.length > 0) continue;
      const room = await matchMaker.createRoom(ROOM_NAME, { code });
      res.json({ code, roomId: room.roomId });
      return;
    }
    res.status(503).json({ error: 'Could not find a free room code. Try again.' });
  })().catch(() => {
    res.status(500).json({ error: 'Could not start a house just now.' });
  });
});

/** Look up a house by code, so the client can tell "not found" from "full". */
app.get('/rooms/:code', (req, res) => {
  const parsed = roomCodeSchema.safeParse(String(req.params.code).toUpperCase());
  if (!parsed.success) {
    res.status(400).json({ error: 'A room code is four letters.' });
    return;
  }
  void (async () => {
    const rooms = await matchMaker.query({ name: ROOM_NAME, code: parsed.data });
    const room = rooms[0];
    if (!room) {
      res.status(404).json({ error: 'No house with that code.' });
      return;
    }
    res.json({
      code: parsed.data,
      roomId: room.roomId,
      clients: room.clients,
      full: room.clients >= 4,
    });
  })().catch(() => {
    res.status(500).json({ error: 'Could not look that house up.' });
  });
});

const httpServer = createServer(app);
const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
});

gameServer.define(ROOM_NAME, HouseRoom).filterBy(['code']);

gameServer
  .listen(PORT)
  .then(() => {
    console.warn(`ROOMATE server listening on ${PORT}`);
  })
  .catch((err: unknown) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
