/**
 * One house, one Colyseus room.
 *
 * The server owns every position. A client sends intents and nothing else;
 * every message is validated with zod before it reaches the simulation, and
 * movement is re-run through the same deterministic step the client predicted
 * with, so a hand-written client gains nothing.
 */

import { CloseCode, Room, matchMaker, type Client } from '@colyseus/core';
import { FLAT_3B, INTERACT, MOVEMENT, PURSE } from '@roomate/content';
import {
  EMPTY_GARAGE,
  buildObstacles,
  buyVehicle,
  emptyInventory,
  normaliseUsername,
  openWallet,
  stepMovement,
  isWalkable,
  type Garage,
  type Obstacles,
  type Wallet,
  type WalletClock,
} from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  NET,
  SERVER_MESSAGE,
  buyVehicleIntentSchema,
  emoteIntentSchema,
  giftIntentSchema,
  interactIntentSchema,
  reachIntentSchema,
  reportIntentSchema,
  sayIntentSchema,
  chatIntentSchema,
  chatPrefsIntentSchema,
  muteIntentSchema,
  voiceChunkIntentSchema,
  voiceStartIntentSchema,
  type ChatLine,
  type VoiceNote,
  isUsableRoomCode,
  joinOptionsSchema,
  moveIntentSchema,
  pingIntentSchema,
  roomCodeSchema,
  type JoinOptions,
  type InteractVerb,
  type SimEvent,
  type GiftId,
  type SocialRefusal,
  type VehicleBoughtMessage,
  type VehicleRefusedMessage,
} from '@roomate/shared';
import { HouseState, PlayerState } from './schema.js';
import { offCooldown, spend, type ActionKind, type Budget } from './budget.js';
import { claim } from './reservations.js';
import {
  carryGift,
  freshSocial,
  noteGift,
  noteReport,
  noteSay,
  reviewGift,
  reviewReport,
  reviewSay,
  setReach,
  mute,
  unmute,
  type SocialState,
} from './social.js';
import {
  addChunk,
  freshChat,
  mayHear,
  noteText,
  reviewText,
  startClip,
  type Carried,
  type ChatState,
} from './chat.js';

/** Server tick, from BUILD_SPEC "Architecture". */
const TICK_MS = 1000 / NET.tickHz;

/** How long the fridge stays open before it swings shut. */
const FRIDGE_OPEN_MS = 4000;

/**
 * A ceiling on concurrent houses. A client can reach the matchmaker directly,
 * so without this one script could mint rooms until the server ran out of
 * memory. The HTTP create route is rate limited per address as well.
 */
export const MAX_ROOMS = 250;

/**
 * How many reports one room keeps in memory.
 *
 * Bounded, because a list that grows for ever is a way to exhaust a server
 * with the one message that is meant to protect people.
 */
const MAX_REPORTS_KEPT = 200;

/** The only place there is in Stage 0: Flat 3B. */
const HOME_LOCATION_ID = 'flat-3b';

interface PendingInput {
  x: number;
  z: number;
  run: boolean;
  seq: number;
}

/**
 * Thrown by `onCreate` when the building filled between the route's own cap
 * check and the room actually opening.
 *
 * It is a class rather than a message the route matches on, because the
 * route has to turn it into a status code and matching an English sentence
 * breaks the first time somebody rewords it. The status matters: 503 is
 * what the client maps to "the building is full", and any other status
 * reaches the player as "the house server did not answer, check your
 * connection" — their wifi blamed for our capacity.
 */
export class BuildingFull extends Error {
  constructor() {
    super('The building is full. Try again in a minute.');
    this.name = 'BuildingFull';
  }
}

export class HouseRoom extends Room<{ state: HouseState }> {
  override maxClients = NET.maxPlayers;

  /**
   * How long a reserved seat is held before the server gives it away.
   *
   * Colyseus defaults to 15 seconds between reserving a seat and the
   * websocket arriving to claim it. Four browsers joining one flat in the
   * test container lost two seats to `ServerError 524: seat reservation
   * expired`, and the room then read "3 in the flat" with four players in
   * it — which is what a player would see too, with no way to understand
   * it.
   *
   * Stated plainly: that measurement comes from a container with no GPU,
   * where four WebGL pages share one software renderer, so it is not a
   * claim about phones. But the mechanism is not container-specific. A cold
   * load on a slow connection spends that window fetching three.js, three
   * raccoon meshes and the fonts, and losing the seat at the end of it is
   * the worst possible moment to fail.
   *
   * Thirty seconds, and the cost is stated rather than hidden: a seat held
   * by someone who never arrives blocks one of four slots for twice as
   * long. In a four-person flat that is a real cost, and it is still the
   * better trade than turning away a player who was only slow.
   */
  override seatReservationTimeout = 30;
  override state = new HouseState();

  readonly #obstacles: Obstacles = buildObstacles(FLAT_3B);
  readonly #pending = new Map<string, PendingInput>();
  readonly #budgets = new Map<string, Budget>();
  /**
   * The wallets this server holds, one per session.
   *
   * The only ledger a gift ever touches. A client is never asked what it has
   * and never told to adjust it: it draws `PlayerState.coinsMinor`, which is
   * written from these.
   */
  readonly #wallets = new Map<string, Wallet>();
  /**
   * What each session owns with wheels, one garage per session.
   *
   * Beside the wallets and for the same reason: the price of a vehicle is
   * resolved here, from the catalogue, and a client is never asked what it
   * costs. `docs/VEHICLE-CONTRACT.md` §4.
   */
  readonly #garages = new Map<string, Garage>();
  readonly #social = new Map<string, SocialState>();
  /**
   * Reports filed in this room, newest last and bounded.
   *
   * Kept in memory because there is no moderation store yet, and said so
   * rather than dropped: a mute is what protects the player and it is
   * instant, and this is the record that a human would read once there is
   * somewhere to read it. `GET /health` does not expose it.
   */
  readonly #reports: {
    readonly at: number;
    readonly by: string;
    readonly about: string;
    readonly reasonId: string;
    /** The reported player's last few typed lines, so a reader sees what was said. */
    readonly lines: readonly string[];
  }[] = [];
  /**
   * Each player's chat standing: what they will hear, their recent sends,
   * and the one voice note they may have on its way up. See `chat.ts`.
   */
  readonly #chat = new Map<string, ChatState>();
  /** Numbers each carried line and clip, so a client can key and dedupe them. */
  #nextLineId = 1;
  readonly #lastAction = new Map<string, Partial<Record<ActionKind, number>>>();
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

    /*
     * The code must be one this server minted through `POST /rooms` moments
     * ago, and each is good for one house. Without this a client could reach
     * the matchmaker directly and `joinOrCreate` a house under any
     * well-formed code: measured against the running server, eight requests
     * made eight houses while the per-address create limit on the HTTP route
     * was never consulted, so filling the building to its 250-house cap and
     * holding it full cost one script and a second.
     *
     * The message is the same one a malformed code gets, so a prober cannot
     * tell "not mine" from "not a code" and learns nothing about which
     * houses exist.
     */
    if (!claim(code, Date.now())) {
      throw new Error('That is not a room code this server issues.');
    }

    const existing = await matchMaker.query({ name: 'house' });
    // `>=`, not `>`: at MAX_ROOMS rooms the building is full, and `>` let
    // one more in.
    if (existing.length >= MAX_ROOMS) {
      throw new BuildingFull();
    }

    this.state.code = code;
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

    this.onMessage(CLIENT_MESSAGE.say, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = sayIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const speaker = this.#socialOf(client.sessionId);
      if (speaker === undefined) return;
      const now = Date.now();
      const review = reviewSay(speaker, now);
      if (!review.ok) {
        this.#refuse(client, 'say', review.code);
        return;
      }
      this.#social.set(client.sessionId, noteSay(speaker, now));
      // The id crosses, never the words: the client draws the line itself.
      // Sent person by person rather than broadcast, so a mute holds.
      this.#deliver('say', client.sessionId, SERVER_MESSAGE.simEvents, [
        { kind: 'say', by: client.sessionId, phraseId: parsed.data.phraseId },
      ]);
    });

    /*
     * A typed line. zod has refused anything past the wire's edges; the
     * review tidies it, checks it for contact details and the word list,
     * and then for the rate. What goes out is the tidied line the server
     * judged — the sender's own bubble included — never what was typed.
     */
    this.onMessage(CLIENT_MESSAGE.chat, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = chatIntentSchema.safeParse(payload);
      if (!parsed.success) {
        this.#refuse(client, 'chat', 'too-long');
        return;
      }
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      const now = Date.now();
      const verdict = reviewText(chat, parsed.data.text, now);
      if (!verdict.ok) {
        this.#refuse(client, 'chat', verdict.code);
        return;
      }
      this.#chat.set(client.sessionId, noteText(chat, verdict.text, now));
      const line: ChatLine = { id: this.#nextLineId++, by: client.sessionId, text: verdict.text };
      this.#deliver('text', client.sessionId, SERVER_MESSAGE.chat, line);
    });

    /*
     * A voice note, in two kinds of message: a head saying what is coming,
     * then the pieces. The transport closes any frame over 4 KB, so a clip
     * has to come up in chunks; it goes down whole. Nothing of it is kept
     * once it has been sent on.
     */
    this.onMessage(CLIENT_MESSAGE.voiceStart, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = voiceStartIntentSchema.safeParse(payload);
      if (!parsed.success) {
        this.#refuse(client, 'voice', 'failed');
        return;
      }
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      const step = startClip(chat, parsed.data, Date.now());
      if (!step.ok) {
        this.#refuse(client, 'voice', step.code);
        return;
      }
      this.#chat.set(client.sessionId, step.state);
    });

    this.onMessage(CLIENT_MESSAGE.voiceChunk, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      const parsed = voiceChunkIntentSchema.safeParse(payload);
      if (!parsed.success) {
        // A piece that is not a piece spoils the clip it claimed to be part of.
        this.#chat.set(client.sessionId, { ...chat, clip: undefined });
        this.#refuse(client, 'voice', 'failed');
        return;
      }
      const step = addChunk(chat, parsed.data, Date.now());
      this.#chat.set(client.sessionId, step.state);
      if (!step.ok) {
        this.#refuse(client, 'voice', step.code);
        return;
      }
      if (step.done === null) return;
      const note: VoiceNote = {
        id: this.#nextLineId++,
        by: client.sessionId,
        mime: step.done.mime,
        durationMs: step.done.durationMs,
        data: step.done.data,
      };
      this.#deliver('voice', client.sessionId, SERVER_MESSAGE.voice, note);
    });

    this.onMessage(CLIENT_MESSAGE.chatPrefs, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = chatPrefsIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      this.#chat.set(client.sessionId, {
        ...chat,
        hearText: parsed.data.text,
        hearVoice: parsed.data.voice,
      });
    });

    this.onMessage(CLIENT_MESSAGE.mute, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = muteIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const state = this.#socialOf(client.sessionId);
      if (state === undefined || parsed.data.about === client.sessionId) return;
      this.#social.set(
        client.sessionId,
        parsed.data.on ? mute(state, parsed.data.about) : unmute(state, parsed.data.about),
      );
    });

    /*
     * The gift. This is the money path, and it is worth reading slowly.
     *
     * What arrives: a session id and a gift id. No amount. The amount is
     * read out of the server's own table by `reviewGift`, checked against
     * the wallet this server holds, and moved by `carryGift`, which is
     * `transfer` from the simulation and therefore conserves coins. The
     * figure then goes out on the receipt so both players see the same
     * number — outbound only, as the server's own statement of what it did.
     */
    this.onMessage(CLIENT_MESSAGE.gift, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = giftIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      this.#handleGift(client, parsed.data.to, parsed.data.giftId);
    });

    /*
     * Buying a vehicle. The money path again, and the same shape as the
     * gift: what arrives is a name and a request id, never an amount. The
     * price comes out of the catalogue on this side, and the request id is
     * what makes a double tap cost one vehicle rather than two.
     */
    this.onMessage(CLIENT_MESSAGE.buyVehicle, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = buyVehicleIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      this.#handleBuyVehicle(client, parsed.data.kindId, parsed.data.requestId);
    });

    this.onMessage(CLIENT_MESSAGE.reach, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = reachIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const state = this.#socialOf(client.sessionId);
      const player = this.state.players.get(client.sessionId);
      if (state === undefined || !player) return;
      this.#social.set(client.sessionId, setReach(state, parsed.data.openTo));
      player.openTo = parsed.data.openTo;
    });

    this.onMessage(CLIENT_MESSAGE.report, (client, payload: unknown) => {
      if (!this.#allow(client)) return;
      const parsed = reportIntentSchema.safeParse(payload);
      if (!parsed.success) return;
      const reporter = this.#socialOf(client.sessionId);
      if (reporter === undefined) return;
      const now = Date.now();
      const review = reviewReport(reporter, client.sessionId, parsed.data.about, now);
      if (!review.ok) {
        this.#refuse(client, 'report', review.code);
        return;
      }
      this.#social.set(client.sessionId, noteReport(reporter, parsed.data.about, now));
      this.#reports.push({
        at: now,
        by: client.sessionId,
        about: parsed.data.about,
        reasonId: parsed.data.reasonId,
        lines: this.#chat.get(parsed.data.about)?.recent ?? [],
      });
      if (this.#reports.length > MAX_REPORTS_KEPT) this.#reports.shift();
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

    /*
     * The purse is opened here, by the server, from the server's own number.
     * Nothing a joining client sends has any bearing on it: `joinOptions`
     * carries a name and a raccoon and that is all the schema allows.
     */
    const wallet = openWallet(normaliseUsername(client.sessionId), PURSE.start);
    this.#wallets.set(client.sessionId, wallet);
    this.#social.set(client.sessionId, freshSocial(Date.now()));
    this.#chat.set(client.sessionId, freshChat());
    player.coinsMinor = wallet.balanceMinor;
    player.openTo = 'anyone';

    this.state.players.set(client.sessionId, player);
    void this.#publishMetadata();
  }

  override async onLeave(client: Client, code?: number): Promise<void> {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    // A deliberate leave goes straight away. A dropped connection gets a
    // window to come back to the same raccoon, as the brief asks.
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
      locationId: HOME_LOCATION_ID,
      taken: [...new Set(taken)],
    });
  }

  #remove(sessionId: string): void {
    this.state.players.delete(sessionId);
    void this.#publishMetadata();
    this.#pending.delete(sessionId);
    this.#budgets.delete(sessionId);
    this.#lastAction.delete(sessionId);
    /*
     * The wallet goes with the session, because there is nowhere to keep it.
     * Stated plainly rather than hidden: until there are accounts, coins
     * given in a flat live as long as the flat does. The alternative — a
     * balance that looks saved and is not — is the lie this project's own
     * rules forbid.
     */
    this.#wallets.delete(sessionId);
    this.#social.delete(sessionId);
    this.#chat.delete(sessionId);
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

  /**
   * Send something one player said to everyone in this flat who should hear
   * it, one client at a time.
   *
   * `this.clients` is this room's own list, which is the whole of the
   * scoping: nobody in another flat is in it, so nothing said here can
   * reach them. Each listener is then asked `mayHear`, which is where a
   * mute and a player's own switches are honoured.
   */
  #deliver(kind: Carried, fromId: string, type: string, payload: unknown): void {
    const speakerSocial = this.#social.get(fromId);
    const speakerChat = this.#chat.get(fromId);
    if (speakerSocial === undefined || speakerChat === undefined) return;
    const speaker = { id: fromId, social: speakerSocial, chat: speakerChat };
    for (const client of this.clients) {
      const social = this.#social.get(client.sessionId);
      const chat = this.#chat.get(client.sessionId);
      if (social === undefined || chat === undefined) continue;
      if (mayHear(kind, speaker, { id: client.sessionId, social, chat })) {
        client.send(type, payload);
      }
    }
  }

  /** True when this client is inside its message allowance. */
  #allow(client: Client): boolean {
    const verdict = spend(this.#budgets.get(client.sessionId), Date.now());
    this.#budgets.set(client.sessionId, verdict.budget);
    // 4290: our own "too many messages". The client shows a friendly line.
    if (verdict.kick) client.leave(4290);
    return verdict.allowed;
  }

  /** True when this player's action is off cooldown; stamps it when it is. */
  #offCooldown(sessionId: string, action: ActionKind): boolean {
    const now = Date.now();
    const last = this.#lastAction.get(sessionId);
    if (!offCooldown(last, action, now)) return false;
    this.#lastAction.set(sessionId, { ...last, [action]: now });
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

  /** This player's social standing, or undefined once they have gone. */
  #socialOf(sessionId: string): SocialState | undefined {
    return this.#social.get(sessionId);
  }

  /** Tell one client, and only that client, that an intent was turned down. */
  #refuse(
    client: Client,
    of: 'say' | 'gift' | 'report' | 'chat' | 'voice',
    code: SocialRefusal,
  ): void {
    client.send(SERVER_MESSAGE.socialRefused, { of, code });
  }

  /**
   * Carry one gift, or say why not.
   *
   * Split out of the handler so the order reads as the rules do: look, move,
   * write down, tell everyone. The amount is never in scope until the review
   * has handed one back.
   */
  #handleGift(client: Client, toId: string, giftId: GiftId): void {
    const fromId = client.sessionId;
    const giver = this.state.players.get(fromId);
    const taker = this.state.players.get(toId);
    const fromSocial = this.#socialOf(fromId);
    const fromWallet = this.#wallets.get(fromId);
    const toWallet = this.#wallets.get(toId);
    if (!giver || fromSocial === undefined || fromWallet === undefined) return;
    if (!taker || toWallet === undefined) {
      this.#refuse(client, 'gift', 'gone');
      return;
    }

    const now = Date.now();
    const verdict = reviewGift({
      giftId,
      fromId,
      toId,
      from: fromSocial,
      to: this.#socialOf(toId),
      wallet: fromWallet,
      apartMetres: Math.hypot(giver.x - taker.x, giver.z - taker.z),
      now,
    });
    if (!verdict.ok) {
      this.#refuse(client, 'gift', verdict.code);
      return;
    }

    const moved = carryGift(verdict.gift, fromWallet, toWallet, now);
    if (!moved.ok) {
      this.#refuse(client, 'gift', moved.code);
      return;
    }

    this.#wallets.set(fromId, moved.from);
    this.#wallets.set(toId, moved.to);
    this.#social.set(fromId, noteGift(fromSocial, toId, moved.amountMinor, now));
    giver.coinsMinor = moved.from.balanceMinor;
    taker.coinsMinor = moved.to.balanceMinor;

    this.#emit([
      {
        kind: 'gift',
        from: fromId,
        to: toId,
        giftId,
        amountMinor: moved.amountMinor,
        fromBalanceMinor: moved.from.balanceMinor,
        toBalanceMinor: moved.to.balanceMinor,
      },
    ]);
  }

  /**
   * Buy one vehicle, with the price read here and nowhere else.
   *
   * `buyVehicle` is pure: it is handed this session's wallet and garage and
   * returns both, or a refusal with a sentence in it. Nothing is written
   * until it says yes, so a refused purchase leaves the player exactly as
   * they were — and a repeat of the same request id returns the first
   * result without touching the wallet.
   */
  #handleBuyVehicle(client: Client, kindId: string, requestId: string): void {
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const garage = this.#garages.get(sessionId) ?? EMPTY_GARAGE;

    const done = buyVehicle(
      { wallet, inventory: emptyInventory() },
      garage,
      kindId,
      this.#walletClock(),
      requestId,
    );
    if (!done.ok) {
      const refused: VehicleRefusedMessage = {
        requestId,
        kindId,
        reason: done.reason,
        shortByMinor: done.shortByMinor,
      };
      client.send(SERVER_MESSAGE.vehicleRefused, refused);
      return;
    }

    this.#wallets.set(sessionId, done.holdings.wallet);
    this.#garages.set(sessionId, done.garage);
    player.coinsMinor = done.holdings.wallet.balanceMinor;

    const bought: VehicleBoughtMessage = {
      requestId,
      vehicleId: done.vehicle.id,
      kindId: done.vehicle.kindId,
      colour: done.vehicle.colour,
      paidMinor: done.paidMinor,
      leftMinor: done.leftMinor,
    };
    client.send(SERVER_MESSAGE.vehicleBought, bought);
  }

  /**
   * The sim clock, for a ledger line.
   *
   * The room has no day of its own yet — the day and the hour belong to the
   * client's world clock — so a purchase is stamped with day zero and the
   * minute the server is on. Stated rather than hidden: when the server
   * owns the calendar, this is the one place to change.
   */
  #walletClock(): WalletClock {
    const now = new Date();
    return { day: 0, minuteOfDay: now.getUTCHours() * 60 + now.getUTCMinutes() };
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
