/**
 * Comedy through a real flat.
 *
 * A real Colyseus server, real clients, and the room's own held flat: the
 * flatmates live their routines from move-in day until the small hours, and
 * the night bits fire from what that left them (hungry, tired, food in the
 * fridge). The room's clock is the one thing moved by hand, through its
 * `nowMs` seam, so three in the morning arrives in a second rather than a
 * real night. A bought lock goes on the fridge and changes the next raid.
 */

import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import {
  CLOCK,
  COMEDY_TUNING,
  CULPRIT_CHOICES,
  VICTIM_CHOICES,
  bitById,
  type BitDef,
} from '@roomate/content';
import { calendarAt, createNeeds, openCalendar, type Needs, type SimClock } from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  PRESENCE_MESSAGE,
  COMEDY_CHOICES,
  SERVER_MESSAGE,
  comedyStageSchema,
  mintRoomCode,
  type CharacterId,
  type ComedyStageMessage,
} from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import { reserve } from './reservations.js';
import { freePort } from './freePort.js';

let PORT = 0;

/** How far ahead of real time the comedy flats run, and which bits they may play. */
const clock = { offsetMs: 0 };
let bits: readonly BitDef[] = [];

class ComedyHouse extends HouseRoom {
  /* The bits as they stood when this flat opened: a flat a test has left may still be ticking. */
  readonly #bits = bits;

  protected override comedyBits(): readonly BitDef[] {
    return this.#bits;
  }

  /** What the held flat says of one actor's needs, for the test to read. */
  needsOf(actorId: string): Needs | undefined {
    return this.heldFlat?.needs[actorId];
  }

  /** A player kept fed: the hungry thief is then a flatmate, and the player owns the food. */
  #fed: string | null = null;

  feedEveryTick(actorId: string): void {
    this.#fed = actorId;
  }

  /* Read at the start of every tick, so the player is topped up before the flat is stepped. */
  protected override nowMs(): number {
    const hold = this.heldFlat;
    if (this.#fed !== null && hold !== null) {
      this.heldFlat = {
        ...hold,
        needs: { ...hold.needs, [this.#fed]: createNeeds({ hunger: 100 }) },
      };
    }
    return Date.now() + clock.offsetMs;
  }
}

/** Real milliseconds from a calendar opening until it reads `target`. */
function msUntil(target: SimClock): number {
  const calendar = openCalendar(0);
  const reached = (ms: number): boolean => {
    const at = calendarAt(calendar, ms);
    return at.day * 1440 + at.minuteOfDay >= target.day * 1440 + target.minuteOfDay;
  };
  let low = 0;
  let high = 1;
  while (!reached(high)) high *= 2;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (reached(mid)) high = mid;
    else low = mid;
  }
  return high;
}

let server: Server;

beforeAll(async () => {
  const http = createServer();
  server = new Server({ transport: new WebSocketTransport({ server: http }) });
  server.define('house', ComedyHouse).filterBy(['code']);
  PORT = await freePort();
  await server.listen(PORT);
});

afterAll(async () => {
  await server.gracefullyShutdown(false);
});

interface Flat {
  readonly room: Room;
  readonly stages: ComedyStageMessage[];
  readonly openedAt: number;
  readonly house: ComedyHouse;
}

/** By the sofa, and a few steps across the living room from it. */
const CAME_IN = { x: 4.2, z: 3.1 };
const WALKED_TO = { x: 5.7, z: 2.3 };

function whereIs(room: Room): { x: number; z: number } | undefined {
  const state = room.state as {
    readonly players?: { get(id: string): { readonly x: number; readonly z: number } | undefined };
  };
  const at = state.players?.get(room.sessionId);
  return at === undefined ? undefined : { x: at.x, z: at.z };
}

/**
 * Walk a little, as anybody does on coming in. Comedy waits for it: a
 * player who has not walked a metre is still arriving and is never cast.
 */
async function walkAbout(room: Room): Promise<void> {
  const steps = 8;
  for (let step = 1; step <= steps; step += 1) {
    room.send(PRESENCE_MESSAGE.pose, {
      seq: step,
      x: CAME_IN.x + ((WALKED_TO.x - CAME_IN.x) * step) / steps,
      z: CAME_IN.z + ((WALKED_TO.z - CAME_IN.z) * step) / steps,
      facing: 0,
      speed: 2,
    });
    await settle(110);
  }
  for (let waited = 0; waited < 40; waited += 1) {
    const at = whereIs(room);
    if (at !== undefined && Math.hypot(at.x - CAME_IN.x, at.z - CAME_IN.z) >= 1.2) return;
    await settle(50);
  }
  throw new Error('the player never got across the room');
}

async function moveIn(characterId: CharacterId, walk = true): Promise<Flat> {
  clock.offsetMs = 0;
  const code = mintRoomCode(() => randomInt(1_000_000) / 1_000_000);
  reserve(code, Date.now());
  const openedAt = Date.now();
  const made = await matchMaker.createRoom('house', { code });
  const client = new Client(`http://localhost:${String(PORT)}`);
  const room = await client.joinById(made.roomId, {
    code,
    name: 'Ada',
    characterId,
    pose: { ...CAME_IN, facing: 0, speed: 0 },
  });
  const stages: ComedyStageMessage[] = [];
  room.onMessage(SERVER_MESSAGE.comedyStage, (payload: unknown) => {
    stages.push(comedyStageSchema.parse(payload));
  });
  room.onMessage('*', () => undefined);
  const house = matchMaker.getLocalRoomById(made.roomId);
  if (!(house instanceof ComedyHouse)) throw new Error('the flat is a comedy house');
  if (walk) await walkAbout(room);
  return { room, stages, openedAt, house };
}

async function settle(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs the flat's clock through a night, ten sim minutes per server tick,
 * until a bit's setup arrives or the night is over.
 */
async function throughTheNight(
  flat: Flat,
  from: SimClock,
  to: SimClock,
  bitId: string,
): Promise<ComedyStageMessage | undefined> {
  const start = msUntil(from);
  const end = msUntil(to);
  const step = msUntil({ day: 1, minuteOfDay: 14 * 60 + 10 });
  for (let at = start; at <= end; at += step) {
    clock.offsetMs = at - (Date.now() - flat.openedAt);
    await settle(110);
    const setup = flat.stages.find((s) => s.part === 'setup' && s.bitId === bitId);
    if (setup !== undefined) {
      await settle(250);
      return setup;
    }
  }
  return undefined;
}

/**
 * The small hours of several nights in a row. The director takes its shot
 * only some of the times it looks, and the Freeloader is up until two, so
 * one night is not always enough.
 */
async function throughTheNights(
  flat: Flat,
  bitId: string,
  firstDay = 2,
): Promise<ComedyStageMessage | undefined> {
  for (let day = firstDay; day <= firstDay + 4; day += 1) {
    const setup = await throughTheNight(
      flat,
      { day, minuteOfDay: 0 },
      { day, minuteOfDay: 120 },
      bitId,
    );
    if (setup !== undefined) return setup;
  }
  return undefined;
}

describe('the night bits fire through a real flat', () => {
  it('speaks the same ten answers as the content', () => {
    expect([...COMEDY_CHOICES].sort()).toEqual([...CULPRIT_CHOICES, ...VICTIM_CHOICES].sort());
  });

  for (const bitId of ['midnight-thief', 'midnight-chef', 'wrong-bedroom']) {
    it(`${bitId}: fires from the flat's own night, and the flatmate answers`, async () => {
      const def = bitById(bitId);
      if (def === undefined) throw new Error(`${bitId} is a bit`);
      bits = [def];
      const flat = await moveIn('gymbro');
      const setup = await throughTheNights(flat, bitId);
      expect(setup, `${bitId} never fired`).toBeDefined();
      /*
       * By the small hours the player is as hungry and tired as anyone, and
       * is cast first: then the choice is theirs. A flatmate answers at once.
       */
      const choice = setup?.choice;
      if (choice?.chooserId === flat.room.sessionId) {
        flat.room.send(CLIENT_MESSAGE.comedyChoice, {
          runId: setup?.runId,
          choice: choice.options[0]?.kind,
        });
        await settle(300);
      }
      const outcome = flat.stages.find((s) => s.part === 'outcome' && s.runId === setup?.runId);
      expect(outcome).toBeDefined();
      await flat.room.leave();
    }, 30_000);
  }
});

/** What the server says this player has, as every client draws it. */
function coinsOf(flat: Flat): number | undefined {
  const state = flat.room.state as {
    readonly players?: { get(id: string): { readonly coinsMinor: number } | undefined };
  };
  return state.players?.get(flat.room.sessionId)?.coinsMinor;
}

/** A receipt chip on an outcome: a purchase the purse accepted. */
function receiptIn(stage: ComedyStageMessage | undefined): boolean {
  return (stage?.directions ?? []).some(
    (d) => d.beat === 'chip' && (d as { chip?: { kind?: string } }).chip?.kind === 'receipt',
  );
}

describe('the lock on the fridge, through a real flat', () => {
  it('is bought from the player purse, and the next raid meets it', async () => {
    const thief = bitById('midnight-thief');
    const combination = bitById('the-combination');
    if (thief === undefined || combination === undefined) throw new Error('both are bits');
    bits = [thief, combination];
    /*
     * The player is the Bill-Payer, cast first as the owner: when the food
     * goes, the lock comes out of their purse. Casting is a weighted draw, so
     * a flat where a flatmate was cast as the owner instead is moved out of,
     * after checking that nobody's purse moved, and the next one is tried.
     */
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const flat = await moveIn('billpayer');
      // Fed all night, so the hungry thief is a flatmate and the player owns the food.
      flat.house.feedEveryTick(flat.room.sessionId);
      await settle(200);
      const before = coinsOf(flat);
      expect(before).toBeGreaterThan(0);
      const raid = await throughTheNights(flat, 'midnight-thief');
      expect(raid).toBeDefined();
      const outcome = flat.stages.find((s) => s.part === 'outcome' && s.runId === raid?.runId);
      if (!receiptIn(outcome)) {
        expect(coinsOf(flat)).toBe(before);
        await flat.room.leave();
        continue;
      }
      expect(coinsOf(flat)).toBeLessThan(before ?? 0);
      const raided = Number(raid?.runId.split('-')[0]?.slice(1));
      const next = await throughTheNights(flat, 'the-combination', raided + 1);
      expect(next).toBeDefined();
      const raids = flat.stages.filter((s) => s.part === 'setup' && s.bitId === 'midnight-thief');
      expect(raids).toHaveLength(1);
      await flat.room.leave();
      return;
    }
    throw new Error('the Bill-Payer was never cast as the owner');
  }, 120_000);
});

describe("a player's own needs, held where the bits read them", () => {
  it('run down through the night while he is in, and go when he leaves', async () => {
    bits = [];
    const flat = await moveIn('gymbro');
    const id = flat.room.sessionId;
    await throughTheNight(flat, { day: 1, minuteOfDay: 20 * 60 }, { day: 2, minuteOfDay: 60 }, '');
    const start = createNeeds();
    const held = flat.house.needsOf(id);
    expect(held?.hunger).toBeLessThan(start.hunger - 20);
    expect(held?.energy).toBeLessThan(start.energy);
    await flat.room.leave();
    await settle(150);
    expect(flat.house.needsOf(id)).toBeUndefined();
  });
});

describe('a player who is still arriving', () => {
  const thief = bitById('midnight-thief');

  it('gets no scene at all while they have not walked, through nights that give a walker one', async () => {
    if (thief === undefined) throw new Error('midnight-thief is a bit');
    bits = [thief];
    // The same flat and the same nights as the test above, and nobody has walked.
    const flat = await moveIn('gymbro', false);
    const setup = await throughTheNights(flat, 'midnight-thief');
    expect(setup).toBeUndefined();
    expect(flat.stages.filter((stage) => stage.part === 'setup')).toEqual([]);

    // They walk: the flat is theirs to be in, and the nights go on as they do.
    await walkAbout(flat.room);
    const after = await throughTheNights(flat, 'midnight-thief', 8);
    expect(after, 'no scene even after walking').toBeDefined();
    await flat.room.leave();
  }, 60_000);
});

describe('a choice sheet that is up', () => {
  /** Real milliseconds in which the flat's clock passes the desk's own wait for an answer. */
  const TIMEOUT_MS =
    ((COMEDY_TUNING.choiceTimeoutMinutes + 1) * CLOCK.secondsPerSimHour * 1000) / 60;
  const READ_MS = COMEDY_TUNING.choiceReadSeconds * 1000;

  /** A flat where the bit waits on the player, found by trying until the player is the chooser. */
  async function waitingOnThePlayer(): Promise<{ flat: Flat; setup: ComedyStageMessage }> {
    const def = bitById('midnight-thief');
    if (def === undefined) throw new Error('midnight-thief is a bit');
    for (let attempt = 0; attempt < 8; attempt += 1) {
      bits = [def];
      const flat = await moveIn('gymbro');
      const setup = await throughTheNights(flat, 'midnight-thief');
      if (setup?.choice?.chooserId === flat.room.sessionId) return { flat, setup };
      await flat.room.leave();
    }
    throw new Error('the player was never the one asked');
  }

  const answeredFor = (flat: Flat, setup: ComedyStageMessage): boolean =>
    flat.stages.some((stage) => stage.part === 'outcome' && stage.runId === setup.runId);

  it('holds the bit for the reading time and no longer, and is not held for anybody else’s sheet', async () => {
    const { flat, setup } = await waitingOnThePlayer();
    flat.room.send(CLIENT_MESSAGE.comedySheet, { runId: setup.runId, open: true });
    await settle(200);

    // Past the desk's own wait, with the sheet up: nobody has answered for them.
    clock.offsetMs += TIMEOUT_MS;
    await settle(400);
    expect(answeredFor(flat, setup)).toBe(false);

    // Most of the reading time gone, still up: still theirs to answer.
    clock.offsetMs += READ_MS - TIMEOUT_MS - 2000;
    await settle(400);
    expect(answeredFor(flat, setup)).toBe(false);

    // The reading time is a cap: after it, the desk's wait runs, and then it answers.
    clock.offsetMs += 2000 + TIMEOUT_MS;
    for (let waited = 0; waited < 40 && !answeredFor(flat, setup); waited += 1) await settle(100);
    expect(answeredFor(flat, setup)).toBe(true);
    await flat.room.leave();
  }, 120_000);

  it('without a sheet, the game answers on the desk’s own wait as before', async () => {
    const { flat, setup } = await waitingOnThePlayer();
    // A sheet for some other run holds nothing.
    flat.room.send(CLIENT_MESSAGE.comedySheet, { runId: 'not-this-run', open: true });
    clock.offsetMs += TIMEOUT_MS;
    for (let waited = 0; waited < 40 && !answeredFor(flat, setup); waited += 1) await settle(100);
    expect(answeredFor(flat, setup)).toBe(true);
    await flat.room.leave();
  }, 120_000);
});
