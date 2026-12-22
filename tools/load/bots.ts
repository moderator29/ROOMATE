/**
 * Headless players, for measuring what one server process holds.
 *
 *   node --import tsx tools/load/bots.ts --url http://localhost:2610 \
 *     --flats 50 --per 4 --places 0 --seconds 20
 *
 * Opens flats through the server's own `POST /rooms`, walks bots in with the
 * SDK the game ships, and has each one report a pose ten times a second the
 * way a player's device does, walking a small circle so every pose is a
 * change. `--places N` also fills N copies of the street with sixteen bots
 * each. For `--seconds` it counts what each bot is sent, and reads the
 * server's own `/health` before and after for tick time, processor time,
 * memory and how late the event loop ran.
 *
 * It prints one JSON object. It measures one process on whatever machine it
 * is run on, with the bots on the same machine: `docs/team/SCALE-PLAN.md`
 * says what that does and does not tell anybody.
 */

import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';

/*
 * The SDK is the game server's dependency, not the repository root's, so it
 * is found from there rather than added to the root for one tool.
 */
const fromServer = createRequire(new URL('../../apps/server/package.json', import.meta.url));

interface SdkRoom {
  readonly sessionId: string;
  send(type: string, payload?: unknown): void;
  onMessage(type: string, handler: (...args: unknown[]) => void): void;
  onStateChange(handler: () => void): void;
  onLeave(handler: (code: number) => void): void;
  leave(consented?: boolean): Promise<number>;
  readonly reconnection: { enabled: boolean };
  readonly connection: {
    transport: {
      ws?: { addEventListener(type: 'message', cb: (event: { data: unknown }) => void): void };
    };
  };
}

interface SdkClient {
  joinById(roomId: string, options: unknown): Promise<SdkRoom>;
  joinOrCreate(name: string, options: unknown): Promise<SdkRoom>;
}

const { Client } = fromServer('@colyseus/sdk') as { Client: new (endpoint: string) => SdkClient };

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:2610' },
    flats: { type: 'string', default: '10' },
    per: { type: 'string', default: '4' },
    places: { type: 'string', default: '0' },
    area: { type: 'string', default: '' },
    seconds: { type: 'string', default: '20' },
    hz: { type: 'string', default: '10' },
  },
});

const URL_BASE = values.url;
const FLATS = Number(values.flats);
const PER_FLAT = Number(values.per);
const PLACES = Number(values.places);
const PER_PLACE = 16;
const SECONDS = Number(values.seconds);
const HZ = Number(values.hz);

interface Bot {
  readonly room: SdkRoom;
  bytesIn: number;
  framesIn: number;
  patches: number;
  sent: number;
  left: boolean;
  /** Centre of the circle it walks. */
  readonly cx: number;
  readonly cz: number;
  phase: number;
  seq: number;
}

const bots: Bot[] = [];
let joinFailures = 0;

function sizeOf(data: unknown): number {
  if (data instanceof ArrayBuffer) return data.byteLength;
  if (ArrayBuffer.isView(data)) return data.byteLength;
  if (typeof data === 'string') return data.length;
  if (Array.isArray(data)) return data.reduce((sum: number, part) => sum + sizeOf(part), 0);
  return 0;
}

function adopt(room: SdkRoom, cx: number, cz: number): void {
  const bot: Bot = {
    room,
    bytesIn: 0,
    framesIn: 0,
    patches: 0,
    sent: 0,
    left: false,
    cx,
    cz,
    phase: Math.random() * Math.PI * 2,
    seq: 0,
  };
  room.reconnection.enabled = false;
  room.connection.transport.ws?.addEventListener('message', (event) => {
    bot.bytesIn += sizeOf(event.data);
    bot.framesIn += 1;
  });
  room.onStateChange(() => {
    bot.patches += 1;
  });
  room.onMessage('*', () => undefined);
  room.onLeave(() => {
    bot.left = true;
  });
  bots.push(bot);
}

async function openFlat(): Promise<{ code: string; roomId: string }> {
  const response = await fetch(`${URL_BASE}/rooms`, { method: 'POST' });
  if (!response.ok) throw new Error(`POST /rooms answered ${String(response.status)}`);
  return (await response.json()) as { code: string; roomId: string };
}

/** Open ground in the living room of Flat 3B, clear of walls and the sofa. */
const FLAT_SPOTS = [
  { x: 3.4, z: 1.5 },
  { x: 5.0, z: 1.4 },
  { x: 6.6, z: 1.3 },
  { x: 5.6, z: 4.4 },
] as const;

async function fillFlat(index: number): Promise<void> {
  const flat = await openFlat();
  for (let i = 0; i < PER_FLAT; i += 1) {
    const spot = FLAT_SPOTS[i % FLAT_SPOTS.length] ?? FLAT_SPOTS[0];
    try {
      const room = await new Client(URL_BASE).joinById(flat.roomId, {
        code: flat.code,
        name: `Bot ${String(index % 1000)}`,
        characterId: 'boss',
        pose: { x: spot.x, z: spot.z, facing: 0, speed: 0 },
      });
      adopt(room, spot.x, spot.z);
    } catch {
      joinFailures += 1;
    }
  }
}

async function fillPlace(index: number, area: string): Promise<void> {
  for (let i = 0; i < PER_PLACE; i += 1) {
    // Spread over a 60 m square, the way a street's worth of people stand.
    const cx = ((index * PER_PLACE + i) % 8) * 8 - 28;
    const cz = Math.floor(i / 8) * 8 - 4;
    try {
      const room = await new Client(URL_BASE).joinOrCreate('place', {
        area,
        name: `Bot ${String(i)}`,
        characterId: 'boss',
        pose: { x: cx, z: cz, facing: 0, speed: 0 },
      });
      adopt(room, cx, cz);
    } catch {
      joinFailures += 1;
    }
  }
}

interface Health {
  readonly rooms: number;
  readonly places: number;
  readonly players: number;
  readonly here?: { rooms: number; players: number };
  readonly tick: { ticks: number; meanMs: number; maxMs: number };
  readonly loopDelayMs: { mean: number; max: number };
  readonly cpuMs: { user: number; system: number };
  readonly memoryMb: { rss: number; heapUsed: number };
}

async function health(reset = false): Promise<Health> {
  const response = await fetch(`${URL_BASE}/health${reset ? '?reset=1' : ''}`);
  return (await response.json()) as Health;
}

function round(value: number, places = 2): number {
  const k = 10 ** places;
  return Math.round(value * k) / k;
}

async function main(): Promise<void> {
  const idle = await health();

  // Flats a few at a time: a real evening does not open fifty in one tick.
  for (let i = 0; i < FLATS; i += 5) {
    await Promise.all(Array.from({ length: Math.min(5, FLATS - i) }, (_, k) => fillFlat(i + k)));
  }
  if (PLACES > 0) {
    if (values.area === '') throw new Error('--places needs --area <a public place id>');
    for (let i = 0; i < PLACES; i += 1) await fillPlace(i, values.area);
  }

  // Everybody walks a 0.4 m circle: every pose is a change, as when playing.
  const walk = setInterval(() => {
    for (const bot of bots) {
      if (bot.left) continue;
      bot.phase += (2 * Math.PI) / (HZ * 4);
      bot.seq += 1;
      bot.room.send('pose', {
        seq: bot.seq,
        x: bot.cx + Math.cos(bot.phase) * 0.4,
        z: bot.cz + Math.sin(bot.phase) * 0.4,
        facing: bot.phase,
        speed: 0.6,
      });
      bot.sent += 1;
    }
  }, 1000 / HZ);

  // Let the joins settle, then measure a clean window.
  await new Promise((resolve) => setTimeout(resolve, 3000));
  for (const bot of bots) {
    bot.bytesIn = 0;
    bot.framesIn = 0;
    bot.patches = 0;
    bot.sent = 0;
  }
  const before = await health(true);
  const began = Date.now();
  await new Promise((resolve) => setTimeout(resolve, SECONDS * 1000));
  const after = await health();
  const seconds = (Date.now() - began) / 1000;
  clearInterval(walk);

  const alive = bots.filter((bot) => !bot.left);
  const total = (pick: (bot: Bot) => number): number =>
    bots.reduce((sum, bot) => sum + pick(bot), 0);
  const cpuMs = after.cpuMs.user + after.cpuMs.system - before.cpuMs.user - before.cpuMs.system;

  console.log(
    JSON.stringify(
      {
        asked: { flats: FLATS, perFlat: PER_FLAT, places: PLACES, seconds: SECONDS, hz: HZ },
        clients: { joined: bots.length, stillConnected: alive.length, joinFailures },
        server: {
          rooms: after.rooms,
          places: after.places,
          players: after.players,
          onThisProcess: after.here ?? null,
        },
        perClient: {
          bytesInPerSecond: round(total((bot) => bot.bytesIn) / bots.length / seconds, 0),
          framesInPerSecond: round(total((bot) => bot.framesIn) / bots.length / seconds),
          patchesPerSecond: round(total((bot) => bot.patches) / bots.length / seconds),
          messagesSentPerSecond: round(total((bot) => bot.sent) / bots.length / seconds),
        },
        tick: {
          meanMs: round(after.tick.meanMs, 3),
          maxMs: round(after.tick.maxMs, 2),
          ticksPerSecond: round(after.tick.ticks / seconds, 1),
        },
        eventLoopDelayMs: {
          mean: round(after.loopDelayMs.mean),
          max: round(after.loopDelayMs.max),
        },
        serverCpu: {
          coresUsed: round(cpuMs / 1000 / seconds, 3),
          msPerClientPerSecond: round(cpuMs / seconds / Math.max(1, bots.length), 3),
        },
        memoryMb: {
          idleRss: round(idle.memoryMb.rss, 1),
          rss: round(after.memoryMb.rss, 1),
          heapUsed: round(after.memoryMb.heapUsed, 1),
          rssPerClientKb: round(
            ((after.memoryMb.rss - idle.memoryMb.rss) * 1024) / Math.max(1, bots.length),
            0,
          ),
        },
      },
      null,
      2,
    ),
  );

  await Promise.all(alive.map((bot) => bot.room.leave().catch(() => 0)));
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
