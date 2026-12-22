/**
 * The ROOMATE game server.
 *
 * One Colyseus room per house, reached by a four-letter code. Railway sets
 * PORT; everything else has a working default so `pnpm dev` needs no setup.
 */

import { createServer } from 'node:http';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import {
  HOUSE_ROOM,
  NET,
  PLACE_ROOM,
  mintRoomCode,
  openCoinPaths,
  openHouseSchema,
  roomCodeSchema,
} from '@roomate/shared';
import { BuildingFull, HouseRoom, MAX_ROOMS } from './rooms/HouseRoom.js';
import { PlaceRoom } from './rooms/PlaceRoom.js';
import {
  originAllowed as isOriginAllowed,
  originRules,
  writeAllowed as isWriteAllowed,
} from './origins.js';
import { release, reserve, reserveShared, sweepReservations } from './rooms/reservations.js';
import { RedisPresence } from '@colyseus/redis-presence';
import { RedisDriver } from '@colyseus/redis-driver';
import { resetTicks, tickReport } from './rooms/tickStats.js';
import { drain, isDraining, liveCounts } from './rooms/live.js';
import { STARTER_PURSE_RULES } from '@roomate/sim';
import { CoinDesk, supabaseLinkFrom } from './rooms/coin.js';
import { purseRoutes } from './purse/routes.js';
import { Purse, setSharedPurse, type ReadDaysBefore } from './purse/service.js';
import { FilePurseStore, MemoryPurseStore, type PurseStore } from './purse/store.js';
import { PostgresPurseStore, daysBeforeFrom, purseDatabase } from './purse/postgresStore.js';
import { Homes, setSharedHomes } from './home/homes.js';
import { setRoomSwitches } from './rooms/roomSwitches.js';
import { PRESENT_HOME, SERVED_HOMES, servedHome } from './rooms/servedHomes.js';
import { moneySwitches } from './purse/moneySwitches.js';
import { warmFlatmates } from './rooms/flatmates.js';
import { FileHomeStore, MemoryHomeStore, PostgresHomeStore, type HomeStore } from './home/store.js';

const PORT = Number(process.env['PORT'] ?? 2567);

/** A number from the environment. Unset, empty, negative or not a number: the default. */
function settingOf(name: string, fallback: number): number {
  const raw = (process.env[name] ?? '').trim();
  const value = raw === '' ? Number.NaN : Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

/**
 * More than one server process. OFF unless `REDIS_URL` is set.
 *
 * With it, the processes share who is where (presence) and which rooms
 * exist (the matchmaking driver) through Redis, so a flat opened on one
 * process is found from another, and the matchmaker opens each new room on
 * the process with the fewest. `PUBLIC_ADDRESS` is the host and port a
 * client reaches this process on, which the matchmaker hands out with a
 * seat. `docs/team/SCALE-PLAN.md` has what was measured with two.
 */
const REDIS_URL = process.env['REDIS_URL'] ?? '';
const SHARED = REDIS_URL !== '';
const PUBLIC_ADDRESS = process.env['PUBLIC_ADDRESS'] ?? '';
const PURSE_TOPIC = 'roomate:purse-changed';
/** How often each process checks that the others are still there. */
const DEAD_PROCESS_CHECK_MS = Math.max(250, settingOf('DEAD_PROCESS_CHECK_MS', 15_000));
const PROCESS_TAG = randomInt(1_000_000_000).toString(36);
const ROOM_NAME = HOUSE_ROOM;

/**
 * Railway, like most platforms, puts one proxy in front of the container.
 * Without this `req.ip` is the proxy's address and every player on earth
 * shares one rate-limit bucket; with `true` a client could spoof
 * X-Forwarded-For and have a bucket each. One hop is the truth here, and
 * TRUST_PROXY_HOPS covers a different platform without a code change.
 */
const TRUST_PROXY_HOPS = Number(process.env['TRUST_PROXY_HOPS'] ?? 1);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', Number.isFinite(TRUST_PROXY_HOPS) ? TRUST_PROXY_HOPS : 1);
app.use(express.json({ limit: '8kb' }));

/**
 * The browser talks to this server from the Vercel origin, so the HTTP
 * routes need CORS and the websocket needs an origin check. Who is allowed
 * is read from `ALLOWED_ORIGINS` and `ALLOWED_ORIGIN_PATTERNS`; see
 * `origins.ts` for the rules a pattern has to pass.
 */
const ORIGINS = originRules(process.env);
for (const { pattern, reason } of ORIGINS.refused) {
  console.error(`ALLOWED_ORIGIN_PATTERNS: ignoring "${pattern}": ${reason}`);
}
if (ORIGINS.production && ORIGINS.exact.length === 0 && ORIGINS.patterns.length === 0) {
  console.error('ALLOWED_ORIGINS is empty: no web page can join this server until it is set.');
}

function originAllowed(origin: string): boolean {
  return isOriginAllowed(ORIGINS, origin);
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (typeof origin === 'string' && originAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

/** How late the event loop is running: the first thing to rise when a process is full. */
const loopDelay = monitorEventLoopDelay({ resolution: 10 });
loopDelay.enable();

/** Railway and the client both poll this. `?reset=1` starts a new measuring window (not in production). */
app.get('/health', (req, res) => {
  void (async () => {
    const rooms = await matchMaker.query({ name: ROOM_NAME });
    const places = await matchMaker.query({ name: PLACE_ROOM });
    const players = [...rooms, ...places].reduce((total, room) => total + room.clients, 0);
    const cpu = process.cpuUsage();
    const memory = process.memoryUsage();
    res.json({
      ok: true,
      rooms: rooms.length,
      places: places.length,
      players,
      maxPlayersPerRoom: NET.maxPlayers,
      uptimeSeconds: Math.round(process.uptime()),
      at: new Date().toISOString(),
      // What THIS process holds, which with more than one is not the totals above.
      here: liveCounts(),
      draining: isDraining(),
      // What this process was started with. Names and on or off only: never a value.
      switches: SWITCHES,
      // The homes a flat can be opened as.
      homes: SERVED_HOMES,
      // What a process is costing, for the load tool and for whoever is on call.
      tick: tickReport(),
      loopDelayMs: { mean: loopDelay.mean / 1e6, max: loopDelay.max / 1e6 },
      cpuMs: { user: cpu.user / 1000, system: cpu.system / 1000 },
      memoryMb: { rss: memory.rss / 1_048_576, heapUsed: memory.heapUsed / 1_048_576 },
    });
    if (!ORIGINS.production && req.query['reset'] === '1') {
      resetTicks();
      loopDelay.reset();
    }
  })().catch(() => {
    res.status(503).json({ ok: false });
  });
});

/**
 * `ROOM_CREATES_PER_MINUTE` raises the per-address limit on opening flats. It
 * exists for the load tool, which opens hundreds from one address, and is
 * ignored in production so it cannot be left on by mistake.
 */
const CREATES_PER_MINUTE = Number(process.env['ROOM_CREATES_PER_MINUTE'] ?? Number.NaN);
const RATE = {
  windowMs: 60_000,
  maxCreatesPerIp:
    !ORIGINS.production && Number.isInteger(CREATES_PER_MINUTE) && CREATES_PER_MINUTE > 0
      ? CREATES_PER_MINUTE
      : 20,
  maxLookupsPerIp: 120,
};

type Budget = Map<string, { windowStart: number; count: number }>;

const createBudget: Budget = new Map();

/**
 * Looking a code up is cheap for the caller and not free for us: each probe
 * scans every room. Four letters over a twenty-letter alphabet is 160,000
 * combinations, so an unlimited lookup route is both a way to enumerate
 * every flat in the building and a CPU amplifier. The cap is far looser
 * than the one on creating a flat, because a player joining legitimately
 * may retry a few times and must never be turned away for it.
 */
const lookupBudget: Budget = new Map();

function withinRate(budget: Budget, ip: string, maxPerIp: number): boolean {
  const now = Date.now();
  const entry = budget.get(ip);
  if (!entry || now - entry.windowStart > RATE.windowMs) {
    budget.set(ip, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= maxPerIp;
}

// The budget maps must not grow for ever on a long-lived server.
setInterval(() => {
  const now = Date.now();
  for (const budget of [createBudget, lookupBudget]) {
    for (const [ip, entry] of budget) {
      if (now - entry.windowStart > RATE.windowMs) budget.delete(ip);
    }
  }
  sweepReservations(now);
}, RATE.windowMs).unref();

/**
 * Refuse a write from a page we do not know, the way the websocket upgrade
 * does.
 *
 * The CORS header alone was not enough. It tells a *browser* not to let the
 * page read the reply — it does nothing about the side effect, and opening a
 * house is a side effect. Measured against a production-mode server before
 * this existed: `POST /rooms` with a stranger's `Origin`, and with no origin
 * at all, both answered 200 and left a live house behind. The per-address
 * limit was the only thing in the way, and twenty houses a minute from each
 * of thirteen addresses fills the building.
 *
 * Matches the upgrade handler exactly, including on a request with no origin
 * — curl and native clients — which is refused in production and allowed in
 * development, where the tests are such a client.
 *
 * What this does not do: stop a script. A script sets whatever `Origin` it
 * likes and walks straight through. This closes the path where a *page* on
 * some other site opens flats in the background using a visitor's browser,
 * which is the only case where the header cannot be forged. Against a script
 * the bound is the per-address limit, the cap, and the reservation the room
 * demands — not this.
 */
function writeAllowed(origin: string | undefined): boolean {
  return isWriteAllowed(ORIGINS, origin);
}

/** Create a house and return its code. Rate limited per address. */
app.post('/rooms', (req, res) => {
  if (!writeAllowed(req.headers.origin)) {
    res.status(403).json({ error: 'This page may not open a flat on this server.' });
    return;
  }
  const ip = req.ip ?? 'unknown';
  if (!withinRate(createBudget, ip, RATE.maxCreatesPerIp)) {
    res.status(429).json({ error: 'Too many houses from here. Try again in a minute.' });
    return;
  }

  // Anything that is not a home by name is an older client, or nobody's business: the present flat.
  const wished = openHouseSchema.safeParse(req.body);
  const asked = wished.success ? wished.data.home : undefined;
  const home = (asked === undefined ? null : servedHome(asked)) ?? PRESENT_HOME;

  void (async () => {
    /*
     * The cap, answered here rather than only inside the room.
     *
     * `HouseRoom.onCreate` also refuses at the cap, and it has to: it is the
     * only check that sees two simultaneous creates. But a throw from
     * `onCreate` arrives here as an ordinary failure and went out as a 500,
     * which the client reads as "the house server did not answer, check your
     * connection" — so at a full building every player was told their own
     * network was broken and invited to retry forever. The room's check stays
     * as the backstop for the race; this one exists so the player is told the
     * truth. 503 is the status the client maps to "the building is full".
     */
    if (isDraining()) {
      res.status(503).json({ error: 'This server is restarting. Try again in a moment.' });
      return;
    }
    const housesNow = await matchMaker.query({ name: ROOM_NAME });
    if (housesNow.length >= MAX_ROOMS) {
      res.status(503).json({ error: 'The building is full. Try again in a minute.' });
      return;
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      // crypto, not Math.random: a guessable code is a way into someone's flat.
      const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
      const existing = await matchMaker.query({ name: ROOM_NAME, code });
      if (existing.length > 0) continue;
      /*
       * Reserve before creating: `createRoom` runs the room's `onCreate`,
       * which refuses any code the server has not just minted. That is what
       * stops a client talking to the matchmaker directly and opening houses
       * under codes of its own, which bypassed the per-address limit above
       * entirely until this existed.
       */
      reserve(code, Date.now());
      if (SHARED) await reserveShared(matchMaker.presence, code);
      try {
        const room = await matchMaker.createRoom(ROOM_NAME, { code, home: home.id });
        res.json({
          code,
          roomId: room.roomId,
          home: home.id,
          // A home this server cannot serve is said to be, not opened half working.
          ...(asked === undefined || asked === home.id ? {} : { why: 'not-served' }),
        });
      } catch (error) {
        // Give the code back rather than leaving it claimable for a minute.
        release(code);
        throw error;
      }
      return;
    }
    /*
     * Eight collisions in a row. Not 503: that status now means the building
     * is full, and the client puts those words on the screen. This is a
     * different and far rarer thing, and it gets the generic message.
     */
    res.status(500).json({ error: 'Could not find a free room code. Try again.' });
  })().catch((error: unknown) => {
    /*
     * The cap check above is racy on purpose — two creates in flight can
     * both pass it — and the room's `onCreate` is the backstop. When the
     * backstop fires it must come out of here as 503, because that is the
     * one status the client turns into "the building is full". As a plain
     * 500 it reached the player as "the house server did not answer, check
     * your connection": a full building, reported as their broken wifi, in
     * exactly the situation a full building is most likely — a busy server
     * where creates overlap.
     */
    if (error instanceof BuildingFull) {
      res.status(503).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Could not start a house just now.' });
  });
});

/** Look up a house by code, so the client can tell "not found" from "full". */
app.get('/rooms/:code', (req, res) => {
  if (!withinRate(lookupBudget, req.ip ?? 'unknown', RATE.maxLookupsPerIp)) {
    res.status(429).json({ error: 'Too many lookups from here. Try again in a minute.' });
    return;
  }
  const parsed = roomCodeSchema.safeParse(String(req.params.code).toUpperCase());
  if (!parsed.success) {
    res.status(400).json({ error: 'A room code is four letters.' });
    return;
  }
  void (async () => {
    // Match on the room's own metadata, not on a query filter.
    //
    // The reason used to be that a flat was created without a code and so had
    // nothing in the filter column. That stopped being true when the server
    // started minting codes: every flat is now created with its code, and
    // `filterBy(['code'])` does populate the listing — the collision check
    // above depends on exactly that. The scan stays because it reads the same
    // metadata the lookup answers *from*, including `taken` below, so one
    // query serves both; and the building is capped, so scanning is cheap.
    const rooms = await matchMaker.query({ name: ROOM_NAME });
    const room = rooms.find(
      (listing) =>
        (listing.metadata as Record<string, unknown> | undefined)?.['code'] === parsed.data,
    );
    if (!room) {
      res.status(404).json({ error: 'No house with that code.' });
      return;
    }
    /*
     * With more than one process the listing can name a flat whose process
     * has died. Asking that process whether it is there clears its rooms out
     * if it is not, so a dead flat is "no house with that code" and not a
     * door that never opens.
     */
    if (SHARED && room.processId !== undefined && room.processId !== matchMaker.processId) {
      const alive: unknown = await matchMaker.healthCheckProcessId(room.processId);
      if (alive === false) {
        res.status(404).json({ error: 'No house with that code.' });
        return;
      }
    }
    // `taken` lets a joining player's picker default to a raccoon nobody in
    // the flat is wearing, so two devices do not show one character
    // talking to itself. The room publishes it; we pass it through unchanged
    // and fall back to an empty list rather than guessing.
    const card = room.metadata as Record<string, unknown> | undefined;
    const taken: unknown = card?.['taken'];
    const home: unknown = card?.['home'];
    res.json({
      code: parsed.data,
      roomId: room.roomId,
      clients: room.clients,
      full: room.clients >= NET.maxPlayers,
      // Whether the flat is on the process that answered. For whoever is on call.
      here: room.processId === matchMaker.processId,
      // Which home to draw at the door. The room's own state says it again.
      home: typeof home === 'string' ? home : PRESENT_HOME.id,
      taken: Array.isArray(taken) ? taken.filter((id) => typeof id === 'string') : [],
    });
  })().catch(() => {
    res.status(500).json({ error: 'Could not look that house up.' });
  });
});

/**
 * The purse: one balance per player, kept here and nowhere else.
 *
 * `PURSE_DATABASE_URL` is a Postgres connection string for the purse's own
 * role, and is what more than one server process must use. Failing that,
 * `PURSE_DIR` names a directory on a disk that outlives the process (a
 * Railway volume), and purses are files in it: one process only. Without it they are held in
 * memory and lost on a restart, which is right for a laptop and wrong for
 * anything players use, so production says so loudly rather than quietly
 * forgetting what people earned.
 */
function stores(): {
  kind: 'postgres' | 'files' | 'memory';
  purses: PurseStore;
  homes: HomeStore;
  daysBefore?: ReadDaysBefore;
} {
  // A connection string for the purse's own least-privilege role. Never the service-role key.
  const database = process.env['PURSE_DATABASE_URL'] ?? '';
  if (database !== '') {
    const db = purseDatabase(database);
    return {
      kind: 'postgres',
      purses: new PostgresPurseStore(db),
      homes: new PostgresHomeStore(db),
      daysBefore: daysBeforeFrom(db),
    };
  }
  const dir = process.env['PURSE_DIR'] ?? '';
  // Households sit beside the purses, in a folder of their own.
  if (dir !== '') {
    return {
      kind: 'files',
      purses: new FilePurseStore(dir),
      homes: new FileHomeStore(join(dir, 'homes')),
    };
  }
  if (ORIGINS.production) {
    console.error(
      'Neither PURSE_DATABASE_URL nor PURSE_DIR is set: purses are in memory and will not survive a restart.',
    );
  }
  return { kind: 'memory', purses: new MemoryPurseStore(), homes: new MemoryHomeStore() };
}

const kept = stores();
// A flat's household between rooms, kept where the purses are.
setSharedHomes(new Homes(kept.homes));

const money = moneySwitches(process.env, ORIGINS.production);
if (money.held.length > 0) {
  console.error(
    `Not turned on: ${money.held.join(', ')}. Coin still moves on the device for: ${openCoinPaths()
      .map((path) => path.id)
      .join(', ')}.`,
  );
}

/** What this process was started with, for `/health`. Never a value, only whether it is on. */
const SWITCHES = {
  purses: kept.kind,
  ...money.switches,
  shared: SHARED,
  flatmates: process.env['ROOM_SERVER_FLATMATES'] === '1',
  devices: process.env['ROOM_SERVER_DEVICES'] === '1',
} as const;

// `ROOM_SERVER_FLATMATES=1`: a flat's room simulates its flatmates, once, for everybody in it.
// `ROOM_SERVER_DEVICES=1`: a flat's room keeps what each fan, AC and television is set to.
// `PURSE_SEND_COIN=1`: a player may send Coin to another. Off: every send is refused.
setRoomSwitches({
  flatmates: SWITCHES.flatmates,
  devices: SWITCHES.devices,
  sendCoin: SWITCHES.sendCoin,
});
// The first room should not pay for the engine compiling the agents' code.
if (SWITCHES.flatmates) warmFlatmates(PRESENT_HOME);

const identity = new CoinDesk(supabaseLinkFrom(process.env));
/*
 * `PURSE_CLAIM_OPEN=1` switches on the one-time claim of a browser's old
 * save. Off until the client sends the whole save, wardrobe included.
 */
const purse = new Purse(kept.purses, STARTER_PURSE_RULES, Date.now, {
  claimOpen: SWITCHES.claimOpen,
  // `PURSE_SERVER_CHORES=1`: the room pays the chores it watches and the
  // device's own ask is refused. Off: the device asks, as it does today.
  serverChores: SWITCHES.serverChores,
  // `PURSE_SERVER_HOUSEHOLD=1`: the room's jar and cleanliness are the
  // flat's, the room pays the day bonus for a day it saw end clean, and the
  // device's own ask for one is refused. Off: the device asks, as today.
  serverHousehold: SWITCHES.serverHousehold,
  // `PURSE_SERVER_COINS=1`: the server settles work, and in time everything
  // else a player is paid or charged for. Off: those asks are refused and
  // the device settles them.
  serverCoins: SWITCHES.serverCoins,
  gifts: SWITCHES.sendCoin,
  ...(kept.daysBefore === undefined ? {} : { daysBefore: kept.daysBefore }),
});
// The rooms spend the same purse the routes do.
setSharedPurse(purse);
app.use(
  purseRoutes({
    purse,
    whoIs: (accessToken) => identity.identify(accessToken),
    writeAllowed,
  }),
);

/** Anything else is a mistyped URL, answered in JSON like the rest. */
app.use((_req, res) => {
  res.status(404).json({ error: 'No such route.' });
});

/**
 * The last word on errors. Express would print a stack trace outside
 * production; a player never needs one and an attacker should not have one,
 * so nothing but a short line ever leaves this process.
 */
app.use(((error: unknown, _req, res, _next) => {
  console.error('Unhandled request error:', error);
  res.status(500).json({ error: 'Something went wrong in the building.' });
}) as express.ErrorRequestHandler);

/**
 * Colyseus answers its own seat-reservation route (`/matchmake/...`) over
 * HTTP, and its default is `Access-Control-Allow-Origin: *`, which lets any
 * page on the web reserve a seat in someone's flat. The websocket upgrade
 * below already refuses a strange origin; this closes the HTTP half too.
 */
matchMaker.controller.getCorsHeaders = (headers: Headers) => {
  const origin = headers.get('origin');
  if (origin !== null && originAllowed(origin)) {
    return { 'Access-Control-Allow-Origin': origin };
  }
  return { 'Access-Control-Allow-Origin': 'null' };
};

const httpServer = createServer(app);

/**
 * CORS does not cover a websocket upgrade, so the origin is checked here as
 * well: without it any page anywhere could open rooms on this server.
 * A client with no Origin header (a native client, or curl) is refused in
 * production and allowed in development, where the tests use one.
 */
httpServer.on('upgrade', (request, socket) => {
  if (writeAllowed(request.headers.origin)) return;
  socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
  socket.destroy();
});

const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
  ...(SHARED
    ? {
        presence: new RedisPresence(REDIS_URL),
        driver: new RedisDriver(REDIS_URL),
        // Where a client reaches THIS process once the matchmaker has sent it here.
        ...(PUBLIC_ADDRESS === '' ? {} : { publicAddress: PUBLIC_ADDRESS }),
      }
    : {}),
});

/*
 * A purse written by one process is redrawn in the rooms of the others: the
 * write is announced on the shared presence and each process tells its own
 * rooms. Without this a press over HTTP on one process would not reach a
 * room on another until the next write there.
 */
if (SHARED) {
  purse.share({
    publish: (playerId) => {
      void matchMaker.presence.publish(PURSE_TOPIC, `${PROCESS_TAG}:${playerId}`);
    },
    subscribe: (heard) => {
      void matchMaker.presence.subscribe(PURSE_TOPIC, (message: unknown) => {
        if (typeof message !== 'string') return;
        const at = message.indexOf(':');
        // This process's own announcement: its rooms were told when it wrote.
        if (at < 0 || message.slice(0, at) === PROCESS_TAG) return;
        heard(message.slice(at + 1));
      });
    },
  });
}

gameServer.define(ROOM_NAME, HouseRoom).filterBy(['code']);
/*
 * The shared places: one room per place id, filled to its limit and then a
 * second copy opened beside it. Joined with `joinOrCreate`, so there is no
 * code and no invite — anybody on the street is on the street.
 */
gameServer.define(PLACE_ROOM, PlaceRoom).filterBy(['area']);

gameServer
  .listen(PORT)
  .then(() => {
    console.warn(`ROOMATE server listening on ${PORT}`);
  })
  .catch((err: unknown) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });

/**
 * Stopping, for a deploy or a restart.
 *
 * First a drain: this process opens no more rooms and tells the players in
 * the ones it has how long they have (`DRAIN_SECONDS`, 15 unless set). When
 * the rooms are empty or the time is up, the server shuts down. Nothing a
 * player owns is in a room, so what they lose is their place in it; they
 * rejoin by code. A second signal skips the wait.
 */
const DRAIN_SECONDS = settingOf('DRAIN_SECONDS', 15);
let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    if (stopping) process.exit(0);
    stopping = true;
    void drain(DRAIN_SECONDS)
      .then(() => gameServer.gracefullyShutdown())
      .then(() => process.exit(0));
  });
}

/*
 * With more than one process, one that dies without a word leaves its rooms
 * in the shared listing. Each process checks the others now and then and
 * clears out what a dead one left, so a code does not point at a flat that
 * no longer exists for long.
 */
if (SHARED) {
  setInterval(() => {
    void matchMaker.healthCheckAllProcesses().catch(() => undefined);
  }, DEAD_PROCESS_CHECK_MS).unref();
}
