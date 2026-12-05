/**
 * One house, one Colyseus room.
 *
 * The server owns every position. A client sends intents and nothing else;
 * every message is validated with zod before it reaches the simulation, and
 * movement is re-run through the same deterministic step the client predicted
 * with, so a hand-written client gains nothing.
 */

import { CloseCode, Room, type Client } from '@colyseus/core';
import { FLAT_3B, MOVEMENT } from '@roomate/content';
import { buildObstacles, stepMovement, isWalkable, type Obstacles } from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  SERVER_MESSAGE,
  emoteIntentSchema,
  interactIntentSchema,
  joinOptionsSchema,
  moveIntentSchema,
  roomCodeSchema,
  type JoinOptions,
} from '@roomate/shared';
import { HouseState, PlayerState } from './schema.js';

/** Server tick, from BUILD_SPEC "Architecture". */
const TICK_HZ = 10;
const TICK_MS = 1000 / TICK_HZ;

/** How long the fridge stays open before it swings shut. */
const FRIDGE_OPEN_MS = 4000;

/** Per-player message allowance, so one client cannot flood the room. */
const RATE_LIMIT = { windowMs: 1000, maxMessages: 40 } as const;

interface PendingInput {
  x: number;
  z: number;
  run: boolean;
  seq: number;
}

interface Budget {
  windowStart: number;
  count: number;
}

export class HouseRoom extends Room<{ state: HouseState }> {
  override maxClients = 4;
  override state = new HouseState();

  readonly #obstacles: Obstacles = buildObstacles(FLAT_3B);
  readonly #pending = new Map<string, PendingInput>();
  readonly #budgets = new Map<string, Budget>();
  #nextSpawn = 0;

  override onCreate(options: unknown): void {
    // Only the room code is read here; everything else about a joiner is
    // validated in onJoin against joinOptionsSchema.
    const parsed = roomCodeSchema.safeParse(
      typeof options === 'object' && options !== null && 'code' in options ? options.code : null,
    );
    const code = parsed.success ? parsed.data : '';
    this.state.code = code;
    void this.setMetadata({ code });

    this.onMessage(CLIENT_MESSAGE.move, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = moveIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      // Ignore anything older than what we have already applied, so a
      // reordered packet cannot rewind a raccoon.
      if (parsed.data.seq <= player.lastSeq) return;
      this.#pending.set(client.sessionId, parsed.data);
    });

    this.onMessage(CLIENT_MESSAGE.interact, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = interactIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      this.#handleInteract(client.sessionId, parsed.data.objectId, parsed.data.verb);
    });

    this.onMessage(CLIENT_MESSAGE.emote, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = emoteIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      if (!this.state.players.has(client.sessionId)) return;
      this.broadcast(SERVER_MESSAGE.simEvents, [
        { kind: 'emote', by: client.sessionId, mark: parsed.data.mark },
      ]);
    });

    this.setSimulationInterval(() => {
      this.#tick(TICK_MS / 1000);
    }, TICK_MS);
  }

  override onJoin(client: Client, options: unknown): void {
    const parsed = joinOptionsSchema.safeParse(options);
    if (!parsed.success) {
      throw new Error('Those join details did not look right.');
    }
    const join: JoinOptions = parsed.data;

    const spawn = FLAT_3B.spawnPoints[this.#nextSpawn % FLAT_3B.spawnPoints.length];
    this.#nextSpawn += 1;

    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.name = join.name;
    player.characterId = join.characterId;
    player.x = spawn?.x ?? 1.4;
    player.z = spawn?.z ?? 2.7;
    player.facing = Math.PI / 2;

    this.state.players.set(client.sessionId, player);
  }

  override async onLeave(client: Client, code?: number): Promise<void> {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    // A deliberate leave goes straight away. A dropped connection gets a
    // window to come back to the same raccoon, as the demo brief asks.
    if (code === CloseCode.CONSENTED) {
      this.#remove(client.sessionId);
      return;
    }

    try {
      await this.allowReconnection(client, 60);
    } catch {
      this.#remove(client.sessionId);
    }
  }

  #remove(sessionId: string): void {
    this.state.players.delete(sessionId);
    this.#pending.delete(sessionId);
    this.#budgets.delete(sessionId);
    if (this.state.fridge.openedBy === sessionId) this.#closeFridge();
  }

  /** True when this client is inside its message allowance. */
  #allow(client: Client): boolean {
    const now = Date.now();
    const budget = this.#budgets.get(client.sessionId);
    if (!budget || now - budget.windowStart > RATE_LIMIT.windowMs) {
      this.#budgets.set(client.sessionId, { windowStart: now, count: 1 });
      return true;
    }
    budget.count += 1;
    return budget.count <= RATE_LIMIT.maxMessages;
  }

  #handleInteract(sessionId: string, objectId: string, verb: 'open' | 'close' | 'use'): void {
    const player = this.state.players.get(sessionId);
    if (!player) return;

    const object = FLAT_3B.objects.find((o) => o.id === objectId);
    if (!object?.verbs?.includes(verb)) return;

    // Range check: the raccoon must actually be standing at the object.
    const point = object.interactAt;
    if (!point) return;
    const distance = Math.hypot(player.x - point.x, player.z - point.z);
    if (distance > 1.2) return;

    if (objectId === 'fridge') {
      if (verb === 'open' && !this.state.fridge.open) {
        this.state.fridge.open = true;
        this.state.fridge.openedBy = sessionId;
        this.state.fridge.closesAt = Date.now() + FRIDGE_OPEN_MS;
        this.broadcast(SERVER_MESSAGE.simEvents, [{ kind: 'fridgeOpen', by: sessionId }]);
      } else if (verb === 'close' && this.state.fridge.open) {
        this.#closeFridge();
      }
    }
  }

  #closeFridge(): void {
    if (!this.state.fridge.open) return;
    this.state.fridge.open = false;
    this.state.fridge.openedBy = '';
    this.state.fridge.closesAt = 0;
    this.broadcast(SERVER_MESSAGE.simEvents, [{ kind: 'fridgeClose' }]);
  }

  #tick(dt: number): void {
    for (const [sessionId, player] of this.state.players) {
      const input = this.#pending.get(sessionId) ?? { x: 0, z: 0, run: false, seq: player.lastSeq };

      const next = stepMovement(
        { x: player.x, z: player.z, facing: player.facing, speed: player.speed },
        { x: input.x, z: input.z, run: input.run },
        dt,
        this.#obstacles,
      );

      // Belt and braces: the step already refuses illegal moves, but never
      // write a position a raccoon could not stand in.
      if (isWalkable(next.x, next.z, MOVEMENT.radius, this.#obstacles)) {
        player.x = next.x;
        player.z = next.z;
      }
      player.facing = next.facing;
      player.speed = next.speed;
      player.lastSeq = input.seq;

      // One input is consumed per tick; holding a direction means the client
      // keeps sending, which is what the 10 Hz send rate does.
      this.#pending.delete(sessionId);
    }

    if (this.state.fridge.open && Date.now() >= this.state.fridge.closesAt) {
      this.#closeFridge();
    }
  }
}
