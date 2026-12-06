/**
 * One house, one Colyseus room.
 *
 * The server owns every position. A client sends intents and nothing else;
 * every message is validated with zod before it reaches the simulation, and
 * movement is re-run through the same deterministic step the client predicted
 * with, so a hand-written client gains nothing.
 */

import { CloseCode, Room, matchMaker, type Client } from '@colyseus/core';
import { FLAT_3B, INTERACT, MOVEMENT } from '@roomate/content';
import { buildObstacles, stepMovement, isWalkable, type Obstacles } from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  NET,
  SERVER_MESSAGE,
  emoteIntentSchema,
  interactIntentSchema,
  isUsableRoomCode,
  joinOptionsSchema,
  moveIntentSchema,
  pingIntentSchema,
  roomCodeSchema,
  type JoinOptions,
  type InteractVerb,
  type SimEvent,
} from '@roomate/shared';
import { HouseState, PlayerState } from './schema.js';

/** Server tick, from BUILD_SPEC "Architecture". */
const TICK_MS = 1000 / NET.tickHz;

/** How long the fridge stays open before it swings shut. */
const FRIDGE_OPEN_MS = 4000;

/** Per-player message allowance, so one client cannot flood the room. */
const RATE_LIMIT = { windowMs: 1000, maxMessages: 40 } as const;

/**
 * A client that keeps hammering past its allowance is not a bad network, it is
 * a rewritten client. After this many over-budget windows it is shown the door.
 */
const FLOOD_STRIKES = 5;

/**
 * Broadcast actions cost everyone in the room, so they get their own cooldowns
 * on top of the message allowance.
 */
const COOLDOWN_MS = { emote: 700, interact: 400 } as const;

/**
 * A ceiling on concurrent houses. A client can reach the matchmaker directly,
 * so without this one script could mint rooms until the server ran out of
 * memory. The HTTP create route is rate limited per address as well.
 */
const MAX_ROOMS = 250;

/** The only place there is in Stage 0: Flat 3B. */
const DEMO_LOCATION_ID = 'flat-3b';

interface PendingInput {
  x: number;
  z: number;
  run: boolean;
  seq: number;
}

interface Budget {
  windowStart: number;
  count: number;
  strikes: number;
}

export class HouseRoom extends Room<{ state: HouseState }> {
  override maxClients = NET.maxPlayers;
  override state = new HouseState();

  readonly #obstacles: Obstacles = buildObstacles(FLAT_3B);
  readonly #pending = new Map<string, PendingInput>();
  readonly #budgets = new Map<string, Budget>();
  readonly #lastAction = new Map<string, { emote: number; interact: number }>();
  #nextSpawn = 0;
  /** Set once the code is validated in `onCreate`; null before that. */
  #code: string | null = null;

  override async onCreate(options: unknown): Promise<void> {
    // Only the room code is read here; everything else about a joiner is
    // validated in onJoin against joinOptionsSchema.
    const parsed = roomCodeSchema.safeParse(
      typeof options === 'object' && options !== null && 'code' in options ? options.code : null,
    );
    if (!parsed.success || !isUsableRoomCode(parsed.data)) {
      // Without this a client could mint rooms under codes the server would
      // never hand out, including ones it could then guess.
      throw new Error('That is not a room code this server issues.');
    }
    const code = parsed.data;

    const existing = await matchMaker.query({ name: 'house' });
    // `>=`, not `>`: at MAX_ROOMS rooms the building is full, and `>` let
    // one more in.
    if (existing.length >= MAX_ROOMS) {
      throw new Error('The building is full. Try again in a minute.');
    }

    this.state.code = code;
    // locationId rides alongside the code so a later gate can filter rooms by
    // where in the world they are without touching the protocol. Stage 0 has
    // exactly one place to be.
    this.#code = code;
    await this.#publishMetadata();

    // Patch at the tick rate: a patch between ticks carries nothing new, and
    // the client's interpolation is built around one snapshot per tick.
    this.setPatchRate(TICK_MS);

    this.onMessage(CLIENT_MESSAGE.move, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = moveIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      // Ignore anything older than what we have already applied, so a
      // reordered packet cannot rewind a raccoon.
      if (parsed.data.seq <= player.lastSeq) return;
      // One input is kept per tick: a client that sends faster than the tick
      // rate gets no extra ground, which is the point.
      this.#pending.set(client.sessionId, parsed.data);
    });

    this.onMessage(CLIENT_MESSAGE.interact, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = interactIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      if (!this.#offCooldown(client.sessionId, 'interact')) return;
      this.#handleInteract(client.sessionId, parsed.data.objectId, parsed.data.verb);
    });

    this.onMessage(CLIENT_MESSAGE.emote, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = emoteIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      if (!this.state.players.has(client.sessionId)) return;
      // An emote reaches every client, so it is cooled down harder than the
      // message allowance alone: four players cannot be made to flicker.
      if (!this.#offCooldown(client.sessionId, 'emote')) return;
      this.#emit([{ kind: 'emote', by: client.sessionId, mark: parsed.data.mark }]);
    });

    this.onMessage(CLIENT_MESSAGE.ping, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = pingIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      // Echo the client's own clock reading: the client measures the round
      // trip, so the two clocks never have to agree.
      client.send(SERVER_MESSAGE.pong, { t: parsed.data.t });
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
    // The first raccoon through the door wears the crown.
    player.isHost = this.state.players.size === 0;
    player.connected = true;

    this.state.players.set(client.sessionId, player);
    void this.#publishMetadata();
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

    // The row stays in the Roommates panel with a dimmed dot while they are
    // on their way back.
    player.connected = false;
    // A dropped player is not steering, so their raccoon stops rather than
    // walking on into a wall.
    this.#pending.delete(client.sessionId);
    // `taken` counts connected players only, so it is wrong the moment one
    // drops: republish, or the next joiner's picker steers them away from a
    // raccoon nobody is wearing.
    void this.#publishMetadata();

    try {
      await this.allowReconnection(client, 60);
      player.connected = true;
      void this.#publishMetadata();
    } catch {
      this.#remove(client.sessionId);
    }
  }

  /**
   * The room's public card, as the matchmaker and `GET /rooms/:code` see it.
   *
   * `taken` is here so a joining player's picker can default to a raccoon
   * nobody in the flat is already wearing. It is a default, not a rule: two
   * people who both want The Boss may still both have him.
   */
  async #publishMetadata(): Promise<void> {
    if (this.#code === null) return;
    const taken = [...this.state.players.values()]
      .filter((player) => player.connected)
      .map((player) => player.characterId);
    await this.setMetadata({
      code: this.#code,
      locationId: DEMO_LOCATION_ID,
      taken: [...new Set(taken)],
    });
  }

  #remove(sessionId: string): void {
    this.state.players.delete(sessionId);
    void this.#publishMetadata();
    this.#pending.delete(sessionId);
    this.#budgets.delete(sessionId);
    this.#lastAction.delete(sessionId);
    if (this.state.fridge.openedBy === sessionId) this.#closeFridge();
    this.#passTheCrown();
  }

  /** The crown never leaves the room: the longest-standing player takes it. */
  #passTheCrown(): void {
    for (const player of this.state.players.values()) {
      if (player.isHost) return;
    }
    const next = this.state.players.values().next();
    if (!next.done) next.value.isHost = true;
  }

  /** Broadcast simulation events. The one place server events leave the room. */
  #emit(events: readonly SimEvent[]): void {
    if (events.length === 0) return;
    this.broadcast(SERVER_MESSAGE.simEvents, events);
  }

  /** True when this client is inside its message allowance. */
  #allow(client: Client): boolean {
    const now = Date.now();
    const budget = this.#budgets.get(client.sessionId);
    if (!budget || now - budget.windowStart > RATE_LIMIT.windowMs) {
      this.#budgets.set(client.sessionId, {
        windowStart: now,
        count: 1,
        strikes: budget?.strikes ?? 0,
      });
      return true;
    }
    budget.count += 1;
    if (budget.count <= RATE_LIMIT.maxMessages) return true;
    if (budget.count === RATE_LIMIT.maxMessages + 1) {
      budget.strikes += 1;
      if (budget.strikes >= FLOOD_STRIKES) {
        // 4290: our own "too many messages". The client shows a friendly line.
        client.leave(4290);
      }
    }
    return false;
  }

  /** True when this player's action is off cooldown; stamps it when it is. */
  #offCooldown(sessionId: string, action: keyof typeof COOLDOWN_MS): boolean {
    const now = Date.now();
    const last = this.#lastAction.get(sessionId) ?? { emote: 0, interact: 0 };
    if (now - last[action] < COOLDOWN_MS[action]) return false;
    last[action] = now;
    this.#lastAction.set(sessionId, last);
    return true;
  }

  #handleInteract(sessionId: string, objectId: string, verb: InteractVerb): void {
    const player = this.state.players.get(sessionId);
    if (!player) return;

    const object = FLAT_3B.objects.find((o) => o.id === objectId);
    if (!object?.verbs?.some((allowed) => allowed === verb)) return;

    // Range check: the raccoon must actually be standing at the object. The
    // reach is the one in content, the same number the client offered the
    // verb with — hardcoding it here once meant the server refused at 1.2m
    // what the client had already shown the player at 1.3m, so the action
    // started on their screen and then quietly did nothing.
    const point = object.interactAt;
    if (!point) return;
    const distance = Math.hypot(player.x - point.x, player.z - point.z);
    if (distance > INTERACT.reachMetres) return;

    if (objectId === 'fridge') {
      if (verb === 'open' && !this.state.fridge.open) {
        this.state.fridge.open = true;
        this.state.fridge.openedBy = sessionId;
        this.state.fridge.closesAt = Date.now() + FRIDGE_OPEN_MS;
        this.#emit([{ kind: 'fridgeOpen', by: sessionId }]);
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
    this.#emit([{ kind: 'fridgeClose' }]);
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
