/**
 * One house, one Colyseus room.
 *
 * The server owns every position. A client sends intents and nothing else;
 * every message is validated with zod before it reaches the simulation, and
 * movement is re-run through the same deterministic step the client predicted
 * with, so a hand-written client gains nothing.
 */

import { CloseCode, Room, matchMaker, type Client } from '@colyseus/core';
import type { z } from 'zod';
import {
  COMEDY_BITS,
  FLAT_3B,
  HOLDS,
  INTERACT,
  LIVE_VOICE,
  MOVEMENT,
  MULTIPLAYER,
  PURSE,
  type BitDef,
} from '@roomate/content';
import {
  EMPTY_GARAGE,
  buildObstacles,
  buyVehicle,
  calendarAt,
  emptyInventory,
  normaliseUsername,
  openCalendar,
  openWallet,
  seedFromString,
  stepMovement,
  isWalkable,
  interactSpot,
  interactionsForKind,
  restCapacity,
  wholeMinute,
  type Calendar,
  type Garage,
  type CounterReceipt,
  type HotelStay,
  type NightTicket,
  type Obstacles,
  type SimClock,
  type Holdings,
  type Answered,
  type ComedyDesk,
  type FlatHold,
  answerComedy,
  applyToHold,
  createFlatHold,
  fitBought,
  flatFacts,
  holdScene,
  openComedyDesk,
  playerLeft,
  playerUsed,
  isMealReceipt,
  settleAnswered,
  stepFlatHold,
  tickComedyDesk,
  type Wallet,
  type WalletClock,
} from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  HOLD_MESSAGE,
  NET,
  PRESENCE_MESSAGE,
  claimIntentSchema,
  releaseIntentSchema,
  type ClaimIntent,
  type ClaimResult,
  type HoldEnded,
  SERVER_MESSAGE,
  coinSendIntentSchema,
  poseIntentSchema,
  presenceJoinSchema,
  reachSchema,
  type CoinRefusal,
  type CoinResult,
  type Pose,
  type PresenceJoin,
  buyVehicleIntentSchema,
  buyTicketIntentSchema,
  orderAtCounterIntentSchema,
  enterVenueIntentSchema,
  orderDrinkIntentSchema,
  stayCheckInIntentSchema,
  barOrderIntentSchema,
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
  liveMicIntentSchema,
  rtcSignalIntentSchema,
  dmIntentSchema,
  dmReadIntentSchema,
  dmTypingIntentSchema,
  groupAnswerIntentSchema,
  groupCreateIntentSchema,
  groupInviteIntentSchema,
  groupLeaveIntentSchema,
  groupSendIntentSchema,
  comedyChoiceIntentSchema,
  type GroupInvited,
  type GroupMessage,
  type Dm,
  type DmAck,
  type IceServers,
  type RtcSignal,
  type ChatLine,
  type VoiceNote,
  isUsableRoomCode,
  moveIntentSchema,
  pingIntentSchema,
  roomCodeSchema,
  characterIdSchema,
  type InteractVerb,
  type SimEvent,
  type GiftId,
  type SocialRefusal,
  type VehicleBoughtMessage,
  type VehicleRefusedMessage,
  type EnterVenueIntent,
  type OrderDrinkIntent,
  type StayCheckInIntent,
  type BarOrderIntent,
} from '@roomate/shared';
import { HoldState, HouseState, PlayerState } from './schema.js';
import {
  NO_HOLDS,
  claimHold,
  holderDropped,
  holderReturned,
  releaseHolds,
  sweepHolds,
  type Holdable,
  type Holds,
} from './holds.js';
import {
  answer as answerGroup,
  createGroup,
  inviteTo,
  leave as leaveGroup,
  viewOf,
  type Group,
  type Groups,
} from './groups.js';
import { SIGNAL_LIMIT, offCooldown, spend, type ActionKind, type Budget } from './budget.js';
import { claim } from './reservations.js';
import { serveOrder } from './counterOrders.js';
import { sellTicket } from './nightTickets.js';
import { atTheBar, atTheDoor } from './nightOut.js';
import { barServe, deskCheckIn } from './hotelDesk.js';
import {
  acceptPose,
  crossesAny,
  type Bounds,
  type HeldPose,
  type PoseLimits,
} from './pose.js';
import { CoinDesk, reviewCoinSend, supabaseLinkFrom } from './coin.js';
import {
  carryGift,
  eitherMuted,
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
  carriesBlocked,
  carriesContact,
  mayMarkTyping,
  noteDm,
  noteText,
  reviewDm,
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

/** Coin answers remembered per room, for a repeated request id. */
const MAX_COIN_ANSWERS = 200;

/**
 * The ICE servers handed to each client for live voice.
 *
 * Public STUN always, which gets most players connected. Players behind a
 * strict network (some mobile carriers, offices) need a TURN relay as well,
 * and that is an account with a secret: `TURN_URL`, `TURN_USERNAME` and
 * `TURN_CREDENTIAL` in the server's environment, empty until the founder
 * sets one up. Without them those players simply hear nobody live — voice
 * notes and typed lines still reach them.
 */
function iceServers(): IceServers {
  const servers: IceServers['servers'] = [{ urls: [...LIVE_VOICE.stunUrls] }];
  const url = process.env['TURN_URL'] ?? '';
  if (url !== '') {
    servers.push({
      urls: [url],
      username: process.env['TURN_USERNAME'] ?? '',
      credential: process.env['TURN_CREDENTIAL'] ?? '',
    });
  }
  return { servers };
}

/**
 * The hard ceiling on messages from one connection in one second.
 *
 * The allowance in `budget.ts` is the rule a player meets: past it a message
 * is dropped, and only a client that keeps at it is shown the door. This is
 * the backstop under it, enforced by the transport before any handler runs:
 * several times what the game can send at its busiest, so nobody playing
 * ever reaches it, and a script that does is disconnected at once.
 */
const HARD_MESSAGES_PER_SECOND = 240;

/** What the gate does with a payload that is not the shape it should be. */
type Invalid = (client: Client) => void;

/** The only place there is in Stage 0: Flat 3B. */
const HOME_LOCATION_ID = 'flat-3b';

/**
 * One key for the two players of a call, whichever of them is asking.
 *
 * Sorted, so the offer cooldown and the call list hold one entry per pair
 * rather than one per direction. A session id cannot contain a bar.
 */
function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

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
  override maxClients: number = NET.maxPlayers;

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
  /** The flat's walls alone, doorways open: what a reported pose may not pass through. */
  readonly #walls: Obstacles = buildObstacles({ ...FLAT_3B, objects: [] });
  /** Every message name this room answers, each wired through `#gate`. */
  readonly #wired = new Set<string>();
  /** Who holds which seat, bed or appliance. Mirrored into `state.holds`. */
  #holds: Holds = NO_HOLDS;
  /** When each session last asked for a new hold, for the cooldown. */
  readonly #lastClaim = new Map<string, number>();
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
  /**
   * Tickets for nights out, one list per session, beside the wallets that
   * paid for them. The price and the night are resolved in `nightTickets.ts`.
   */
  readonly #tickets = new Map<string, readonly NightTicket[]>();
  /** Till receipts per session, so a repeat tap at a counter buys nothing twice. */
  readonly #receipts = new Map<string, readonly CounterReceipt[]>();
  /** `venue:night` keys each session has been let in on: the door charges once a night. */
  readonly #admissions = new Map<string, readonly string[]>();
  /** Door and bar answers already given, by session and request id: a repeat moves nothing. */
  readonly #nightAnswers = new Map<string, Map<string, { name: string; payload: unknown }>>();
  /**
   * Hotel stays, one list per session, and the bar orders already served,
   * beside the wallets that paid. Priced and decided in `hotelDesk.ts`.
   */
  readonly #stays = new Map<string, readonly HotelStay[]>();
  readonly #barServed = new Map<string, readonly string[]>();
  /**
   * The room's sim calendar, opened on move-in day when the room opens.
   * Everything the server judges by date reads it: the box office and the
   * ledger. The room publishes it in `state.calendar`.
   */
  readonly #calendar: Calendar = openCalendar(Date.now());
  readonly #social = new Map<string, SocialState>();
  /**
   * The flat's comedy: its director, memory and clip log, and the flat it
   * reads (`packages/sim/src/comedy/desk.ts`, `hold.ts`). Opened with the
   * room's code as its seed, so the same flat plays the same bits. Shared
   * places have none.
   */
  #comedy: ComedyDesk | null = null;
  #hold: FlatHold | null = null;
  #holdClock: SimClock | null = null;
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
  /** The phone's group chats in this room. See `groups.ts`. */
  #groups: Groups = new Map();
  #nextGroupId = 1;
  readonly #lastAction = new Map<string, Partial<Record<ActionKind, number>>>();
  #nextSpawn = 0;
  /** Set once the code is validated in `onCreate`; null before that. */
  #code: string | null = null;
  /**
   * The pose each shell player last reported, as the server accepted it.
   * A player in here is moved by their pose, not by the tick: `pose.ts`.
   */
  readonly #poses = new Map<string, HeldPose>();
  /** Which Supabase profile each session really is, once Supabase has said. */
  readonly #profiles = new Map<string, string>();
  /** When each session last sent Coin, for the cooldown. */
  readonly #lastCoin = new Map<string, number>();
  /** Answers already given, by request id, so a double tap sends once. */
  readonly #coinAnswers = new Map<string, CoinResult>();
  readonly #coin = this.coinDesk();
  /** The countdown to closing a flat nobody is in. */
  #emptyTimer: { clear: () => void } | null = null;
  /** Signalling spends its own allowance, so a call never reads as a flood. */
  readonly #signalBudgets = new Map<string, Budget>();
  /** Pairs with live voice signalling open, by `pairKey`. Watched by `#dropFarCalls`. */
  readonly #calls = new Set<string>();
  /** When each pair's last offer was carried, for the offer cooldown. */
  readonly #lastOffer = new Map<string, number>();
  /** When each session last moved their microphone switch. */
  readonly #lastMic = new Map<string, number>();

  override async onCreate(options: unknown): Promise<void> {
    const code = await this.admit(options);
    this.state.code = code;
    this.#code = code;
    if (this.isFlat) {
      this.#comedy = openComedyDesk(seedFromString(code));
      const opened = this.#today();
      this.#hold = createFlatHold(opened.day);
      this.#holdClock = opened;
      /*
       * A flat outlives a moment with nobody in it. The host who pops out to
       * the shop comes back to the same code, and the friend who opens the
       * invite a minute later still finds the door: `#armEmptyGrace`.
       */
      this.autoDispose = false;
      this.#armEmptyGrace();
    }
    await this.#publishMetadata();

    // Patch at the tick rate: a patch between ticks carries nothing new, and
    // the client's interpolation is built around one snapshot per tick.
    this.setPatchRate(TICK_MS);
    this.maxMessagesPerSecond = HARD_MESSAGES_PER_SECOND;

    this.#on(CLIENT_MESSAGE.move, moveIntentSchema, (client, data) => {
      /*
       * A move intent is stepped through the flat's own obstacles, so it
       * means nothing in a shared place: the walls it would be checked
       * against are not the walls that are there. In a place a raccoon
       * moves only by the pose its own client reports, which `acceptPose`
       * holds to a speed and the place's edges (finding 15).
       */
      if (!this.isFlat) return;
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      // Ignore anything older than what we have already applied, so a
      // reordered packet cannot rewind a raccoon.
      if (data.seq <= player.lastSeq) return;
      // One input is kept per tick: a client that sends faster than the tick
      // rate gets no extra ground, which is the point.
      this.#pending.set(client.sessionId, data);
    });

    this.#on(CLIENT_MESSAGE.interact, interactIntentSchema, (client, data) => {
      if (!this.#offCooldown(client.sessionId, 'interact')) return;
      this.#handleInteract(client.sessionId, data.objectId, data.verb);
    });

    this.#on(CLIENT_MESSAGE.emote, emoteIntentSchema, (client, data) => {
      if (!this.state.players.has(client.sessionId)) return;
      // An emote reaches every client, so it is cooled down harder than the
      // message allowance alone: four players cannot be made to flicker.
      if (!this.#offCooldown(client.sessionId, 'emote')) return;
      this.#emit([{ kind: 'emote', by: client.sessionId, mark: data.mark }]);
    });

    this.#on(CLIENT_MESSAGE.say, sayIntentSchema, (client, data) => {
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
        { kind: 'say', by: client.sessionId, phraseId: data.phraseId },
      ]);
    });

    /*
     * A typed line. zod has refused anything past the wire's edges; the
     * review tidies it, checks it for contact details and the word list,
     * and then for the rate. What goes out is the tidied line the server
     * judged — the sender's own bubble included — never what was typed.
     */
    this.#on(
      CLIENT_MESSAGE.chat,
      chatIntentSchema,
      (client, data) => {
        const chat = this.#chat.get(client.sessionId);
        if (chat === undefined) return;
        const now = Date.now();
        const verdict = reviewText(chat, data.text, now);
        if (!verdict.ok) {
          this.#refuse(client, 'chat', verdict.code);
          return;
        }
        this.#chat.set(client.sessionId, noteText(chat, verdict.text, now));
        const line: ChatLine = { id: this.#nextLineId++, by: client.sessionId, text: verdict.text };
        this.#deliver('text', client.sessionId, SERVER_MESSAGE.chat, line);
      },
      {
        invalid: (client) => {
          this.#refuse(client, 'chat', 'too-long');
        },
      },
    );

    /*
     * A voice note, in two kinds of message: a head saying what is coming,
     * then the pieces. The transport closes any frame over 4 KB, so a clip
     * has to come up in chunks; it goes down whole. Nothing of it is kept
     * once it has been sent on.
     */
    this.#on(
      CLIENT_MESSAGE.voiceStart,
      voiceStartIntentSchema,
      (client, data) => {
        const chat = this.#chat.get(client.sessionId);
        if (chat === undefined) return;
        const step = startClip(chat, data, Date.now());
        if (!step.ok) {
          this.#refuse(client, 'voice', step.code);
          return;
        }
        this.#chat.set(client.sessionId, step.state);
      },
      {
        invalid: (client) => {
          this.#refuse(client, 'voice', 'failed');
        },
      },
    );

    this.#on(
      CLIENT_MESSAGE.voiceChunk,
      voiceChunkIntentSchema,
      (client, data) => {
        const chat = this.#chat.get(client.sessionId);
        if (chat === undefined) return;
        const step = addChunk(chat, data, Date.now());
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
      },
      {
        invalid: (client) => {
          // A piece that is not a piece spoils the clip it claimed to be part of.
          const chat = this.#chat.get(client.sessionId);
          if (chat === undefined) return;
          this.#chat.set(client.sessionId, { ...chat, clip: undefined });
          this.#refuse(client, 'voice', 'failed');
        },
      },
    );

    this.#on(CLIENT_MESSAGE.chatPrefs, chatPrefsIntentSchema, (client, data) => {
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      this.#chat.set(client.sessionId, {
        ...chat,
        hearText: data.text,
        hearVoice: data.voice,
        hearLive: data.live,
      });
      /*
       * The ICE servers go back in answer to the first settings push rather
       * than on join: a message sent from `onJoin` lands before the client
       * has registered its handlers, and is lost with a warning.
       */
      client.send(SERVER_MESSAGE.iceServers, iceServers());
      // Switching live voice off switches the microphone off with it.
      const player = this.state.players.get(client.sessionId);
      if (player && !data.live) player.liveMic = false;
    });

    /*
     * Live voice. The microphone switch is mirrored on the player's state so
     * every client can draw the speaking ring. A player who has live voice
     * switched off cannot switch the microphone on, and the switch has a
     * cooldown of its own: it is a patch to everybody in the place, so
     * flicking it is a way to cost sixteen phones work (finding 3).
     */
    this.#on(CLIENT_MESSAGE.liveMic, liveMicIntentSchema, (client, data) => {
      const player = this.state.players.get(client.sessionId);
      const chat = this.#chat.get(client.sessionId);
      if (!player || chat === undefined) return;
      const wanted = data.on && chat.hearLive;
      if (wanted === player.liveMic) return;
      const now = Date.now();
      const last = this.#lastMic.get(client.sessionId);
      if (last !== undefined && now - last < LIVE_VOICE.micCooldownMs) return;
      this.#lastMic.set(client.sessionId, now);
      player.liveMic = wanted;
    });

    /*
     * The signalling for a live voice call: relayed to one named player in
     * this place, and only if neither has muted the other, both have live
     * voice on, and the two of them are near enough to hear each other.
     * The sound goes peer to peer and never passes through here.
     *
     * The distance is the gate a public place needs (finding 2). Without it
     * a rewritten client on a sixteen-player street could offer a call to
     * everybody in it, however far away, and read an address out of every
     * answer. With it, signalling only ever reaches somebody standing close
     * enough to be heard, and `#dropFarCalls` hangs a call up when the two
     * walk apart.
     *
     * Signalling is counted on its own allowance: see `#allowSignal`.
     */
    this.#onSignal(CLIENT_MESSAGE.rtcSignal, rtcSignalIntentSchema, (client, data) => {
      const to = this.clients.find((other) => other.sessionId === data.to);
      if (to === undefined || to.sessionId === client.sessionId) return;
      if (!this.#mayReach('live', client.sessionId, to.sessionId)) return;
      if (this.#apartMetres(client.sessionId, to.sessionId) > LIVE_VOICE.callMetres) return;
      const pair = pairKey(client.sessionId, to.sessionId);
      if (data.kind === 'offer') {
        // One offer per pair per cooldown: each one rebuilds a peer
        // connection at the other end, so a flood of them is work a
        // stranger can make somebody else's phone do (finding 3).
        const now = Date.now();
        const last = this.#lastOffer.get(pair);
        if (last !== undefined && now - last < LIVE_VOICE.offerCooldownMs) return;
        this.#lastOffer.set(pair, now);
      }
      const signal: RtcSignal = {
        from: client.sessionId,
        kind: data.kind,
        data: data.data,
      };
      if (data.kind === 'bye') this.#calls.delete(pair);
      else this.#calls.add(pair);
      to.send(SERVER_MESSAGE.rtcSignal, signal);
    });

    /*
     * The phone: a message to one player in this flat. Judged by the same
     * floor as a typed line, carried only if the other side may hear from
     * the sender, and only to a connection that is really there — so the
     * acknowledgement the sender's phone turns into "delivered" is the
     * truth. A refusal goes back to the sender alone, as a code.
     */
    this.#on(CLIENT_MESSAGE.dm, dmIntentSchema, (client, data) => {
      const { to: toId, text, ref } = data;
      const refuse = (code: Extract<DmAck, { ok: false }>['code']): void => {
        const ack: DmAck = { ok: false, ref, code };
        client.send(SERVER_MESSAGE.dmAck, ack);
      };
      if (toId === client.sessionId) {
        refuse('self');
        return;
      }
      const to = this.clients.find((other) => other.sessionId === toId);
      if (to === undefined || this.state.players.get(toId)?.connected !== true) {
        refuse('gone');
        return;
      }
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      const now = Date.now();
      const verdict = reviewDm(chat, text, now);
      if (!verdict.ok) {
        refuse(verdict.code);
        return;
      }
      if (!this.#mayReach('dm', client.sessionId, toId)) {
        refuse('closed');
        return;
      }
      this.#chat.set(client.sessionId, noteDm(chat, verdict.text, now));
      const message: Dm = {
        id: `d${String(this.#nextLineId++)}`,
        from: client.sessionId,
        text: verdict.text,
      };
      to.send(SERVER_MESSAGE.dm, message);
      const ack: DmAck = { ok: true, ref, id: message.id, text: verdict.text };
      client.send(SERVER_MESSAGE.dmAck, ack);
    });

    /* A read mark and a typing mark: relayed as they are, to one player who may hear. */
    this.#onSignal(CLIENT_MESSAGE.dmRead, dmReadIntentSchema, (client, data) => {
      if (data.to === client.sessionId) return;
      const to = this.clients.find((other) => other.sessionId === data.to);
      if (to === undefined || !this.#mayReach('dm', client.sessionId, to.sessionId)) return;
      to.send(SERVER_MESSAGE.dmRead, { by: client.sessionId, upTo: data.upTo });
    });

    /*
     * Counted on the signalling allowance like the read mark. It used to be
     * counted on nothing at all: the typing cooldown stopped it being
     * carried, but every one was still parsed, so it was the one message a
     * client could send without limit.
     */
    this.#onSignal(CLIENT_MESSAGE.dmTyping, dmTypingIntentSchema, (client, data) => {
      if (data.to === client.sessionId) return;
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      const now = Date.now();
      if (!mayMarkTyping(chat, now)) return;
      this.#chat.set(client.sessionId, { ...chat, typingAt: now });
      const to = this.clients.find((other) => other.sessionId === data.to);
      if (to === undefined || !this.#mayReach('dm', client.sessionId, to.sessionId)) return;
      to.send(SERVER_MESSAGE.dmTyping, { by: client.sessionId });
    });

    /*
     * Phone groups. A group holds only people in this room; only members
     * invite, only the invited join, and a message goes to every other
     * member who may hear from the sender — judged by the same floor as a
     * direct message.
     */
    this.#on(CLIENT_MESSAGE.groupCreate, groupCreateIntentSchema, (client, data) => {
      const { ref, name, invite } = data;
      const reachable = invite.filter(
        (to) => this.#isHere(to) && this.#mayReach('dm', client.sessionId, to),
      );
      const step = createGroup(
        this.#groups,
        `g${String(this.#nextGroupId++)}`,
        name,
        client.sessionId,
        reachable,
      );
      if (!step.ok) {
        client.send(SERVER_MESSAGE.groupAck, { ok: false, ref, code: step.code });
        return;
      }
      if (carriesBlocked(step.group.name) || carriesContact(step.group.name)) {
        client.send(SERVER_MESSAGE.groupAck, { ok: false, ref, code: 'unkind' });
        return;
      }
      this.#groups = step.groups;
      client.send(SERVER_MESSAGE.groupView, viewOf(step.group, ref));
      for (const to of step.group.invited) this.#sendInvite(step.group, client.sessionId, to);
    });

    this.#on(CLIENT_MESSAGE.groupInvite, groupInviteIntentSchema, (client, data) => {
      const { group: id, to } = data;
      if (!this.#isHere(to) || !this.#mayReach('dm', client.sessionId, to)) return;
      const step = inviteTo(this.#groups, id, client.sessionId, to);
      if (!step.ok) return;
      this.#groups = step.groups;
      this.#tellMembers(step.group);
      this.#sendInvite(step.group, client.sessionId, to);
    });

    this.#on(CLIENT_MESSAGE.groupAnswer, groupAnswerIntentSchema, (client, data) => {
      const step = answerGroup(this.#groups, data.group, client.sessionId, data.join);
      if (!step.ok) return;
      this.#groups = step.groups;
      this.#tellMembers(step.group);
      if (!data.join) client.send(SERVER_MESSAGE.groupGone, { id: step.group.id });
    });

    this.#on(CLIENT_MESSAGE.groupLeave, groupLeaveIntentSchema, (client, data) => {
      this.#leaveGroups(client.sessionId, data.group);
      client.send(SERVER_MESSAGE.groupGone, { id: data.group });
    });

    this.#on(CLIENT_MESSAGE.groupSend, groupSendIntentSchema, (client, data) => {
      const { group: id, text, ref } = data;
      const group = this.#groups.get(id);
      if (group === undefined || !group.members.includes(client.sessionId)) {
        client.send(SERVER_MESSAGE.groupAck, { ok: false, ref, code: 'gone' });
        return;
      }
      const chat = this.#chat.get(client.sessionId);
      if (chat === undefined) return;
      const now = Date.now();
      const verdict = reviewDm(chat, text, now);
      if (!verdict.ok) {
        client.send(SERVER_MESSAGE.groupAck, { ok: false, ref, code: verdict.code });
        return;
      }
      this.#chat.set(client.sessionId, noteDm(chat, verdict.text, now));
      const message: GroupMessage = {
        group: id,
        id: `d${String(this.#nextLineId++)}`,
        from: client.sessionId,
        text: verdict.text,
      };
      for (const other of this.clients) {
        if (other.sessionId === client.sessionId || !group.members.includes(other.sessionId))
          continue;
        if (!this.#mayReach('dm', client.sessionId, other.sessionId)) continue;
        other.send(SERVER_MESSAGE.groupMessage, message);
      }
      client.send(SERVER_MESSAGE.groupAck, { ok: true, ref, id: message.id, text: verdict.text });
    });

    this.#on(CLIENT_MESSAGE.mute, muteIntentSchema, (client, data) => {
      const state = this.#socialOf(client.sessionId);
      if (state === undefined || data.about === client.sessionId) return;
      this.#social.set(
        client.sessionId,
        data.on ? mute(state, data.about) : unmute(state, data.about),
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
    this.#on(CLIENT_MESSAGE.gift, giftIntentSchema, (client, data) => {
      this.#handleGift(client, data.to, data.giftId);
    });

    /*
     * Buying a vehicle. The money path again, and the same shape as the
     * gift: what arrives is a name and a request id, never an amount. The
     * price comes out of the catalogue on this side, and the request id is
     * what makes a double tap cost one vehicle rather than two.
     */
    this.#on(CLIENT_MESSAGE.buyVehicle, buyVehicleIntentSchema, (client, data) => {
      this.#handleBuyVehicle(client, data.kindId, data.requestId);
    });

    /*
     * Buying a ticket for a night out. A night's id and a request id, never
     * a price: the night is rebuilt and priced on this side.
     */
    this.#on(CLIENT_MESSAGE.buyTicket, buyTicketIntentSchema, (client, data) => {
      this.#handleBuyTicket(client, data.eventId, data.requestId);
    });

    /*
     * An order at a brand's counter. Brand, line, count and request id,
     * never a price: the menu is read on this side (`counterOrders.ts`).
     */
    this.#on(CLIENT_MESSAGE.orderAtCounter, orderAtCounterIntentSchema, (client, data) => {
      this.#handleOrderAtCounter(client, data);
    });
    /* At a venue's door and its bar: names and a request id, never a price. */
    this.#on(CLIENT_MESSAGE.enterVenue, enterVenueIntentSchema, (client, data) => {
      this.#handleEnterVenue(client, data);
    });
    this.#on(CLIENT_MESSAGE.orderDrink, orderDrinkIntentSchema, (client, data) => {
      this.#handleOrderDrink(client, data);
    });
    /**
     * A hotel desk and its bar: a hotel, a room type or an item, and a
     * request id. Priced, roomed and charged on this side (`hotelDesk.ts`).
     */
    this.#on(CLIENT_MESSAGE.stayCheckIn, stayCheckInIntentSchema, (client, data) => {
      this.#handleCheckIn(client, data);
    });
    this.#on(CLIENT_MESSAGE.barOrder, barOrderIntentSchema, (client, data) => {
      this.#handleBarOrder(client, data);
    });

    this.#on(CLIENT_MESSAGE.reach, reachIntentSchema, (client, data) => {
      const state = this.#socialOf(client.sessionId);
      const player = this.state.players.get(client.sessionId);
      if (state === undefined || !player) return;
      this.#social.set(client.sessionId, setReach(state, data.openTo));
      player.openTo = data.openTo;
    });

    this.#on(CLIENT_MESSAGE.report, reportIntentSchema, (client, data) => {
      const reporter = this.#socialOf(client.sessionId);
      if (reporter === undefined) return;
      const now = Date.now();
      const review = reviewReport(reporter, client.sessionId, data.about, now);
      if (!review.ok) {
        this.#refuse(client, 'report', review.code);
        return;
      }
      this.#social.set(client.sessionId, noteReport(reporter, data.about, now));
      this.#reports.push({
        at: now,
        by: client.sessionId,
        about: data.about,
        reasonId: data.reasonId,
        lines: this.#chat.get(data.about)?.recent ?? [],
      });
      if (this.#reports.length > MAX_REPORTS_KEPT) this.#reports.shift();
    });

    /*
     * An answer to a comedy bit: a run id and one of the ten answers, never
     * a result. The desk checks the run is live, that this player is its
     * chooser and that the bit offers it; anything else changes nothing.
     */
    this.#on(CLIENT_MESSAGE.comedyChoice, comedyChoiceIntentSchema, (client, data) => {
      if (this.#comedy === null) return;
      const now = wholeMinute(this.#today());
      const done = answerComedy(
        this.#comedy,
        client.sessionId,
        data,
        { day: now.day, minute: now.minuteOfDay },
        this.comedyBits(),
      );
      if (!done.ok) return;
      this.#comedy = done.desk;
      this.#playAnswered(done.answered);
    });

    this.#on(CLIENT_MESSAGE.ping, pingIntentSchema, (client, data) => {
      // Echo the client's own clock reading: the client measures the round
      // trip, so the two clocks never have to agree.
      client.send(SERVER_MESSAGE.pong, { t: data.t });
    });

    this.#wirePresence();
    this.#wireHolds();
    this.#publishCalendar();

    this.setSimulationInterval(() => {
      this.#tick(TICK_MS / 1000);
    }, TICK_MS);
  }

  /**
   * The one way a message from a client reaches this room.
   *
   * Every handler is wired through here and nowhere else, so three things
   * are true of every message by construction rather than by remembering:
   * it is counted against the sender's allowance before anything else is
   * done with it, it is parsed by its zod schema, and the handler is only
   * ever handed the parsed value, never what was sent. The frame itself was
   * already held to 4 KB by the transport, and to `HARD_MESSAGES_PER_SECOND`.
   * `gate.test.ts` fails if a message is wired any other way.
   */
  #gate<S extends z.ZodType>(
    name: string,
    schema: S,
    allowed: (client: Client) => boolean,
    handle: (client: Client, data: z.output<S>) => void,
    invalid: Invalid | undefined,
  ): void {
    if (this.#wired.has(name)) throw new Error(`The message "${name}" is wired twice.`);
    this.#wired.add(name);
    this.onMessage(name, (client: Client, payload: unknown) => {
      if (!allowed(client)) return;
      const parsed = schema.safeParse(payload);
      if (!parsed.success) {
        invalid?.(client);
        return;
      }
      handle(client, parsed.data);
    });
  }

  /** A message counted on the ordinary allowance. */
  #on<S extends z.ZodType>(
    name: string,
    schema: S,
    handle: (client: Client, data: z.output<S>) => void,
    options: { readonly invalid?: Invalid } = {},
  ): void {
    this.#gate(name, schema, (client) => this.#allow(client), handle, options.invalid);
  }

  /** A message counted on the signalling allowance: see `#allowSignal`. */
  #onSignal<S extends z.ZodType>(
    name: string,
    schema: S,
    handle: (client: Client, data: z.output<S>) => void,
  ): void {
    this.#gate(name, schema, (client) => this.#allowSignal(client), handle, undefined);
  }

  /** The names this room answers. For the test that checks none is missing. */
  protected get wiredMessages(): ReadonlySet<string> {
    return this.#wired;
  }

  /**
   * Who may open this room, and under what name. A flat: a code this server
   * minted moments ago. `PlaceRoom` overrides it with a place id.
   */
  protected async admit(options: unknown): Promise<string> {
    // Only the room code is read here; everything else about a joiner is
    // validated in onJoin against presenceJoinSchema.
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

    return code;
  }

  /** True for a private flat; false for a shared place. */
  protected get isFlat(): boolean {
    return true;
  }

  /** What this room is, for its public card. */
  protected get locationId(): string {
    return HOME_LOCATION_ID;
  }

  /** Where a reported pose may be. The flat's own floor, with a margin. */
  protected poseBounds(): Bounds {
    const arena = this.#obstacles.arena;
    return {
      minX: arena.minX - 1,
      maxX: arena.maxX + 1,
      minZ: arena.minZ - 1,
      maxZ: arena.maxZ + 1,
    };
  }

  /** The Supabase link. A test hands in one with a fake fetch. */
  protected coinDesk(): CoinDesk {
    return new CoinDesk(supabaseLinkFrom(process.env));
  }

  /**
   * The fastest a reported pose may travel here, in metres a second. Nobody
   * drives in a flat, so a flat holds a pose to a run; a shared place keeps
   * the quickest vehicle's pace.
   */
  protected poseMaxSpeed(): number {
    return MOVEMENT.runSpeed * MULTIPLAYER.flatPoseHeadroom;
  }

  /**
   * Whether the straight line between two points passes through something
   * solid here. A flat: its walls, doorways open. Furniture is left out on
   * purpose, because a raccoon on the sofa is inside the sofa's box.
   * A shared place answers no: the server does not hold its walls.
   */
  protected poseBlocked(from: { x: number; z: number }, to: { x: number; z: number }): boolean {
    return crossesAny(from, to, this.#walls.boxes);
  }

  /** How long a dropped player keeps their place, in seconds. A seam for tests. */
  protected reconnectSeconds(): number {
    return MULTIPLAYER.reconnectSeconds;
  }

  #poseLimits(): PoseLimits {
    return {
      maxSpeed: this.poseMaxSpeed(),
      slack: MULTIPLAYER.poseSlackMetres,
      bounds: this.poseBounds(),
      blocked: (from, to) => this.poseBlocked(from, to),
      blockedResyncMs: MULTIPLAYER.poseBlockedResyncSeconds * 1000,
    };
  }

  /**
   * What the room knows about a thing a player wants to hold.
   *
   * A flat has its furniture's data, so the seats are counted and the
   * distance is checked here. null: no such thing. `not-that`: it is there
   * and cannot be used that way. `PlaceRoom` overrides this.
   */
  protected holdable(objectId: string, verb: ClaimIntent['verb']): Holdable | 'not-that' | null {
    const object = FLAT_3B.objects.find((candidate) => candidate.id === objectId);
    if (object === undefined) return null;
    const def = interactionsForKind(object.kind).find((candidate) => candidate.verb === verb);
    if (def === undefined && object.verbs?.some((allowed) => allowed === verb) !== true) {
      return 'not-that';
    }
    return {
      kind: 'known',
      capacity: def === undefined ? 1 : restCapacity(object, def.anim),
      near: [interactSpot(object), { x: object.x, z: object.z }],
    };
  }

  /** Using a shared thing: `holds.ts` decides, this answers and publishes. */
  #wireHolds(): void {
    this.#on(HOLD_MESSAGE.claim, claimIntentSchema, (client, data) => {
      this.#handleClaim(client, data);
    });
    this.#on(HOLD_MESSAGE.release, releaseIntentSchema, (client, data) => {
      if (!this.state.players.has(client.sessionId)) return;
      this.#setHolds(releaseHolds(this.#holds, client.sessionId, data.objectId).holds);
    });
  }

  #handleClaim(client: Client, intent: ClaimIntent): void {
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    if (!player) return;
    const refuse = (code: Extract<ClaimResult, { ok: false }>['code'], by?: string): void => {
      const result: ClaimResult = {
        ok: false,
        requestId: intent.requestId,
        objectId: intent.objectId,
        code,
        ...(by === undefined ? {} : { by }),
      };
      client.send(HOLD_MESSAGE.claimResult, result);
    };

    const holdable = this.holdable(intent.objectId, intent.verb);
    if (holdable === null) {
      refuse('unknown');
      return;
    }
    if (holdable === 'not-that') {
      refuse('not-that');
      return;
    }

    const now = Date.now();
    // Keeping a hold alive is not a new claim and is never cooled down.
    const keeping = [...this.#holds.values()].some(
      (hold) => hold.by === sessionId && hold.objectId === intent.objectId,
    );
    if (!keeping) {
      const last = this.#lastClaim.get(sessionId);
      if (last !== undefined && now - last < HOLDS.cooldownMs) {
        refuse('too-soon');
        return;
      }
      this.#lastClaim.set(sessionId, now);
    }

    const done = claimHold(
      this.#holds,
      {
        by: sessionId,
        objectId: intent.objectId,
        verb: intent.verb,
        seat: intent.seat,
        at: { x: player.x, z: player.z },
        now,
      },
      holdable,
    );
    if (!done.ok) {
      refuse(done.code, done.by);
      return;
    }
    this.#setHolds(done.holds);
    const result: ClaimResult = {
      ok: true,
      requestId: intent.requestId,
      objectId: done.hold.objectId,
      seat: done.hold.seat,
      phase: done.hold.phase,
    };
    client.send(HOLD_MESSAGE.claimResult, result);
  }

  /** Keep the new holds and write the difference into the room state. */
  #setHolds(next: Holds): void {
    if (next === this.#holds) return;
    this.#holds = next;
    const shown = this.state.holds;
    for (const slot of [...shown.keys()]) {
      if (!next.has(slot)) shown.delete(slot);
    }
    for (const hold of next.values()) {
      const was = shown.get(hold.slot);
      if (was !== undefined && was.by === hold.by) {
        if (was.verb !== hold.verb) was.verb = hold.verb;
        if (was.phase !== hold.phase) was.phase = hold.phase;
        continue;
      }
      const state = new HoldState();
      state.objectId = hold.objectId;
      state.seat = hold.seat;
      state.by = hold.by;
      state.verb = hold.verb;
      state.phase = hold.phase;
      shown.set(hold.slot, state);
    }
  }

  /** Once a tick: let go of holds that ran out or were walked away from. */
  #sweepHolds(): void {
    const swept = sweepHolds(this.#holds, Date.now(), (id) => this.state.players.get(id));
    if (swept.ended.length === 0) return;
    this.#setHolds(swept.holds);
    for (const { hold, why } of swept.ended) {
      const ended: HoldEnded = { objectId: hold.objectId, seat: hold.seat, why };
      this.clients
        .find((other) => other.sessionId === hold.by)
        ?.send(HOLD_MESSAGE.holdEnded, ended);
    }
  }

  /**
   * The messages that are about being somewhere: the pose the shell's
   * player reports, and sending Coin to whoever is in front of you.
   */
  #wirePresence(): void {
    this.#on(PRESENCE_MESSAGE.pose, poseIntentSchema, (client, data) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      const held = acceptPose(
        this.#poses.get(client.sessionId) ?? null,
        data,
        Date.now(),
        this.#poseLimits(),
      );
      if (held === null) return;
      this.#poses.set(client.sessionId, held);
      this.#pending.delete(client.sessionId);
      player.x = held.x;
      player.z = held.z;
      player.facing = held.facing;
      player.speed = held.speed;
      player.lastSeq = held.seq;
    });

    this.#on(PRESENCE_MESSAGE.coinSend, coinSendIntentSchema, (client, data) => {
      void this.#sendCoin(client, data);
    });
  }

  /**
   * Send real Coin to the raccoon in front of you, through `send_coin`.
   *
   * The order is the rules' order: look, decide, then — only then — ask
   * Supabase to move it as the sender. The amount the client named is the
   * only number that crosses, and Supabase checks it against the balance
   * inside the transaction. `coin.ts` says why the server never holds one.
   */
  async #sendCoin(
    client: Client,
    intent: { requestId: string; to: string; amountMinor: number; accessToken: string },
  ): Promise<void> {
    const fromId = client.sessionId;
    const answerKey = `${fromId}:${intent.requestId}`;
    const answered = this.#coinAnswers.get(answerKey);
    if (answered !== undefined) {
      client.send(PRESENCE_MESSAGE.coinResult, answered);
      return;
    }
    const refuse = (code: CoinRefusal): void => {
      const result: CoinResult = { ok: false, requestId: intent.requestId, code };
      client.send(PRESENCE_MESSAGE.coinResult, result);
    };

    const giver = this.state.players.get(fromId);
    const taker = this.state.players.get(intent.to);
    if (!giver) return;
    const now = Date.now();
    const fromSocial = this.#social.get(fromId);
    const toSocial = this.#social.get(intent.to);
    const verdict = reviewCoinSend({
      available: this.#coin.available,
      fromId,
      toId: intent.to,
      toPresent: taker !== undefined && taker.connected,
      fromProfile: this.#profiles.get(fromId) ?? null,
      toProfile: this.#profiles.get(intent.to) ?? null,
      toOpenTo: reachSchema.catch('nobody').parse(taker?.openTo),
      mutedEitherWay:
        fromSocial === undefined ||
        toSocial === undefined ||
        eitherMuted(fromSocial, fromId, toSocial, intent.to),
      apartMetres:
        taker === undefined ? Infinity : Math.hypot(giver.x - taker.x, giver.z - taker.z),
      amountMinor: intent.amountMinor,
      lastSendAt: this.#lastCoin.get(fromId) ?? null,
      now,
    });
    if (verdict !== null) {
      refuse(verdict);
      return;
    }
    const toProfile = this.#profiles.get(intent.to);
    if (toProfile === undefined) return;

    // Stamped before either call, so a second tap during them is `too-soon`.
    this.#lastCoin.set(fromId, now);

    /*
     * The token that will pay must be this player's own.
     *
     * Supabase decides who is paying from the token, and the token arrives
     * in the intent — so without this, every check above (how far apart they
     * are standing, whether the receiver is open, the cooldown, "not
     * yourself") would be about the session while the money came out of
     * whatever account the token happened to name. Asked of Supabase rather
     * than read off the token, and compared with the profile this session
     * proved it was when it walked in (audit 2026-12-09, finding 12).
     */
    const paying = await this.#coin.identify(intent.accessToken);
    if (paying === null || paying !== this.#profiles.get(fromId)) {
      refuse('sign-in');
      return;
    }

    const moved = await this.#coin.send(intent.accessToken, toProfile, intent.amountMinor);
    const result: CoinResult = moved.ok
      ? {
          ok: true,
          requestId: intent.requestId,
          to: intent.to,
          amountMinor: intent.amountMinor,
          balanceMinor: moved.balanceMinor,
        }
      : { ok: false, requestId: intent.requestId, code: moved.code };
    this.#coinAnswers.set(answerKey, result);
    while (this.#coinAnswers.size > MAX_COIN_ANSWERS) {
      const oldest = this.#coinAnswers.keys().next();
      if (oldest.done) break;
      this.#coinAnswers.delete(oldest.value);
    }
    client.send(PRESENCE_MESSAGE.coinResult, result);
    if (!moved.ok) return;
    const receiver = this.clients.find((other) => other.sessionId === intent.to);
    receiver?.send(PRESENCE_MESSAGE.coinReceived, {
      from: fromId,
      name: giver.name,
      amountMinor: intent.amountMinor,
    });
  }

  /** Ask Supabase who this player is, and mark them signed in if it says. */
  async #identify(sessionId: string, token: string | undefined): Promise<void> {
    const profile = await this.#coin.identify(token);
    const player = this.state.players.get(sessionId);
    if (profile === null || !player) return;
    this.#profiles.set(sessionId, profile);
    player.signedIn = true;
    // The spin is the server's: a signed-in raccoon is the one it was dealt.
    const dealt = await this.#coin.dealtCharacter(token);
    const still = this.state.players.get(sessionId);
    if (dealt !== null && still) still.characterId = dealt;
  }

  /** Where a joining raccoon first stands: where it says, within reason. */
  #firstPose(pose: Pose): HeldPose | null {
    return acceptPose(null, { ...pose, seq: 0 }, Date.now(), this.#poseLimits());
  }

  /** Close an empty flat after the grace, unless somebody walks in first. */
  #armEmptyGrace(): void {
    this.#emptyTimer?.clear();
    this.#emptyTimer = this.clock.setTimeout(() => {
      if (this.state.players.size === 0) void this.disconnect();
    }, MULTIPLAYER.houseEmptyGraceSeconds * 1000);
  }

  override onJoin(client: Client, options: unknown): void {
    const parsed = presenceJoinSchema.safeParse(options);
    if (!parsed.success) {
      throw new Error('Those join details did not look right.');
    }
    const join: PresenceJoin = parsed.data;
    /*
     * The shell's player walks in where they already stand — the doormat
     * they came through, or the spot they were on when the signal dropped —
     * so they appear there to everybody else rather than at a spawn point.
     */
    const first = join.pose === undefined ? null : this.#firstPose(join.pose);
    /*
     * In a shared place that pose is the only thing there is. The spawn
     * points and the obstacles this room holds are the flat's own, and a
     * street is neither of those shapes, so a joiner who does not say where
     * they are standing cannot be put anywhere truthful: they would appear
     * in somebody's kitchen (audit 2026-12-09, finding 15).
     */
    if (!this.isFlat && first === null) {
      throw new Error('Those join details did not look right.');
    }
    this.#emptyTimer?.clear();
    this.#emptyTimer = null;

    const spawn = FLAT_3B.spawnPoints[this.#nextSpawn % FLAT_3B.spawnPoints.length];
    this.#nextSpawn += 1;

    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.name = join.name;
    player.characterId = join.characterId;
    player.x = spawn?.x ?? 1.4;
    player.z = spawn?.z ?? 2.7;
    player.facing = Math.PI / 2;
    if (first !== null) {
      this.#poses.set(client.sessionId, first);
      player.x = first.x;
      player.z = first.z;
      player.facing = first.facing;
    }
    // The first raccoon through the door wears the crown.
    player.isHost = this.state.players.size === 0;
    player.connected = true;

    /*
     * The purse is opened here, by the server, from the server's own number.
     * Nothing a joining client sends has any bearing on it: `joinOptions`
     * carries a name and a raccoon and that is all the schema allows.
     *
     * Only in a flat. A shared place has no pocket money in it — gifts are
     * the flat's and nothing else spends this purse — so opening one on a
     * street was a balance the game would never honour, held per session for
     * sixteen strangers (audit 2026-12-09, finding 13).
     */
    if (this.isFlat) {
      const wallet = openWallet(normaliseUsername(client.sessionId), PURSE.start);
      this.#wallets.set(client.sessionId, wallet);
      player.coinsMinor = wallet.balanceMinor;
    }
    this.#social.set(client.sessionId, freshSocial(Date.now()));
    this.#chat.set(client.sessionId, freshChat());
    player.openTo = 'anyone';

    this.state.players.set(client.sessionId, player);
    void this.#identify(client.sessionId, join.accessToken);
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
    // What they hold waits a short while for them, not the whole window.
    this.#setHolds(holderDropped(this.#holds, client.sessionId, Date.now()));
    // `taken` counts connected players only, so it is wrong the moment one
    // drops: republish, or the next joiner's picker steers them away from a
    // raccoon nobody is wearing.
    void this.#publishMetadata();

    try {
      await this.allowReconnection(client, this.reconnectSeconds());
      player.connected = true;
      this.#setHolds(holderReturned(this.#holds, client.sessionId, Date.now()));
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
      locationId: this.locationId,
      /*
       * The matchmaker keeps the fields a room is filtered by in this same
       * card, and `setMetadata` replaces the card whole: without the place
       * id here, every `joinOrCreate` for the street opened a new street.
       */
      ...(this.isFlat ? {} : { area: this.locationId }),
      taken: [...new Set(taken)],
    });
  }

  #remove(sessionId: string): void {
    this.state.players.delete(sessionId);
    if (this.#hold !== null) this.#hold = playerLeft(this.#hold, sessionId);
    void this.#publishMetadata();
    this.#pending.delete(sessionId);
    this.#budgets.delete(sessionId);
    this.#lastAction.delete(sessionId);
    this.#setHolds(releaseHolds(this.#holds, sessionId).holds);
    this.#lastClaim.delete(sessionId);
    /*
     * The wallet goes with the session, because there is nowhere to keep it.
     * Stated plainly rather than hidden: until there are accounts, coins
     * given in a flat live as long as the flat does. The alternative — a
     * balance that looks saved and is not — is the lie this project's own
     * rules forbid.
     */
    this.#wallets.delete(sessionId);
    this.#tickets.delete(sessionId);
    this.#receipts.delete(sessionId);
    this.#admissions.delete(sessionId);
    this.#nightAnswers.delete(sessionId);
    this.#stays.delete(sessionId);
    this.#barServed.delete(sessionId);
    this.#social.delete(sessionId);
    this.#chat.delete(sessionId);
    this.#leaveGroups(sessionId, null);
    this.#poses.delete(sessionId);
    this.#profiles.delete(sessionId);
    this.#lastCoin.delete(sessionId);
    this.#signalBudgets.delete(sessionId);
    this.#lastMic.delete(sessionId);
    /*
     * Their calls go with them: the pair can never be in range again, and a
     * key left behind would hold a session id for as long as the room runs.
     */
    for (const pair of [...this.#calls]) {
      if (pair.split('|').includes(sessionId)) this.#calls.delete(pair);
    }
    for (const pair of [...this.#lastOffer.keys()]) {
      if (pair.split('|').includes(sessionId)) this.#lastOffer.delete(pair);
    }
    if (this.state.fridge.openedBy === sessionId) this.#closeFridge();
    this.#passTheCrown();
    if (this.isFlat && this.state.players.size === 0) this.#armEmptyGrace();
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

  /** `mayHear` for one named pair, both of whom must still be in this flat. */
  #mayReach(kind: Carried, fromId: string, toId: string): boolean {
    const fromSocial = this.#social.get(fromId);
    const fromChat = this.#chat.get(fromId);
    const toSocial = this.#social.get(toId);
    const toChat = this.#chat.get(toId);
    if (!fromSocial || !fromChat || !toSocial || !toChat) return false;
    return mayHear(
      kind,
      { id: fromId, social: fromSocial, chat: fromChat },
      { id: toId, social: toSocial, chat: toChat },
    );
  }

  /**
   * How far apart two players are standing, in metres, or Infinity if
   * either of them is not in this room.
   */
  #apartMetres(a: string, b: string): number {
    const one = this.state.players.get(a);
    const other = this.state.players.get(b);
    if (!one || !other) return Infinity;
    return Math.hypot(one.x - other.x, one.z - other.z);
  }

  /**
   * Hang up the calls whose two ends are no longer near enough to hear each
   * other, or no longer allowed to (a mute, a switch, a leaver).
   *
   * Both ends are told, because a client that is only listening has no
   * reason of its own to let go: the pair was made by the server carrying
   * the signalling and it is the server that ends it.
   */
  #dropFarCalls(): void {
    for (const pair of [...this.#calls]) {
      const [a = '', b = ''] = pair.split('|');
      const apart = this.#apartMetres(a, b);
      if (apart <= LIVE_VOICE.callMetres && this.#mayReach('live', a, b)) continue;
      this.#calls.delete(pair);
      this.#lastOffer.delete(pair);
      for (const [from, to] of [
        [a, b],
        [b, a],
      ] as const) {
        const client = this.clients.find((other) => other.sessionId === to);
        const bye: RtcSignal = { from, kind: 'bye', data: '' };
        client?.send(SERVER_MESSAGE.rtcSignal, bye);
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

  /**
   * True when this client is inside its *signalling* allowance.
   *
   * A separate counter from `#allow`, so a call in a busy place cannot eat
   * the allowance the player needs for walking and talking, and cannot
   * build strikes against them for using the game as it is meant to be
   * used (finding 16). Flooding signalling still earns strikes, on this
   * counter, and still ends with the door.
   */
  #allowSignal(client: Client): boolean {
    const verdict = spend(this.#signalBudgets.get(client.sessionId), Date.now(), SIGNAL_LIMIT);
    this.#signalBudgets.set(client.sessionId, verdict.budget);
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
    // The fridge is the flat's; a shared place has none.
    if (!this.isFlat) return;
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

    // What he used lands on his needs in the held flat, where bits read them.
    if (this.#hold !== null) this.#hold = playerUsed(this.#hold, sessionId, object.kind, verb);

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
  /** True when this session is a connected player in this room. */
  #isHere(sessionId: string): boolean {
    return this.state.players.get(sessionId)?.connected === true;
  }

  #sendInvite(group: Group, by: string, to: string): void {
    const invite: GroupInvited = {
      id: group.id,
      name: group.name,
      by,
      members: [...group.members],
    };
    this.clients.find((other) => other.sessionId === to)?.send(SERVER_MESSAGE.groupInvited, invite);
  }

  /** Every member is told how the group now stands. */
  #tellMembers(group: Group): void {
    const view = viewOf(group);
    for (const other of this.clients) {
      if (group.members.includes(other.sessionId)) other.send(SERVER_MESSAGE.groupView, view);
    }
  }

  /** Takes a player out of one group (or all of them) and tells whoever is left. */
  #leaveGroups(sessionId: string, id: string | null): void {
    const result = leaveGroup(this.#groups, sessionId, id);
    this.#groups = result.groups;
    for (const group of result.changed) this.#tellMembers(group);
  }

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
    // The flat's pocket money stays in the flat. Strangers move real Coin.
    if (!this.isFlat) return;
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
    // Pocket money is the flat's, and so is anything it buys. A shared
    // place has no purse to spend (finding 13).
    if (!this.isFlat) return;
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
   * Sell one ticket for a night out. Pocket money is the flat's, so a
   * shared place sells none, as it buys no vehicles. Nothing is written
   * until `sellTicket` says yes; a repeat request id moves nothing.
   */
  #handleBuyTicket(client: Client, eventId: string, requestId: string): void {
    if (!this.isFlat || this.#code === null) return;
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const answer = sellTicket({
      wallet,
      tickets: this.#tickets.get(sessionId) ?? [],
      roomTickets: [...this.#tickets.values()].flat(),
      eventId,
      requestId,
      clock: this.#today(),
      seed: seedFromString(this.#code),
    });
    if (!answer.ok) {
      client.send(SERVER_MESSAGE.ticketRefused, answer.message);
      return;
    }
    this.#wallets.set(sessionId, answer.wallet);
    this.#tickets.set(sessionId, answer.tickets);
    player.coinsMinor = answer.wallet.balanceMinor;
    client.send(SERVER_MESSAGE.ticketBought, answer.message);
  }

  /**
   * Serve one order at a counter. The flat's wallet pays, as for a ticket;
   * nothing is written until `serveOrder` says yes, and the client shows
   * the receipt only when `counterServed` arrives.
   */
  #handleOrderAtCounter(
    client: Client,
    order: { brandId: string; lineId: string; count: number; requestId: string },
  ): void {
    if (!this.isFlat) return;
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const answer = serveOrder({
      wallet,
      receipts: this.#receipts.get(sessionId) ?? [],
      ...order,
      clock: this.#today(),
    });
    if (!answer.ok) {
      client.send(SERVER_MESSAGE.counterRefused, answer.message);
      return;
    }
    this.#wallets.set(sessionId, answer.wallet);
    this.#receipts.set(sessionId, answer.receipts);
    player.coinsMinor = answer.wallet.balanceMinor;
    client.send(SERVER_MESSAGE.counterServed, answer.message);
  }

  /** A repeat of an answered request: the first answer again, nothing moved. */
  #repeatAnswer(client: Client, requestId: string): boolean {
    const earlier = this.#nightAnswers.get(client.sessionId)?.get(requestId);
    if (earlier === undefined) return false;
    client.send(earlier.name, earlier.payload);
    return true;
  }

  #answerNight(client: Client, requestId: string, name: string, payload: unknown): void {
    const answers =
      this.#nightAnswers.get(client.sessionId) ??
      new Map<string, { name: string; payload: unknown }>();
    /* Bounded: a night out is a handful of presses, not an archive. */
    if (answers.size >= 64) answers.delete(answers.keys().next().value ?? '');
    answers.set(requestId, { name, payload });
    this.#nightAnswers.set(client.sessionId, answers);
    client.send(name, payload);
  }

  /** The door: `atTheDoor` decides, and only a yes writes the wallet. Flats only, as tickets. */
  #handleEnterVenue(client: Client, intent: EnterVenueIntent): void {
    if (!this.isFlat || this.#code === null) return;
    if (this.#repeatAnswer(client, intent.requestId)) return;
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const outcome = atTheDoor({
      wallet,
      admissions: this.#admissions.get(sessionId) ?? [],
      tickets: this.#tickets.get(sessionId) ?? [],
      venueId: intent.venueId,
      wearing: intent.wearing,
      requestId: intent.requestId,
      clock: this.#today(),
      seed: seedFromString(this.#code),
    });
    if (!outcome.ok) {
      this.#answerNight(client, intent.requestId, SERVER_MESSAGE.venueRefused, outcome.message);
      return;
    }
    this.#wallets.set(sessionId, outcome.wallet);
    this.#admissions.set(sessionId, outcome.admissions);
    player.coinsMinor = outcome.wallet.balanceMinor;
    this.#answerNight(client, intent.requestId, SERVER_MESSAGE.venueEntered, outcome.message);
  }

  /** The bar: `atTheBar` decides, for a guest the door let in tonight. */
  #handleOrderDrink(client: Client, intent: OrderDrinkIntent): void {
    if (!this.isFlat || this.#code === null) return;
    if (this.#repeatAnswer(client, intent.requestId)) return;
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const outcome = atTheBar({
      wallet,
      admissions: this.#admissions.get(sessionId) ?? [],
      venueId: intent.venueId,
      lineId: intent.lineId,
      requestId: intent.requestId,
      clock: this.#today(),
      seed: seedFromString(this.#code),
    });
    if (!outcome.ok) {
      this.#answerNight(client, intent.requestId, SERVER_MESSAGE.drinkRefused, outcome.message);
      return;
    }
    this.#wallets.set(sessionId, outcome.wallet);
    player.coinsMinor = outcome.wallet.balanceMinor;
    this.#answerNight(client, intent.requestId, SERVER_MESSAGE.drinkServed, outcome.message);
  }

  /**
   * Check in at a hotel desk. Pocket money is the flat's, as with tickets;
   * nothing is written until `deskCheckIn` says yes.
   */
  #handleCheckIn(client: Client, intent: StayCheckInIntent): void {
    if (!this.isFlat) return;
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const answer = deskCheckIn({
      wallet,
      stays: this.#stays.get(sessionId) ?? [],
      roomStays: [...this.#stays.values()].flat(),
      hotelId: intent.hotelId,
      roomType: intent.roomType,
      nights: intent.nights,
      requestId: intent.requestId,
      clock: this.#today(),
    });
    if (!answer.ok) {
      client.send(SERVER_MESSAGE.stayRefused, answer.message);
      return;
    }
    this.#wallets.set(sessionId, answer.wallet);
    this.#stays.set(sessionId, answer.stays);
    player.coinsMinor = answer.wallet.balanceMinor;
    client.send(SERVER_MESSAGE.stayCheckedIn, answer.message);
  }

  /** Serve one order at a hotel bar, or say why not. */
  #handleBarOrder(client: Client, intent: BarOrderIntent): void {
    if (!this.isFlat) return;
    const sessionId = client.sessionId;
    const player = this.state.players.get(sessionId);
    const wallet = this.#wallets.get(sessionId);
    if (!player || wallet === undefined) return;
    const answer = barServe({
      wallet,
      served: this.#barServed.get(sessionId) ?? [],
      hotelId: intent.hotelId,
      itemId: intent.itemId,
      requestId: intent.requestId,
      clock: this.#today(),
    });
    if (!answer.ok) {
      client.send(SERVER_MESSAGE.stayRefused, answer.message);
      return;
    }
    this.#wallets.set(sessionId, answer.wallet);
    this.#barServed.set(sessionId, answer.served);
    player.coinsMinor = answer.wallet.balanceMinor;
    client.send(SERVER_MESSAGE.barServed, answer.message);
  }

  /** The sim time now, on the room's own calendar. */
  #today(): SimClock {
    return calendarAt(this.#calendar, this.nowMs());
  }

  /** The sim minute, for a ledger line. */
  #walletClock(): WalletClock {
    return wholeMinute(this.#today());
  }

  /** Writes the calendar into the room state when its whole minute moves. */
  #publishCalendar(): void {
    const now = wholeMinute(this.#today());
    const shown = this.state.calendar;
    if (shown.day === now.day && shown.minuteOfDay === now.minuteOfDay) return;
    shown.day = now.day;
    shown.minuteOfDay = now.minuteOfDay;
  }

  #tick(dt: number): void {
    for (const [sessionId, player] of this.state.players) {
      // Moved by its own reported pose, not stepped here.
      if (this.#poses.has(sessionId)) continue;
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

    this.#sweepHolds();
    this.#dropFarCalls();
    this.#publishCalendar();
    this.#tickComedy();
  }

  /**
   * The real time the sim calendar is read at. A seam for the comedy test,
   * which has to reach three in the morning without waiting for it.
   */
  protected nowMs(): number {
    return Date.now();
  }

  /** The bits this flat can play. A seam for the comedy test. */
  protected comedyBits(): readonly BitDef[] {
    return COMEDY_BITS;
  }

  /** The held flat, for the comedy test to read and to set a scene in. */
  protected get heldFlat(): FlatHold | null {
    return this.#hold;
  }

  protected set heldFlat(hold: FlatHold) {
    if (this.#hold !== null) this.#hold = hold;
  }

  /**
   * The flat's comedy, once a tick: the held flat moves on to now, the desk
   * reads it with the players in it, and what it stages goes to everyone.
   */
  #tickComedy(): void {
    if (this.#comedy === null || this.#hold === null || this.#holdClock === null) return;
    const now = this.#today();
    const players = [...this.state.players.entries()].map(([id, player]) => ({
      id,
      character: characterIdSchema.catch('boss').parse(player.characterId),
    }));
    this.#hold = stepFlatHold(
      this.#hold,
      this.#holdClock,
      now,
      players.map((p) => p.id),
    );
    this.#holdClock = now;
    const facts = flatFacts(this.#hold, now, this.#code ?? '', {
      // A meal ordered today is on its way: the delivery a bit argues over. A coffee is not.
      deliveryDue: [...this.#receipts.values()].some((list) =>
        list.some((receipt) => receipt.day === now.day && isMealReceipt(receipt)),
      ),
    });
    const turn = tickComedyDesk(
      this.#comedy,
      holdScene(this.#hold, now, players, facts),
      this.comedyBits(),
    );
    this.#comedy = turn.desk;
    for (const stage of turn.stages) {
      const answered = turn.answered.find((a) => a.stage === stage);
      if (answered === undefined) this.broadcast(SERVER_MESSAGE.comedyStage, stage);
      else this.#playAnswered(answered);
    }
  }

  /**
   * An answered bit, through the real game: its purchases through the real
   * purses (and onto the flat, if they are fitted), the rest of its ripple
   * through the held flat, then its outcome to everyone.
   */
  #playAnswered(answered: Answered): void {
    if (this.#hold === null) return;
    const holdings: Record<string, Holdings> = {};
    for (const [id, wallet] of this.#wallets) {
      holdings[id] = { wallet, inventory: emptyInventory() };
    }
    const now = this.#today();
    const settled = settleAnswered(answered, holdings, now);
    for (const [id, held] of Object.entries(settled.holdings)) {
      if (this.#wallets.get(id) === held.wallet) continue;
      this.#wallets.set(id, held.wallet);
      const player = this.state.players.get(id);
      if (player) player.coinsMinor = held.wallet.balanceMinor;
    }
    this.#hold = fitBought(
      applyToHold(this.#hold, answered.ripple, now.day, answered.stage.runId),
      settled.bought,
    );
    this.broadcast(SERVER_MESSAGE.comedyStage, settled.stage);
  }
}
