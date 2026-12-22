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
  CHORES,
  COMEDY_BITS,
  HOLDS,
  INTERACT,
  LIVE_VOICE,
  MOVEMENT,
  MULTIPLAYER,
  type BitDef,
  type ApartmentDef,
  type InteriorDef,
  PURSE_SERVER,
  HOME_SERVER,
  ROOMMATES,
  INSULATION,
} from '@roomate/content';
import {
  buildObstacles,
  buyVehicle,
  calendarAt,
  emptyInventory,
  openCalendar,
  seedFromString,
  stepMovement,
  isWalkable,
  credit,
  debit,
  isIncoming,
  type Txn,
  hasElbowRoom,
  interactSpot,
  placeIsFree,
  restFrameFor,
  interactionsForKind,
  restCapacity,
  wholeMinute,
  type Calendar,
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
  type Reservations,
  type WalletClock,
  createHousehold,
  splitRent,
  type RentPayer,
  type RentSplit,
  createHomeState,
  roomAt,
  setDevice,
  type HomeState as DeviceHome,
} from '@roomate/sim';
import {
  CLIENT_MESSAGE,
  HOLD_MESSAGE,
  NET,
  PURSE_MESSAGE,
  SPIN_MESSAGE,
  spinBeginSchema,
  spinRevealSchema,
  purseAskSchema,
  purseClaimLocalSchema,
  purseIntentSchema,
  purseTakeOffSchema,
  purseWearSchema,
  PRESENCE_MESSAGE,
  claimIntentSchema,
  releaseIntentSchema,
  type ClaimIntent,
  type DayDone,
  type JarPaid,
  type JarPayIntent,
  type RentDone,
  type PurseRefusal,
  jarPayIntentSchema,
  FLATMATE_MESSAGE,
  DEVICE_MESSAGE,
  deviceSetIntentSchema,
  type DeviceAnswer,
  type DeviceRefusal,
  type DeviceSetIntent,
  type FlatmateSaid,
  homeJoinIntentSchema,
  homeLeaveIntentSchema,
  homeRemoveIntentSchema,
  type HomeAnswer,
  HOUSEHOLD_MESSAGE,
  type ChoreDone,
  type ClaimResult,
  type Closing,
  type HoldEnded,
  SERVER_MESSAGE,
  coinSendIntentSchema,
  HOME_MESSAGE,
  openHouseSchema,
  type HomeInstead,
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
  comedySheetIntentSchema,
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
  type GiftIntent,
  type SocialRefusal,
  type VehicleBoughtMessage,
  type VehicleRefusedMessage,
  type EnterVenueIntent,
  type OrderDrinkIntent,
  type StayCheckInIntent,
  type BarOrderIntent,
} from '@roomate/shared';
import {
  DeviceStateView,
  FlatmateState,
  HoldState,
  HouseState,
  MemberView,
  PlayerState,
} from './schema.js';
import { noteTick } from './tickStats.js';
import { roomSwitches } from './roomSwitches.js';
import { PRESENT_HOME, servedHome } from './servedHomes.js';
import {
  flatmateBodies,
  flatmateSeats,
  openCast,
  recast,
  stepCast,
  type FlatCast,
} from './flatmates.js';
import {
  arriveAt,
  comedyGate,
  comedySeedFor,
  stepArrival,
  stepSheetHold,
  type Arrival,
  type SheetHold,
} from './arrivals.js';
import {
  choreIntoBook,
  openBook,
  payFees,
  payIntoBook,
  rentOwing,
  settleRent,
  stepBook,
  type DayEnded,
  type FlatBook,
} from './household.js';
import { sharedHomes, type HomeState, type Homes } from '../home/homes.js';
import {
  homeIdOf,
  ownerOf,
  storedHousehold,
  type Member,
  type SavedDevice,
} from '../home/record.js';
import { memberKey, moveIn, moveOut, remove, withOwner, type Moved } from '../home/members.js';
import { isDraining, roomClosed, roomOpened } from './live.js';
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
import { claim, claimShared } from './reservations.js';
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
  type Spot,
} from './pose.js';
import { CoinDesk, reviewCoinSend, supabaseLinkFrom } from './coin.js';
import {
  adopt,
  balanceOf,
  viewOf as purseViewOf,
  wornOf,
  type Change,
  type Decision,
  type Mark,
  type PurseRecord,
  jarPaymentsOf,
  transferOf,
  type PastTransfer,
  type JarPayAnswer,
} from '../purse/ledger.js';
import {
  accountPlayerId,
  isSessionPurse,
  mayGive,
  sharedPurse,
  type Purse,
} from '../purse/service.js';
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

/** A chore a player is part-way through, as the room watches it. */
interface WatchedChore {
  readonly by: string;
  readonly verb: string;
  readonly objectId: string;
  readonly choreId: string;
  /** The interaction the hold is: `sink-wash-up`. What the household is told was done. */
  readonly interactionId: string;
  /** The room's sim minute at which it will have been held long enough. */
  readonly until: number;
  done: boolean;
}

/** What the gate does with a payload that is not the shape it should be. */
type Invalid = (client: Client) => void;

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

  /** The home this flat is, for as long as it is open. A shared place never reads it. */
  #home: ApartmentDef = PRESENT_HOME;
  /** That home's floor, walls and furniture as one grid. Built when the flat opens. */
  #floor: Obstacles | null = null;
  /**
   * The walls of the interior this room is, alone, doorways open: what a
   * reported pose may not pass through. Built the first time it is asked
   * for, and null for a room that holds no interior's data.
   */
  #walls: Obstacles | null | undefined;
  /** Every message name this room answers, each wired through `#gate`. */
  readonly #wired = new Set<string>();
  /** Who holds which seat, bed or appliance. Mirrored into `state.holds`. */
  #holds: Holds = NO_HOLDS;
  /** When each session last asked for a new hold, for the cooldown. */
  readonly #lastClaim = new Map<string, number>();
  /** Chores being watched: a settled hold on a chore's thing, by slot. */
  readonly #watched = new Map<string, WatchedChore>();
  /** A flat's jar, rent day and dirt, by the sim's own rules. Opened with the room. */
  #book: FlatBook = openBook({ day: 1, minuteOfDay: 0 });
  /** What every device in the flat is set to, when this room keeps them (`devices-contract.md`). */
  #devices: DeviceHome | null = null;
  /** The device settings the saved home came with, for a room that does not keep devices. */
  #devicesAsTaken: SavedDevice[] = [];
  /** The home those devices are in. */
  #devicesPlace: string = PRESENT_HOME.id;
  /** The flatmates this room simulates, when it does (`flatmates.ts`). */
  #cast: FlatCast | null = null;
  #castSeed = 0;
  /** The flat with its furniture, as the flatmates walk it. */
  /** Counts the room's ticks, so the flatmates are stepped on every second one. */
  #castBeat = 0;
  /** Each player's own arrival, for comedy: when they came in and whether they have walked. */
  readonly #arrivals = new Map<string, Arrival>();
  /** The choice sheet the room has been told is up, if it is the waiting bit's. */
  #sheet: SheetHold | null = null;
  /** The room's sim minute each player walked in at, for a day's bonus. */
  readonly #arrived = new Map<string, number>();
  readonly #homes = this.homes();
  /**
   * The saved home this room keeps, once the flat's owner has walked in and
   * the home was free to take. Null: the household is this room's alone and
   * goes when the room does, so no purse Coin may be put in its jar.
   */
  #homeId: string | null = null;
  /** Set by the first join, which is the only one that may take a home. */
  #homeTaking: Promise<void> | null = null;
  /** Who lives in the saved home, the owner first. */
  #members: Member[] = [];
  /** Payments already counted into the jar: `purse id:intent id`. */
  #paidIn: string[] = [];
  #homeSavedAt = 0;
  /** Saves run one after another, so an older one never lands on a newer. */
  #homeSaving: Promise<void> = Promise.resolve();
  #rentBusy = false;
  /** The sim day rent was last asked for, so a missed rent is asked once a day. */
  #rentTriedDay = 0;
  readonly #pending = new Map<string, PendingInput>();
  readonly #budgets = new Map<string, Budget>();
  /**
   * The purse every player here spends: one per player, kept by the purse
   * service and shared with the HTTP routes. A client is never asked what it
   * has and never told to adjust it: it draws `PlayerState.coinsMinor`,
   * which is written from the purse's own record after every write.
   */
  readonly #purse = this.purse();
  /** Which purse each session spends: an account's, a guest's or a visit's. */
  readonly #purseIds = new Map<string, string>();
  /** Each session's purse record as last written, for rules that read the whole room. */
  readonly #purses = new Map<string, PurseRecord>();
  /** Stops listening to the purse when the room closes. */
  #stopPurse: (() => void) | null = null;
  /** Sessions with a gift on its way, so two cannot pass the same cooldown. */
  readonly #giving = new Set<string>();
  /** Door and bar answers already given, by session and request id: a repeat moves nothing. */
  readonly #nightAnswers = new Map<string, Map<string, { name: string; payload: unknown }>>();
  /**
   * The room's sim calendar, opened on move-in day when the room opens.
   * Everything the server judges by date reads it: the box office and the
   * ledger. The room publishes it in `state.calendar`.
   */
  #calendar: Calendar = openCalendar(Date.now());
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

  /** For `live.ts`: how many sockets are connected to this room. */
  get connected(): number {
    return this.clients.length;
  }

  /** For `live.ts`: the process is stopping. Tell everybody, and let nobody else in. */
  closing(inSeconds: number): void {
    void this.lock();
    const notice: Closing = { inSeconds };
    this.broadcast(SERVER_MESSAGE.closing, notice);
  }

  override async onCreate(options: unknown): Promise<void> {
    // A process on its way out opens nothing new: its rooms would die with it.
    if (isDraining()) throw new BuildingFull();
    const code = await this.admit(options);
    roomOpened(this);
    this.state.code = code;
    this.#code = code;
    if (this.isFlat) {
      this.#home = this.homeFor(options);
      this.state.home = this.#home.id;
      this.state.choresLive = this.#purse.paysSeenChores;
      // Seeded by this room as well as its code, so two sessions of one code are not one show.
      this.#comedy = openComedyDesk(comedySeedFor(code, this.roomId));
      const opened = this.#today();
      this.#book = openBook(wholeMinute(opened));
      this.#publishHousehold();
      this.#hold = createFlatHold(opened.day);
      this.#holdClock = opened;
      // The devices are the ones this room's own place lists, whichever place that is.
      const place = this.interior();
      if (this.keepsDevices() && place !== null) {
        this.#devices = createHomeState(place, INSULATION[place.id] ?? 0.5);
        this.state.devicesLive = true;
        this.#publishDevices();
      }
      if (this.runsFlatmates()) {
        this.#castSeed = this.flatmateSeed(code);
        this.#cast = openCast(this.#home, this.#castSeed, wholeMinute(opened));
        this.state.flatmatesLive = true;
        this.#publishFlatmates(Object.keys(this.#cast.views));
      }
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
      void this.#handleGift(client, data);
    });

    /*
     * Buying a vehicle. The money path again, and the same shape as the
     * gift: what arrives is a name and a request id, never an amount. The
     * price comes out of the catalogue on this side, and the request id is
     * what makes a double tap cost one vehicle rather than two.
     */
    this.#on(CLIENT_MESSAGE.buyVehicle, buyVehicleIntentSchema, (client, data) => {
      void this.#handleBuyVehicle(client, data.kindId, data.requestId);
    });

    /*
     * Buying a ticket for a night out. A night's id and a request id, never
     * a price: the night is rebuilt and priced on this side.
     */
    this.#on(CLIENT_MESSAGE.buyTicket, buyTicketIntentSchema, (client, data) => {
      void this.#handleBuyTicket(client, data.eventId, data.requestId);
    });

    /*
     * An order at a brand's counter. Brand, line, count and request id,
     * never a price: the menu is read on this side (`counterOrders.ts`).
     */
    this.#on(CLIENT_MESSAGE.orderAtCounter, orderAtCounterIntentSchema, (client, data) => {
      void this.#handleOrderAtCounter(client, data);
    });
    /* At a venue's door and its bar: names and a request id, never a price. */
    this.#on(CLIENT_MESSAGE.enterVenue, enterVenueIntentSchema, (client, data) => {
      void this.#handleEnterVenue(client, data);
    });
    this.#on(CLIENT_MESSAGE.orderDrink, orderDrinkIntentSchema, (client, data) => {
      void this.#handleOrderDrink(client, data);
    });
    /**
     * A hotel desk and its bar: a hotel, a room type or an item, and a
     * request id. Priced, roomed and charged on this side (`hotelDesk.ts`).
     */
    this.#on(CLIENT_MESSAGE.stayCheckIn, stayCheckInIntentSchema, (client, data) => {
      void this.#handleCheckIn(client, data);
    });
    this.#on(CLIENT_MESSAGE.barOrder, barOrderIntentSchema, (client, data) => {
      void this.#handleBarOrder(client, data);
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
    /*
     * The chooser's sheet went up or came down. Only the player the running
     * bit is waiting on can hold it, only for that run, and one run is held
     * once: opening the sheet again does not buy the reading time again.
     */
    this.#on(CLIENT_MESSAGE.comedySheet, comedySheetIntentSchema, (client, data) => {
      const run = this.#comedy?.director.running ?? null;
      if (run === null || run.runId !== data.runId || run.chooserId !== client.sessionId) return;
      const now = this.nowMs();
      if (data.open) {
        if (this.#sheet?.runId !== run.runId) {
          this.#sheet = {
            runId: run.runId,
            sessionId: client.sessionId,
            openedMs: now,
            closedMs: null,
            spentMs: 0,
          };
        }
      } else if (this.#sheet?.runId === run.runId && this.#sheet.closedMs === null) {
        this.#sheet = { ...this.#sheet, closedMs: now };
      }
    });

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
    this.#on(HOUSEHOLD_MESSAGE.jarPay, jarPayIntentSchema, (client, data) => {
      void this.#handleJarPay(client, data);
    });
    this.#on(DEVICE_MESSAGE.set, deviceSetIntentSchema, (client, data) => {
      this.#handleDeviceSet(client, data);
    });
    this.#on(HOUSEHOLD_MESSAGE.homeJoin, homeJoinIntentSchema, (client) => {
      void this.#handleHome(client, 'joined');
    });
    this.#on(HOUSEHOLD_MESSAGE.homeLeave, homeLeaveIntentSchema, (client) => {
      void this.#handleHome(client, 'left');
    });
    this.#on(HOUSEHOLD_MESSAGE.homeRemove, homeRemoveIntentSchema, (client, data) => {
      void this.#handleHome(client, 'removed', data.member);
    });
    this.#wirePurse();
    this.#wireSpin();
    this.#stopPurse = this.#purse.onChange((record) => {
      this.#purseChanged(record);
    });
    this.#publishCalendar();

    this.setSimulationInterval(() => {
      const began = performance.now();
      this.#tick(TICK_MS / 1000);
      noteTick(performance.now() - began);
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
    const mine = claim(code, Date.now());
    // Another process may have minted it: see `claimShared`. Asked either
    // way, so a code this process claimed is not left for another to claim.
    const theirs = await claimShared(matchMaker.presence, code);
    if (!mine && !theirs) {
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
    return this.#home.id;
  }

  /** Where a reported pose may be. The flat's own floor, with a margin. */
  protected poseBounds(): Bounds {
    const { arena } = this.#grid();
    return {
      minX: arena.minX - 1,
      maxX: arena.maxX + 1,
      minZ: arena.minZ - 1,
      maxZ: arena.maxZ + 1,
    };
  }

  /** Whether this room keeps the flat's devices. A test says so for itself. */
  protected keepsDevices(): boolean {
    return roomSwitches().devices;
  }

  /** Whether Coin may be sent from one player to another. A test says so for itself. */
  protected sendsCoin(): boolean {
    return roomSwitches().sendCoin;
  }

  /** Whether this room simulates its flatmates. A test says so for itself. */
  protected runsFlatmates(): boolean {
    return roomSwitches().flatmates;
  }

  /** The seed of this room's flatmates. A test fixes it. */
  protected flatmateSeed(code: string): number {
    return comedySeedFor(code, this.roomId);
  }

  /**
   * How many steps the flatmates take each time they are stepped: one. A
   * test whose clock runs faster than the wall's takes as many more, so its
   * flatmates keep pace with its clock.
   */
  protected flatmateStepsPerBeat(): number {
    return 1;
  }

  /** Where households are kept between rooms. A test hands in its own. */
  protected homes(): Homes {
    return sharedHomes();
  }

  /** The purse this room spends. A test hands in one over its own store. */
  protected purse(): Purse {
    return sharedPurse();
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
    if (this.#walls === undefined) {
      const interior = this.interior();
      this.#walls = interior === null ? null : buildObstacles({ ...interior, objects: [] });
    }
    return this.#walls !== null && crossesAny(from, to, this.#walls.boxes);
  }

  /**
   * The interior whose walls and furniture this room enforces, or null for
   * a room that holds none. A flat: the home it was opened as. `PlaceRoom`
   * answers for the shared places on its checked list.
   */
  protected interior(): InteriorDef | null {
    return this.#home;
  }

  /**
   * The home a flat opens as: the one asked for when this server serves it,
   * and the present one for anything else. A test hands in homes of its own.
   */
  protected homeFor(options: unknown): ApartmentDef {
    const asked = openHouseSchema.safeParse(options);
    const id = asked.success ? asked.data.home : undefined;
    return (id === undefined ? null : this.servedHome(id)) ?? PRESENT_HOME;
  }

  /** The home under this id, if this server serves it. A test adds its own. */
  protected servedHome(id: string): ApartmentDef | null {
    return servedHome(id);
  }

  /** The floor of the home this flat is, built once. */
  #grid(): Obstacles {
    this.#floor ??= buildObstacles(this.#home);
    return this.#floor;
  }

  /** How long a dropped player keeps their place, in seconds. A seam for tests. */
  protected reconnectSeconds(): number {
    return MULTIPLAYER.reconnectSeconds;
  }

  /**
   * How far a reported pose is believed. A body that holds something is
   * never tested against the walls: a seat, a bed or a counter puts it where
   * the furniture is, off the walkable floor, and a wall test there would
   * pin a sitter to the spot they sat down from.
   */
  #poseLimits(sessionId?: string): PoseLimits {
    const held =
      sessionId !== undefined && [...this.#holds.values()].some((hold) => hold.by === sessionId);
    return {
      maxSpeed: this.poseMaxSpeed(),
      slack: MULTIPLAYER.poseSlackMetres,
      bounds: this.poseBounds(),
      ...(held ? {} : { blocked: (from: Spot, to: Spot) => this.poseBlocked(from, to) }),
      blockedResyncMs: MULTIPLAYER.poseBlockedResyncSeconds * 1000,
    };
  }

  /**
   * What the room knows about a thing a player wants to hold.
   *
   * Where the room holds an interior's data the seats are counted and the
   * distance is checked here. null: no such thing. `not-that`: it is there
   * and cannot be used that way. Where it holds none, one holder to a named
   * seat is still kept: see `holds.ts`.
   */
  protected holdable(
    objectId: string,
    verb: ClaimIntent['verb'],
    by = '',
  ): Holdable | 'not-that' | null {
    const interior = this.interior();
    if (interior === null) return { kind: 'unlisted' };
    const object = interior.objects.find((candidate) => candidate.id === objectId);
    if (object === undefined) return null;
    const def = interactionsForKind(object.kind).find((candidate) => candidate.verb === verb);
    if (def === undefined && object.verbs?.some((allowed) => allowed === verb) !== true) {
      return 'not-that';
    }
    return {
      kind: 'known',
      capacity: def === undefined ? 1 : restCapacity(object, def.anim),
      near: [interactSpot(object), { x: object.x, z: object.z }],
      // Elbow room is the bodies contract's rule, asked of the same two
      // functions the flatmates use, never copied here.
      ...(def === undefined
        ? {}
        : {
            roomAmong: (others: Reservations) =>
              hasElbowRoom(interior, others, by, object, def.anim),
            clearAt: (seat: number, at: Spot) =>
              placeIsFree(
                { id: by, seat, mover: { x: at.x, z: at.z, facing: 0, speed: 0 } },
                object,
                def.anim,
                this.#bodiesBut(by, interior),
              ),
          }),
    };
  }

  /**
   * Where everybody else's body is: on the thing they have settled on, or
   * on their feet where the server last saw them.
   */
  #bodiesBut(by: string, interior: InteriorDef): { id: string; x: number; z: number }[] {
    const bodies: { id: string; x: number; z: number }[] = [];
    for (const [sessionId, player] of this.state.players) {
      if (sessionId === by) continue;
      const hold = [...this.#holds.values()].find(
        (held) => held.by === sessionId && held.phase === 'settled',
      );
      const object =
        hold === undefined ? undefined : interior.objects.find((o) => o.id === hold.objectId);
      const def =
        hold === undefined || object === undefined
          ? undefined
          : interactionsForKind(object.kind).find((candidate) => candidate.verb === hold.verb);
      const frame =
        hold === undefined || object === undefined || def === undefined
          ? undefined
          : restFrameFor(object, def.anim, hold.seat);
      bodies.push({
        id: sessionId,
        x: frame?.origin.x ?? player.x,
        z: frame?.origin.z ?? player.z,
      });
    }
    // The flatmates the room runs have bodies too.
    if (this.#cast !== null) bodies.push(...flatmateBodies(this.#cast, this.#home));
    return bodies;
  }

  /**
   * A player setting a device. The sim's own rule decides; the room adds
   * only where the player has to be: in the device's room of the flat.
   */
  #handleDeviceSet(client: Client, intent: DeviceSetIntent): void {
    const answer = (result: DeviceAnswer): void => {
      client.send(DEVICE_MESSAGE.answer, result);
    };
    const refuse = (code: DeviceRefusal): void => {
      answer({ ok: false, objectId: intent.objectId, code });
    };
    const home = this.#devices;
    const place = this.interior();
    const player = this.state.players.get(client.sessionId);
    if (home === null || place === null || player === undefined) {
      refuse('not-live');
      return;
    }
    const device = home.devices.find((candidate) => candidate.objectId === intent.objectId);
    if (device === undefined) {
      refuse('no-such-device');
      return;
    }
    if (roomAt(place, player.x, player.z)?.id !== device.room) {
      refuse('too-far');
      return;
    }
    const set = setDevice(home, intent.objectId, intent.setting, intent.targetC);
    if (!set.ok) {
      refuse(set.reason);
      return;
    }
    this.#devices = set.home;
    this.#publishDevices();
    void this.#saveHome();
    const now = set.home.devices.find((candidate) => candidate.objectId === intent.objectId);
    answer({
      ok: true,
      objectId: intent.objectId,
      setting: now?.setting ?? intent.setting,
      targetC: now?.targetC ?? device.targetC,
    });
  }

  /** Write what each device is set to into the room's state. */
  #publishDevices(): void {
    const home = this.#devices;
    if (home === null) return;
    const shown = this.state.devices;
    for (const device of home.devices) {
      let view = shown.get(device.objectId);
      if (view === undefined) {
        view = new DeviceStateView();
        view.objectId = device.objectId;
        view.kind = device.kind;
        shown.set(device.objectId, view);
      }
      if (view.setting !== device.setting) view.setting = device.setting;
      if (view.targetC !== device.targetC) view.targetC = device.targetC;
    }
  }

  /** The devices that are not as the flat opens with them: what a saved home keeps. */
  #changedDevices(): SavedDevice[] {
    const home = this.#devices;
    // A room that does not keep devices hands back what the home came with, untouched:
    // saving the household must not forget what a fan was set to.
    const place = this.interior();
    if (home === null || place === null) return this.#devicesAsTaken;
    const fresh = createHomeState(place, home.insulation);
    return home.devices
      .filter((device) => {
        const was = fresh.devices.find((other) => other.objectId === device.objectId);
        return (
          was === undefined || was.setting !== device.setting || was.targetC !== device.targetC
        );
      })
      .map((device) => ({
        objectId: device.objectId,
        setting: device.setting,
        targetC: device.targetC,
      }));
  }

  /**
   * The cast after somebody came or went: a flatmate a player now plays is
   * not simulated as well, and one nobody plays any more is back.
   */
  #recastFlatmates(): void {
    if (this.#cast === null) return;
    const played = ROOMMATES.filter((def) =>
      [...this.state.players.values()].some((player) => player.characterId === def.id),
    ).map((def) => def.id);
    const before = this.#cast;
    this.#cast = recast(this.#home, before, this.#castSeed, played, this.state.players.size);
    if (this.#cast === before) return;
    this.#publishFlatmates(Object.keys(this.#cast.views));
  }

  /**
   * On every second tick: the flatmates decide and walk, by the sim's own
   * agents, and what changed goes into the room's state. Not while the flat
   * stands empty: nothing is simulated for nobody.
   */
  #stepFlatmates(): void {
    if (this.#cast === null) return;
    this.#castBeat += 1;
    if (this.#castBeat % 2 !== 0) return;
    const present = [...this.state.players.entries()].filter(([, player]) => player.connected);
    if (present.length === 0) return;

    // The sim's agents see one player. The room gives them whoever has been in longest.
    let eldest: { id: string; x: number; z: number; atMs: number } | null = null;
    for (const [id, player] of present) {
      const atMs = this.#arrivals.get(id)?.atMs ?? Number.POSITIVE_INFINITY;
      if (eldest === null || atMs < eldest.atMs) eldest = { id, x: player.x, z: player.z, atMs };
    }
    const held: Record<string, string> = {};
    for (const hold of this.#holds.values()) held[hold.slot] = hold.by;
    // A bit in progress directs its own cast: those flatmates are not stepped.
    const run = this.#comedy?.director.running ?? null;
    const staged = run === null ? [] : Object.values(run.cast);
    const ownsHousehold = this.#purse.keepsHousehold;

    const from = this.#cast.clock;
    const to = wholeMinute(this.#today());
    const steps = Math.max(1, Math.floor(this.flatmateStepsPerBeat()));
    const span = Math.max(0, to.day * 1440 + to.minuteOfDay - (from.day * 1440 + from.minuteOfDay));
    const changed = new Set<string>();
    for (let index = 1; index <= steps; index += 1) {
      const minute = from.day * 1440 + from.minuteOfDay + (span * index) / steps;
      const now: SimClock =
        index === steps ? to : { day: Math.floor(minute / 1440), minuteOfDay: minute % 1440 };
      const stepped = stepCast(this.#cast, {
        now,
        held,
        player: eldest === null ? null : { id: eldest.id, x: eldest.x, z: eldest.z },
        staged,
        household: ownsHousehold ? this.#book.household : null,
        obstacles: this.#grid(),
        interior: this.#home,
      });
      this.#cast = stepped.cast;
      if (ownsHousehold) this.#book = { ...this.#book, household: stepped.household };
      for (const id of stepped.changed) changed.add(id);
      for (const line of stepped.speech) {
        const said: FlatmateSaid = { id: line.agentId, text: line.text.slice(0, 240) };
        this.broadcast(FLATMATE_MESSAGE.said, said);
      }
    }
    if (changed.size > 0) this.#publishFlatmates([...changed]);
  }

  /** Write these flatmates' views into the room's state, and take out any who have gone. */
  #publishFlatmates(ids: readonly string[]): void {
    const cast = this.#cast;
    if (cast === null) return;
    const shown = this.state.flatmates;
    for (const id of [...shown.keys()]) {
      if (cast.views[id] === undefined) shown.delete(id);
    }
    for (const id of ids) {
      const view = cast.views[id];
      if (view === undefined) continue;
      let state = shown.get(id);
      if (state === undefined) {
        state = new FlatmateState();
        shown.set(id, state);
      }
      state.id = view.id;
      state.activity = view.activity;
      state.atX = view.atX;
      state.atZ = view.atZ;
      state.walking = view.walking;
      state.toX = view.toX;
      state.toZ = view.toZ;
      state.objectId = view.objectId;
      state.verb = view.verb;
      state.seat = view.seat;
      state.since = view.since;
      state.staged = view.staged;
    }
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

    const holdable = this.holdable(intent.objectId, intent.verb, sessionId);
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

    // A seat a flatmate has is taken, exactly as one a player has: the room's
    // flatmates are put beside the players' holds for this one decision.
    const flatmateSlots = new Set<string>();
    let judged: Holds = this.#holds;
    if (this.#cast !== null) {
      const withFlatmates = new Map(this.#holds);
      for (const seat of flatmateSeats(this.#cast)) {
        if (withFlatmates.has(seat.slot)) continue;
        flatmateSlots.add(seat.slot);
        withFlatmates.set(seat.slot, {
          slot: seat.slot,
          objectId: seat.objectId,
          seat: seat.seat,
          by: seat.by,
          verb: intent.verb,
          phase: 'settled',
          until: Number.POSITIVE_INFINITY,
          near: [],
          dropped: false,
        });
      }
      judged = withFlatmates;
    }
    const done = claimHold(
      judged,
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
    // The flatmates' seats are theirs to keep, in their own list: only the players' are the room's holds.
    const kept = new Map(done.holds);
    for (const slot of flatmateSlots) kept.delete(slot);
    this.#setHolds(flatmateSlots.size === 0 ? done.holds : kept);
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
    this.#watchChores(next);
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

  /**
   * Which chore on the rota a hold is doing, and how long it takes, or null
   * when holding that thing that way is not a chore.
   */
  protected choreOf(
    objectId: string,
    verb: string,
  ): { choreId: string; interactionId: string; minutes: number } | null {
    const object = this.interior()?.objects.find((candidate) => candidate.id === objectId);
    if (object === undefined) return null;
    const def = interactionsForKind(object.kind).find((candidate) => candidate.verb === verb);
    if (def?.chore !== true) return null;
    const chore = CHORES.find((candidate) => candidate.interactionIds.includes(def.id));
    return chore === undefined
      ? null
      : { choreId: chore.id, interactionId: def.id, minutes: def.durationMinutes };
  }

  /** The room's sim time as one number of minutes, for measuring how long a hold has lasted. */
  #simMinute(): number {
    const now = this.#today();
    return now.day * 1440 + now.minuteOfDay;
  }

  /**
   * Keep the list of watched chores in step with the holds: a settled hold
   * on a chore's thing starts a watch, and a hold that ends or changes hands
   * ends it. The watch is of an unbroken hold, so letting go and taking the
   * thing again starts the time again.
   */
  #watchChores(holds: Holds): void {
    for (const [slot, watch] of this.#watched) {
      const hold = holds.get(slot);
      if (hold === undefined || hold.by !== watch.by || hold.verb !== watch.verb) {
        this.#watched.delete(slot);
      }
    }
    if (!this.isFlat) return;
    for (const hold of holds.values()) {
      if (hold.phase !== 'settled' || this.#watched.has(hold.slot)) continue;
      const chore = this.choreOf(hold.objectId, hold.verb);
      if (chore === null) continue;
      this.#watched.set(hold.slot, {
        by: hold.by,
        verb: hold.verb,
        objectId: hold.objectId,
        choreId: chore.choreId,
        interactionId: chore.interactionId,
        until: this.#simMinute() + chore.minutes,
        done: false,
      });
    }
  }

  /**
   * Once a tick: a chore held for as long as it takes is done.
   *
   * The server watched it: the player held the thing, settled, without a
   * break, for the chore's own duration on the room's clock. That is what
   * the wage is paid for, once for that chore on that day of the player's
   * own purse calendar, through the purse. The holder is told either way.
   */
  #finishChores(): void {
    if (this.#watched.size === 0) return;
    const minute = this.#simMinute();
    for (const watch of this.#watched.values()) {
      if (watch.done || minute < watch.until) continue;
      watch.done = true;
      this.#book = choreIntoBook(this.#book, watch);
      this.#publishHousehold();
      void this.#saveHome();
      void this.#payChore(watch);
    }
  }

  /**
   * Once a tick: the flat's household brought up to the room's clock.
   *
   * The jar, the rent day and the dirt are `packages/sim`'s own rules, run
   * here once for the flat. They move when the whole sim minute does, which
   * is as fine as anything reads them. A day that ends is told to everybody
   * in the flat, and paid for where this server pays.
   */
  #stepHousehold(): void {
    if (!this.isFlat) return;
    const now = wholeMinute(this.#today());
    if (now.day === this.#book.clock.day && now.minuteOfDay === this.#book.clock.minuteOfDay) {
      return;
    }
    // With a saved home the purses are asked first, so rent is held here.
    const holdRent = this.#homeId !== null;
    const stepped = stepBook(this.#book, now, this.state.players.size, holdRent);
    this.#book = stepped.book;
    this.#publishHousehold();
    const daysTold = stepped.ended.map((ended) => this.#endDay(ended));
    for (const event of stepped.events) {
      if (event.kind !== 'rent-paid' && event.kind !== 'rent-missed') continue;
      const paid = event.kind === 'rent-paid';
      this.#tellRent({
        day: event.day,
        paid,
        rentMinor: this.#book.household.rentMinor,
        fromJarMinor: paid ? this.#book.household.rentMinor : 0,
        feesPaidMinor: 0,
        shares: new Map(),
        fairMinor: 0,
      });
    }
    if (holdRent && !this.#rentBusy && this.#rentTriedDay !== now.day) {
      if (rentOwing(this.#book) !== null || this.#book.household.lateFeesMinor > 0) {
        // A day's bonus lands before that day's rent is asked for.
        this.#rentBusy = true;
        void Promise.allSettled(daysTold).then(() => this.#collectRent());
      }
    }
    if (
      stepped.ended.length > 0 ||
      Date.now() - this.#homeSavedAt >= HOME_SERVER.saveSeconds * 1000
    ) {
      void this.#saveHome();
    }
  }

  /**
   * Take the owner's saved home for this room, and carry on from where it
   * was left: its jar, its dirt, its rent day and its own clock, which stood
   * still while nobody was home. A home another room is keeping is left
   * alone, and this room's household stays its own.
   */
  async #takeHome(homeId: string, ownerName: string): Promise<void> {
    try {
      const taken = await this.#homes.take(homeId, this.roomId, () => this.#homeState());
      if (taken === 'busy') return;
      this.#homeId = homeId;
      this.#paidIn = [...taken.paidIn];
      this.#members = [...withOwner(taken.members, ownerOf(homeId), ownerName, Date.now())];
      this.#devicesAsTaken = [...taken.devices];
      this.#devicesPlace = taken.place;
      // What a fan was set to is a home's own: another home's list is not this one's.
      const devices = taken.place === this.#home.id ? taken.devices : [];
      // The flat's devices are as they were left: each saved one set again by the sim's own rule.
      if (this.#devices !== null) {
        for (const saved of devices) {
          const kind = this.#devices.devices.find((d) => d.objectId === saved.objectId)?.kind;
          const set = setDevice(
            this.#devices,
            saved.objectId,
            saved.setting,
            kind === 'ac-split' ? saved.targetC : undefined,
          );
          if (set.ok) this.#devices = set.home;
        }
        this.#publishDevices();
      }
      this.#homeSavedAt = Date.now();
      this.#calendar = openCalendar(this.nowMs(), taken.clock);
      const opened = this.#today();
      this.#book = {
        household: { ...createHousehold(taken.household.rentMinor), ...taken.household },
        clock: wholeMinute(opened),
      };
      // Nothing has happened in this room yet: what reads the day starts again from the home's.
      this.#hold = createFlatHold(opened.day);
      this.#holdClock = opened;
      this.#publishCalendar();
      this.#publishHousehold();
    } catch (error) {
      console.error('A saved home could not be taken:', error);
    }
  }

  #homeState(): HomeState {
    return {
      household: storedHousehold(this.#book.household),
      clock: this.#book.clock,
      paidIn: this.#paidIn,
      members: this.#members,
      devices: this.#changedDevices(),
      // Handed back as they came when this room keeps no devices, whichever home they are in.
      place: this.#devices === null ? this.#devicesPlace : this.#home.id,
    };
  }

  /** Save the household, which also renews this room's claim on the home. */
  #saveHome(): Promise<void> {
    const homeId = this.#homeId;
    if (homeId === null) return this.#homeSaving;
    this.#homeSavedAt = Date.now();
    this.#homeSaving = this.#homeSaving.then(async () => {
      if (this.#homeId !== homeId) return;
      try {
        if (await this.#homes.save(homeId, this.roomId, this.#homeState())) return;
        // Another room has the home now. This one's household is its own again.
        this.#homeId = null;
        this.#publishHousehold();
      } catch (error) {
        console.error('A household could not be saved:', error);
      }
    });
    return this.#homeSaving;
  }

  /** Count one payment into the jar, once. False when it was already counted. */
  #countPayment(purseId: string, intentId: string, amountMinor: number): boolean {
    const key = `${purseId}:${intentId}`;
    if (this.#paidIn.includes(key)) return false;
    this.#paidIn.push(key);
    this.#book = payIntoBook(this.#book, amountMinor);
    return true;
  }

  /**
   * Coin that left this purse for this home's jar and was never counted in:
   * the room that took it died before it could. The purse's ledger line is
   * the proof, so it is counted now.
   */
  #countMissed(record: PurseRecord): void {
    const homeId = this.#homeId;
    if (homeId === null) return;
    let found = false;
    for (const paid of jarPaymentsOf(record, homeId, Date.now() - 3_600_000)) {
      found = this.#countPayment(record.playerId, paid.intentId, paid.amountMinor) || found;
    }
    if (!found) return;
    this.#publishHousehold();
    void this.#saveHome();
  }

  /** A player putting their own Coin in the rent jar. */
  async #handleJarPay(client: Client, intent: JarPayIntent): Promise<void> {
    const purseId = this.#purseIds.get(client.sessionId);
    const homeId = this.#homeId;
    const refuse = (code: PurseRefusal): void => {
      const answer: JarPaid = {
        ok: false,
        intentId: intent.intentId,
        code,
        balanceMinor: this.state.players.get(client.sessionId)?.coinsMinor ?? 0,
      };
      client.send(HOUSEHOLD_MESSAGE.jarPaid, answer);
    };
    // A jar that is not saved goes with the room, and the Coin with it.
    if (purseId === undefined || homeId === null || isSessionPurse(purseId)) {
      refuse('not-open');
      return;
    }
    if (
      intent.amountMinor < HOME_SERVER.payInMinMinor ||
      intent.amountMinor > HOME_SERVER.payInMaxMinor
    ) {
      refuse('invalid');
      return;
    }
    let paid: JarPayAnswer;
    try {
      paid = await this.#purse.jarPay(purseId, {
        intentId: intent.intentId,
        homeId,
        amountMinor: intent.amountMinor,
        type: 'jar',
        label: 'Into the rent jar',
      });
    } catch (error) {
      console.error('A payment into the jar failed:', error);
      refuse('invalid');
      return;
    }
    if (!paid.ok) {
      refuse(paid.code);
      return;
    }
    if (this.#homeId === homeId) {
      this.#countPayment(purseId, intent.intentId, paid.amountMinor);
      this.#publishHousehold();
      await this.#saveHome();
    }
    const answer: JarPaid = {
      ok: true,
      intentId: intent.intentId,
      replayed: paid.replayed,
      amountMinor: paid.amountMinor,
      jarMinor: this.#book.household.balance,
      balanceMinor: paid.balanceMinor,
    };
    client.send(HOUSEHOLD_MESSAGE.jarPaid, answer);
  }

  /**
   * Rent day, with a saved home: the jar pays what it can, the home's
   * members split the rest from their own purses whether or not they are
   * in, and only then is the rent taken. Late fees are asked for with the
   * rent when there is enough for both, and by themselves once the rent is
   * up to date. Asked once a sim day while anything is owing.
   */
  async #collectRent(): Promise<void> {
    const homeId = this.#homeId;
    if (homeId === null) {
      this.#rentBusy = false;
      return;
    }
    this.#rentBusy = true;
    const today = this.#book.clock.day;
    this.#rentTriedDay = today;
    try {
      // More than one rent day can be owing; each is asked for in turn until one is missed.
      for (let round = 0; round < 4; round += 1) {
        const due = rentOwing(this.#book);
        const fees = this.#book.household.lateFeesMinor;
        if (due === null && fees <= 0) break;
        const rent = due === null ? 0 : this.#book.household.rentMinor;
        const jar = this.#book.household.balance;

        const payers: RentPayer[] = [];
        for (const member of this.#members) {
          const balanceMinor = await this.#purse.read(member.purseId).then(balanceOf, () => 0);
          payers.push({ id: member.purseId, balanceMinor });
        }
        // Rent and fees together if there is enough for both; else the rent alone.
        const wanted = due === null ? [fees] : [rent + fees, rent];
        let split: RentSplit | null = null;
        let covered = false;
        for (const target of wanted) {
          if (target <= jar) {
            covered = true;
            break;
          }
          split = splitRent(target - jar, payers);
          if (split !== null) {
            covered = true;
            break;
          }
        }

        const shares = new Map<string, number>();
        for (const share of split?.shares ?? []) {
          if (share.amountMinor <= 0) continue;
          const intentId = `rent:${homeId}:${String(due ?? 'fees')}:${String(today)}`;
          const paid = await this.#purse.jarPay(share.id, {
            intentId,
            homeId,
            amountMinor: share.amountMinor,
            type: 'rent',
            label:
              share.amountMinor > (split?.fairMinor ?? 0)
                ? 'Rent, your share and a bit of somebody else’s'
                : 'Rent, your share',
          });
          if (!paid.ok) continue;
          this.#countPayment(share.id, intentId, paid.amountMinor);
          shares.set(share.id, paid.amountMinor);
        }
        const collected = [...shares.values()].reduce((sum, amount) => sum + amount, 0);

        let paid = covered;
        if (due !== null) {
          const settled = settleRent(this.#book);
          this.#book = settled.book;
          paid = settled.events.some((event) => event.kind === 'rent-paid' && event.day === due);
        }
        const cleared = payFees(this.#book);
        this.#book = cleared.book;
        const spent = (paid ? rent : 0) + cleared.paidMinor;
        this.#tellRent({
          day: due ?? today,
          paid,
          rentMinor: rent,
          fromJarMinor: Math.max(0, spent - collected),
          feesPaidMinor: cleared.paidMinor,
          shares,
          fairMinor: split?.fairMinor ?? 0,
        });
        // Another round only for another rent day: fees that could not ride along wait for tomorrow.
        if (!paid || due === null || rentOwing(this.#book) === null) break;
      }
    } catch (error) {
      console.error('Rent could not be collected:', error);
    } finally {
      this.#rentBusy = false;
      this.#publishHousehold();
      void this.#saveHome();
    }
  }

  /** Tell everybody in the flat how a rent day went. `shares` is by purse. */
  #tellRent(told: {
    readonly day: number;
    readonly paid: boolean;
    readonly rentMinor: number;
    readonly fromJarMinor: number;
    readonly feesPaidMinor: number;
    readonly shares: ReadonlyMap<string, number>;
    readonly fairMinor: number;
  }): void {
    const { household } = this.#book;
    for (const client of this.clients) {
      const purseId = this.#purseIds.get(client.sessionId);
      const done: RentDone = {
        day: told.day,
        paid: told.paid,
        rentMinor: told.rentMinor,
        fromJarMinor: told.fromJarMinor,
        shareMinor: purseId === undefined ? 0 : (told.shares.get(purseId) ?? 0),
        fairMinor: told.fairMinor,
        feesPaidMinor: told.feesPaidMinor,
        lateFeesMinor: household.lateFeesMinor,
        jarMinor: household.balance,
      };
      client.send(HOUSEHOLD_MESSAGE.rentDone, done);
    }
  }

  #publishHousehold(): void {
    const { household } = this.#book;
    const shown = this.state.household;
    const live = this.#purse.keepsHousehold;
    const cleanliness = Math.round(household.cleanliness);
    const saved = this.#homeId !== null;
    if (shown.live !== live) shown.live = live;
    if (shown.saved !== saved) shown.saved = saved;
    if (shown.jarMinor !== household.balance) shown.jarMinor = household.balance;
    if (shown.cleanliness !== cleanliness) shown.cleanliness = cleanliness;
    if (shown.rentMinor !== household.rentMinor) shown.rentMinor = household.rentMinor;
    if (shown.rentPaidThroughDay !== household.rentPaidThroughDay) {
      shown.rentPaidThroughDay = household.rentPaidThroughDay;
    }
    if (shown.lateFeesMinor !== household.lateFeesMinor) {
      shown.lateFeesMinor = household.lateFeesMinor;
    }
    if (shown.choresDone !== household.choresDone) shown.choresDone = household.choresDone;
    this.#publishMembers();
  }

  /** The list of who lives here, rewritten only when it or who is in the room has changed. */
  #publishMembers(): void {
    const shown = this.state.household.members;
    const sessionOf = new Map<string, string>();
    for (const [sessionId, purseId] of this.#purseIds) sessionOf.set(purseId, sessionId);
    const ownerId = this.#homeId === null ? '' : ownerOf(this.#homeId);
    const next = (this.#homeId === null ? [] : this.#members).map((member) => ({
      key: memberKey(member.purseId),
      name: member.name,
      isOwner: member.purseId === ownerId,
      sessionId: sessionOf.get(member.purseId) ?? '',
    }));
    const same =
      shown.length === next.length &&
      next.every((member, index) => {
        const was = shown[index];
        return (
          was !== undefined &&
          was.key === member.key &&
          was.name === member.name &&
          was.isOwner === member.isOwner &&
          was.sessionId === member.sessionId
        );
      });
    if (same) return;
    shown.clear();
    for (const member of next) {
      const view = new MemberView();
      view.key = member.key;
      view.name = member.name;
      view.isOwner = member.isOwner;
      view.sessionId = member.sessionId;
      shown.push(view);
    }
  }

  /** Moving in, moving out, and the owner moving somebody out. */
  async #handleHome(
    client: Client,
    what: 'joined' | 'left' | 'removed',
    removeKey?: string,
  ): Promise<void> {
    const answer = (result: HomeAnswer): void => {
      client.send(HOUSEHOLD_MESSAGE.homeAnswer, result);
    };
    const homeId = this.#homeId;
    const purseId = this.#purseIds.get(client.sessionId);
    const player = this.state.players.get(client.sessionId);
    if (homeId === null || purseId === undefined || player === undefined) {
      answer({ ok: false, code: 'not-saved' });
      return;
    }
    const ownerId = ownerOf(homeId);
    let moved: Moved;
    if (what === 'joined') {
      const ownerHome = [...this.#purseIds.values()].includes(ownerId);
      moved = moveIn(
        this.#members,
        { purseId, name: player.name, lasting: !isSessionPurse(purseId) },
        ownerHome,
        Date.now(),
      );
    } else if (what === 'left') {
      moved = moveOut(this.#members, purseId, ownerId, rentOwing(this.#book) !== null);
    } else {
      moved = remove(this.#members, purseId, removeKey ?? '', ownerId);
    }
    if (!moved.ok) {
      answer(moved);
      return;
    }
    this.#members = [...moved.members];
    this.#publishMembers();
    await this.#saveHome();
    answer({ ok: true, what, members: this.#members.length });
  }

  /**
   * A sim day has ended in this flat. Everybody in it is told, and a clean
   * day's bonus goes to each player who was here for enough of it, once for
   * their own purse's day, through the purse.
   */
  async #endDay(ended: DayEnded): Promise<void> {
    const dayStart = ended.day * 1440;
    const dayEnd = dayStart + 1440;
    for (const client of [...this.clients]) {
      const sessionId = client.sessionId;
      const purseId = this.#purseIds.get(sessionId);
      const since = this.#arrived.get(sessionId);
      const present = since === undefined ? 0 : dayEnd - Math.max(dayStart, since);
      let amountMinor = 0;
      if (ended.clean && purseId !== undefined && present >= PURSE_SERVER.dayBonusPresentMinutes) {
        try {
          amountMinor = (await this.#purse.seenDay(purseId))?.amountMinor ?? 0;
        } catch (error) {
          console.error('A day bonus could not be paid:', error);
        }
      }
      const done: DayDone = {
        day: ended.day,
        clean: ended.clean,
        paid: amountMinor > 0,
        amountMinor,
      };
      client.send(HOUSEHOLD_MESSAGE.dayDone, done);
    }
  }

  async #payChore(watch: WatchedChore): Promise<void> {
    const purseId = this.#purseIds.get(watch.by);
    let amountMinor = 0;
    if (purseId !== undefined) {
      try {
        const entry = await this.#purse.seenChore(purseId, {
          choreId: watch.choreId,
          objectId: watch.objectId,
        });
        amountMinor = entry?.amountMinor ?? 0;
      } catch (error) {
        console.error('A watched chore could not be paid:', error);
      }
    }
    const done: ChoreDone = {
      objectId: watch.objectId,
      choreId: watch.choreId,
      paid: amountMinor > 0,
      amountMinor,
    };
    this.clients.find((other) => other.sessionId === watch.by)?.send(HOLD_MESSAGE.choreDone, done);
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
        this.#poseLimits(client.sessionId),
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
   * Send Coin to the raccoon in front of you.
   *
   * The order is the rules' order: look, decide, then take the coins from
   * the sender's purse and owe them to the receiver's in one write
   * (`Purse.give`). The amount the client named is the only number that
   * crosses, and it is checked against the balance inside that write. Both
   * must spend a purse that lasts: a visit's pocket money is not Coin.
   *
   * Off unless the server was started with `PURSE_SEND_COIN=1`.
   */
  async #sendCoin(
    client: Client,
    intent: { requestId: string; to: string; amountMinor: number },
  ): Promise<void> {
    const refuse = (code: CoinRefusal): void => {
      const result: CoinResult = { ok: false, requestId: intent.requestId, code };
      client.send(PRESENCE_MESSAGE.coinResult, result);
    };
    // Before anything is looked up: a client that hides its button is not a rule.
    if (!this.sendsCoin()) {
      refuse('unavailable');
      return;
    }
    const fromId = client.sessionId;
    const answerKey = `${fromId}:${intent.requestId}`;
    const answered = this.#coinAnswers.get(answerKey);
    if (answered !== undefined) {
      client.send(PRESENCE_MESSAGE.coinResult, answered);
      return;
    }

    const giver = this.state.players.get(fromId);
    const taker = this.state.players.get(intent.to);
    if (!giver) return;
    const lasting = (sessionId: string): string | null => {
      const purseId = this.#purseIds.get(sessionId);
      return purseId === undefined || isSessionPurse(purseId) ? null : purseId;
    };
    const fromPurse = lasting(fromId);
    // One id for both ends of the transfer: the giver's line and the taker's.
    const transferId = `coin-${fromPurse ?? ''}-${intent.requestId}`;
    if (fromPurse !== null) {
      // This press may have gone through before, in a room that is gone.
      const past = await this.#pastTransfer(fromPurse, transferId);
      if (past === null) {
        refuse('failed');
        return;
      }
      if (past !== undefined) {
        const paidTo = lasting(intent.to)?.toLowerCase();
        if (past.amountMinor !== intent.amountMinor || (paidTo ?? past.to) !== past.to) {
          refuse('failed');
          return;
        }
        client.send(PRESENCE_MESSAGE.coinResult, {
          ok: true,
          requestId: intent.requestId,
          to: intent.to,
          amountMinor: past.amountMinor,
          balanceMinor: giver.coinsMinor,
        } satisfies CoinResult);
        return;
      }
    }
    const toPurse = lasting(intent.to);
    const now = Date.now();
    const fromSocial = this.#social.get(fromId);
    const toSocial = this.#social.get(intent.to);
    const verdict = reviewCoinSend({
      fromId,
      toId: intent.to,
      toPresent: taker !== undefined && taker.connected,
      fromPurse,
      toPurse,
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
    if (fromPurse === null || toPurse === null) return;

    // Stamped before the write, so a second tap during it is `too-soon`.
    this.#lastCoin.set(fromId, now);

    const mark = { intentId: transferId, type: 'coin', id: 'send', count: 1 };
    type Taken = { ok: true; leftMinor: number } | { ok: false; code: CoinRefusal };
    let result: CoinResult;
    let landed = false;
    try {
      const gave = await this.#purse.give<Taken>(fromPurse, (record) => {
        const wallet = record.till.holdings.wallet;
        // Written a moment ago from another room: asked again, it is answered from the record.
        if (transferOf(record, transferId) !== undefined) {
          return { answer: { ok: false, code: 'too-soon' } };
        }
        if (wallet.balanceMinor < intent.amountMinor)
          return { answer: { ok: false, code: 'short' } };
        const paid = debit(
          wallet,
          intent.amountMinor,
          'transfer-out',
          'Coin',
          this.#walletClock(),
          toPurse.toLowerCase(),
        );
        if (!paid.ok) return { answer: { ok: false, code: 'failed' } };
        const owed = [
          ...record.owed,
          {
            transferId,
            to: toPurse,
            amountMinor: intent.amountMinor,
            note: 'Coin',
            type: 'coin',
            id: 'send',
          },
        ];
        return {
          answer: { ok: true, leftMinor: paid.wallet.balanceMinor },
          next: adopt(record, { wallet: paid.wallet, owed }, mark, now),
        };
      });
      landed = gave.takerBalanceMinor !== null;
      result = gave.answer.ok
        ? {
            ok: true,
            requestId: intent.requestId,
            to: intent.to,
            amountMinor: intent.amountMinor,
            balanceMinor: gave.answer.leftMinor,
          }
        : { ok: false, requestId: intent.requestId, code: gave.answer.code };
    } catch (error) {
      console.error('A send of Coin could not be written:', error);
      refuse('failed');
      return;
    }
    this.#coinAnswers.set(answerKey, result);
    while (this.#coinAnswers.size > MAX_COIN_ANSWERS) {
      const oldest = this.#coinAnswers.keys().next();
      if (oldest.done) break;
      this.#coinAnswers.delete(oldest.value);
    }
    client.send(PRESENCE_MESSAGE.coinResult, result);
    // Not there yet is not told as there: it shows in their purse when it is.
    if (!result.ok || !landed) return;
    const receiver = this.clients.find((other) => other.sessionId === intent.to);
    receiver?.send(PRESENCE_MESSAGE.coinReceived, {
      from: fromId,
      name: giver.name,
      amountMinor: intent.amountMinor,
    });
  }

  /** What a press moved before now; undefined for nothing, null when the purse cannot be read. */
  async #pastTransfer(
    purseId: string,
    transferId: string,
  ): Promise<PastTransfer | undefined | null> {
    try {
      return transferOf(await this.#purse.read(purseId), transferId);
    } catch (error) {
      console.error('A purse could not be read for a press:', error);
      return null;
    }
  }

  /**
   * Which purse this player spends, and its record.
   *
   * An account's if Supabase says who they are; a guest's if the secret is
   * the one that purse was opened with; otherwise, in a flat, pocket money
   * for this visit only. In a shared place a player with no purse of their
   * own has none: nothing is spent there, and a balance the game would
   * never honour is not shown (audit 2026-12-09, finding 13).
   */
  async #purseFor(
    sessionId: string,
    profile: string | null,
    guest: PresenceJoin['guest'],
  ): Promise<PurseRecord | null> {
    try {
      if (profile !== null) return await this.#purse.arrive(accountPlayerId(profile));
      if (guest !== undefined && (await this.#purse.isGuest(guest.playerId, guest.secret))) {
        return await this.#purse.arrive(guest.playerId);
      }
    } catch (error) {
      // The store did not answer. They still get in, on pocket money.
      console.error('Could not read a purse on join:', error);
    }
    return this.isFlat ? this.#purse.openVisit(sessionId) : null;
  }

  /** Where a joining raccoon first stands: where it says, within reason. */
  #firstPose(pose: Pose): HeldPose | null {
    return acceptPose(null, { ...pose, seq: 0 }, Date.now(), this.#poseLimits());
  }

  override async onDispose(): Promise<void> {
    roomClosed(this);
    // The household is handed back last thing, so the next room finds it as it was left.
    const homeId = this.#homeId;
    if (homeId !== null) {
      await this.#saveHome();
      await this.#homes.release(homeId, this.roomId).catch((error: unknown) => {
        console.error('A home could not be let go:', error);
      });
    }
    this.#stopPurse?.();
    this.#stopPurse = null;
    // Pocket money for visits still open goes with the room.
    for (const purseId of this.#purseIds.values()) this.#purse.closeVisit(purseId);
  }

  /** Close an empty flat after the grace, unless somebody walks in first. */
  #armEmptyGrace(): void {
    this.#emptyTimer?.clear();
    this.#emptyTimer = this.clock.setTimeout(() => {
      if (this.state.players.size === 0) void this.disconnect();
    }, MULTIPLAYER.houseEmptyGraceSeconds * 1000);
  }

  override async onJoin(client: Client, options: unknown): Promise<void> {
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
    const instead = this.isFlat ? this.#homeInstead(join.home) : null;
    /*
     * A client from before homes had names draws the present flat and could
     * not be told otherwise: it would walk one home's rooms in another's.
     */
    if (instead !== null && join.home === undefined) {
      throw new Error('This flat needs a newer version of the game. Refresh to come in.');
    }
    // Where they stand is a spot on the floor their client draws: on another home's it means nothing.
    const first = join.pose === undefined || instead !== null ? null : this.#firstPose(join.pose);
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

    /*
     * Who they are and what they have, before they are in the room: so the
     * first thing anybody sees of them is their own purse and their own
     * clothes, and there is no moment in which they could spend the wrong one.
     */
    const profile = await this.#coin.identify(join.accessToken);
    const record = await this.#purseFor(client.sessionId, profile, join.guest);
    // The first raccoon through the door is whose flat it is: their home is
    // the household this room keeps. Everybody after waits for that to settle.
    if (this.isFlat && this.#homeTaking === null) {
      this.#homeTaking =
        record !== null && !isSessionPurse(record.playerId) && this.#purse.keepsHousehold
          ? this.#takeHome(homeIdOf(record.playerId), join.name)
          : Promise.resolve();
    }
    await this.#homeTaking;

    const { spawnPoints } = this.#home;
    const spawn = spawnPoints[this.#nextSpawn % spawnPoints.length];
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
    this.#arrived.set(client.sessionId, this.#simMinute());
    this.#arrivals.set(client.sessionId, arriveAt(this.nowMs(), player.x, player.z));

    if (profile !== null) player.signedIn = true;
    if (record !== null) {
      this.#purseIds.set(client.sessionId, record.playerId);
      this.#purses.set(client.sessionId, record);
      player.coinsMinor = balanceOf(record);
      player.takesCoin = !isSessionPurse(record.playerId);
      player.worn.push(...Object.values(wornOf(record)));
      this.#countMissed(record);
      // A member's name on the list is the one they last walked in under.
      this.#members = this.#members.map((member) =>
        member.purseId === record.playerId ? { ...member, name: join.name } : member,
      );
      this.#publishMembers();
      // The spin is the server's: a dealt raccoon is the one they are.
      if (record.spin.last !== null) player.characterId = record.spin.last.characterId;
    }
    this.#social.set(client.sessionId, freshSocial(Date.now()));
    this.#chat.set(client.sessionId, freshChat());
    player.openTo = 'anyone';

    this.state.players.set(client.sessionId, player);
    // A flatmate this player is playing is not simulated as well.
    this.#recastFlatmates();
    void this.#publishMetadata();
    if (instead !== null) client.send(HOME_MESSAGE.instead, instead);
  }

  /** What to tell a joiner whose client would draw another home than this; null when it is this one. */
  #homeInstead(wished: string | undefined): HomeInstead | null {
    const asked = wished ?? PRESENT_HOME.id;
    if (asked === this.#home.id) return null;
    const why = this.servedHome(asked) === null ? 'not-served' : 'already-open';
    return { asked, home: this.#home.id, why };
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
      ...(this.isFlat ? { home: this.#home.id } : { area: this.locationId }),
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
    // A visit's pocket money goes with the visit. A purse that lasts stays
    // where it is kept; only this room's copy of it is dropped.
    const purseId = this.#purseIds.get(sessionId);
    if (purseId !== undefined) this.#purse.closeVisit(purseId);
    this.#purseIds.delete(sessionId);
    this.#publishMembers();
    this.#arrived.delete(sessionId);
    this.#arrivals.delete(sessionId);
    if (this.#sheet?.sessionId === sessionId) this.#sheet = null;
    this.#recastFlatmates();
    this.#purses.delete(sessionId);
    this.#nightAnswers.delete(sessionId);
    this.#social.delete(sessionId);
    this.#chat.delete(sessionId);
    this.#leaveGroups(sessionId, null);
    this.#poses.delete(sessionId);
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

    const object = this.interior()?.objects.find((o) => o.id === objectId);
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
   * The purse, for its owner: asked for once the client is listening, and
   * sent again by `#purseChanged` after every write.
   */
  #wirePurse(): void {
    this.#on(PURSE_MESSAGE.ask, purseAskSchema, (client) => {
      const record = this.#purses.get(client.sessionId);
      if (record !== undefined) client.send(PURSE_MESSAGE.purse, purseViewOf(record));
    });
    /*
     * The same four requests the HTTP routes take, with the same schemas,
     * into the same purse methods. A room is one more way to reach the
     * purse, not a second purse. Whose it is comes from the connection.
     */
    this.#on(PURSE_MESSAGE.intent, purseIntentSchema, (client, data) => {
      this.#answerPurse(client, PURSE_MESSAGE.answer, data.intentId, (purseId) =>
        this.#purse.intent(purseId, data),
      );
    });
    this.#on(PURSE_MESSAGE.claimLocal, purseClaimLocalSchema, (client, data) => {
      this.#answerPurse(client, PURSE_MESSAGE.answer, data.intentId, (purseId) =>
        this.#purse.claimLocal(purseId, data),
      );
    });
    this.#on(PURSE_MESSAGE.wear, purseWearSchema, (client, data) => {
      this.#answerPurse(client, PURSE_MESSAGE.wornAnswer, data.intentId, (purseId) =>
        this.#purse.wear(purseId, data.itemId),
      );
    });
    this.#on(PURSE_MESSAGE.takeOff, purseTakeOffSchema, (client, data) => {
      this.#answerPurse(client, PURSE_MESSAGE.wornAnswer, data.intentId, (purseId) =>
        this.#purse.takeOff(purseId, data.slot),
      );
    });
  }

  /** The character spin, over the room: the same three calls the routes make. */
  #wireSpin(): void {
    const spin = (client: Client, name: string, ask: (purseId: string) => Promise<unknown>) => {
      const purseId = this.#purseIds.get(client.sessionId);
      // A visit has no account to deal a raccoon to.
      if (purseId === undefined || isSessionPurse(purseId)) {
        client.send(name, null);
        return;
      }
      ask(purseId)
        .then((answer) => {
          client.send(name, answer);
        })
        .catch((error: unknown) => {
          console.error('A spin request failed in a room:', error);
          client.send(name, null);
        });
    };
    this.#on(SPIN_MESSAGE.state, spinBeginSchema, (client) => {
      spin(client, SPIN_MESSAGE.stateAnswer, (purseId) => this.#purse.spinState(purseId));
    });
    this.#on(SPIN_MESSAGE.begin, spinBeginSchema, (client) => {
      spin(client, SPIN_MESSAGE.beginAnswer, (purseId) => this.#purse.spinBegin(purseId));
    });
    this.#on(SPIN_MESSAGE.reveal, spinRevealSchema, (client, data) => {
      spin(client, SPIN_MESSAGE.revealAnswer, (purseId) =>
        this.#purse.spinReveal(purseId, data.clientSeed),
      );
    });
  }

  /**
   * Put one request to the purse and send its answer to the asker. A null
   * answer means the purse could not be written: nothing moved, and the same
   * intent id may be sent again.
   */
  #answerPurse(
    client: Client,
    name: string,
    intentId: string,
    ask: (purseId: string) => Promise<unknown>,
  ): void {
    const purseId = this.#purseIds.get(client.sessionId);
    // A visit's pocket money buys nothing to keep: there is nowhere to keep it.
    if (purseId === undefined || isSessionPurse(purseId)) {
      client.send(name, { intentId, answer: null });
      return;
    }
    ask(purseId)
      .then((answer) => {
        client.send(name, { intentId, answer });
      })
      .catch((error: unknown) => {
        console.error('A purse request failed in a room:', error);
        client.send(name, { intentId, answer: null });
      });
  }

  /**
   * A purse was written, here or over HTTP. Everybody in this room spending
   * that purse has their copy replaced, their balance and clothes redrawn
   * for the room, and their own view sent to them alone.
   */
  #purseChanged(record: PurseRecord): void {
    for (const [sessionId, purseId] of this.#purseIds) {
      if (purseId !== record.playerId) continue;
      this.#purses.set(sessionId, record);
      const player = this.state.players.get(sessionId);
      if (!player) continue;
      const balance = balanceOf(record);
      if (player.coinsMinor !== balance) player.coinsMinor = balance;
      const dealt = record.spin.last?.characterId;
      if (dealt !== undefined && player.characterId !== dealt) {
        player.characterId = dealt;
        void this.#publishMetadata();
      }
      const worn = Object.values(wornOf(record));
      const shown = [...player.worn];
      if (shown.length !== worn.length || shown.some((itemId, i) => itemId !== worn[i])) {
        player.worn.splice(0, player.worn.length, ...worn);
      }
      this.clients
        .find((other) => other.sessionId === sessionId)
        ?.send(PURSE_MESSAGE.purse, purseViewOf(record));
    }
  }

  /**
   * Run one money rule against a player's purse and write what it decides.
   *
   * The rule is handed the record as the store holds it now, not this
   * room's copy, so a till press over HTTP a moment ago is already in it.
   * Undefined means the purse could not be read or written: nothing moved,
   * and the caller says nothing rather than something untrue.
   */
  async #withPurse<A>(
    sessionId: string,
    decide: (record: PurseRecord) => Decision<A>,
  ): Promise<A | undefined> {
    const purseId = this.#purseIds.get(sessionId);
    if (purseId === undefined) return undefined;
    try {
      return await this.#purse.apply(purseId, decide);
    } catch (error) {
      console.error('A purse write failed in a room:', error);
      return undefined;
    }
  }

  /** The record a rule's result becomes, or undefined when it changed nothing. */
  #written(record: PurseRecord, change: Change, mark: Omit<Mark, 'at'>): PurseRecord | undefined {
    const same =
      (change.wallet === undefined || change.wallet === record.till.holdings.wallet) &&
      (change.flat === undefined || change.flat === record.flat);
    return same ? undefined : adopt(record, change, mark, Date.now());
  }

  /** Ledger lines a rule produced on a copy, written onto the purse as it now stands. */
  async #replayOnPurse(
    sessionId: string,
    lines: readonly Txn[],
    mark: Omit<Mark, 'at'>,
  ): Promise<void> {
    if (lines.length === 0) return;
    await this.#withPurse<null>(sessionId, (record) => {
      let wallet = record.till.holdings.wallet;
      const clock = this.#walletClock();
      for (const line of lines) {
        const moved = isIncoming(line.kind)
          ? credit(wallet, line.amountMinor, 'earn', line.note, clock)
          : debit(wallet, line.amountMinor, 'spend', line.note, clock);
        // A charge the purse can no longer cover is not taken.
        if (moved.ok) wallet = moved.wallet;
      }
      const next = this.#written(record, { wallet }, mark);
      return next === undefined ? { answer: null } : { answer: null, next };
    });
  }

  /**
   * Carry one gift, or say why not.
   *
   * The order reads as the rules do: look, take from the giver, give to the
   * taker, tell everyone. The amount is never in scope until the review has
   * handed one back. Taking the coins and owing them to the taker is one
   * write to the giver's purse, so they are never taken and not given.
   */
  async #handleGift(client: Client, intent: GiftIntent): Promise<void> {
    // The flat's pocket money stays in the flat. Strangers move real Coin.
    if (!this.isFlat) return;
    // A priced gift is Coin sent to another player: the same switch, before anything is read.
    // And a client that names no press cannot be answered twice the same way: its retry would pay again.
    const { to: toId, giftId, requestId } = intent;
    if (!this.sendsCoin() || requestId === undefined) {
      this.#refuse(client, 'gift', 'unavailable');
      return;
    }
    const fromId = client.sessionId;
    const giver = this.state.players.get(fromId);
    const taker = this.state.players.get(toId);
    const fromPurse = this.#purseIds.get(fromId);
    if (!giver || this.#socialOf(fromId) === undefined || fromPurse === undefined) return;
    const transferId = `gift-${fromPurse}-${requestId}`;
    // This press may have gone through before, here or in a room that is gone.
    const past = await this.#pastTransfer(fromPurse, transferId);
    const paidTo = this.#purseIds.get(toId)?.toLowerCase();
    const other =
      past !== null &&
      past !== undefined &&
      (past.id !== giftId || (paidTo ?? past.to) !== past.to);
    // Unreadable, or this id was a different gift or for somebody else.
    if (past === null || other) {
      this.#refuse(client, 'gift', 'failed');
      return;
    }
    if (past !== undefined) {
      // Told to the giver alone: nothing has moved for anybody else to see.
      const again: SimEvent = {
        kind: 'gift',
        from: fromId,
        to: toId,
        giftId,
        amountMinor: past.amountMinor,
        fromBalanceMinor: giver.coinsMinor,
        toBalanceMinor: taker?.coinsMinor ?? 0,
      };
      client.send(SERVER_MESSAGE.simEvents, [again]);
      return;
    }
    const toPurse = this.#purseIds.get(toId);
    const toRecord = this.#purses.get(toId);
    if (!taker || toPurse === undefined || toRecord === undefined) {
      this.#refuse(client, 'gift', 'gone');
      return;
    }
    // Two tabs of one account are one purse: nothing to give.
    if (fromPurse === toPurse) {
      this.#refuse(client, 'gift', 'self');
      return;
    }
    // A visit's pocket money never reaches a purse that lasts: `mayGive`.
    if (!mayGive(fromPurse, toPurse)) {
      this.#refuse(client, 'gift', 'closed');
      return;
    }
    // One gift at a time from each player, so the cooldown is read after the last one landed.
    if (this.#giving.has(fromId)) {
      this.#refuse(client, 'gift', 'too-soon');
      return;
    }
    this.#giving.add(fromId);
    try {
      const now = Date.now();
      const mark = {
        intentId: transferId,
        type: 'gift',
        id: giftId,
        count: 1,
      };
      type Taken =
        { ok: true; amountMinor: number; leftMinor: number } | { ok: false; code: SocialRefusal };
      let gave: { answer: Taken; takerBalanceMinor: number | null };
      try {
        gave = await this.#purse.give<Taken>(fromPurse, (record) => {
          const fromSocial = this.#socialOf(fromId);
          if (fromSocial === undefined) return { answer: { ok: false, code: 'gone' } };
          // Written a moment ago from another room: asked again, it is answered from the record.
          if (transferOf(record, transferId) !== undefined) {
            return { answer: { ok: false, code: 'too-soon' } };
          }
          const wallet = record.till.holdings.wallet;
          const verdict = reviewGift({
            giftId,
            fromId,
            toId,
            from: fromSocial,
            to: this.#socialOf(toId),
            wallet,
            apartMetres: Math.hypot(giver.x - taker.x, giver.z - taker.z),
            now,
          });
          if (!verdict.ok) return { answer: { ok: false, code: verdict.code } };
          const moved = carryGift(verdict.gift, wallet, toRecord.till.holdings.wallet, now);
          if (!moved.ok) return { answer: { ok: false, code: moved.code } };
          // Taken and owed in the one write: `Purse.give`.
          const owed = [
            ...record.owed,
            {
              transferId: mark.intentId,
              to: toPurse,
              amountMinor: moved.amountMinor,
              note: verdict.gift.note,
              type: 'gift',
              id: giftId,
            },
          ];
          return {
            answer: {
              ok: true,
              amountMinor: moved.amountMinor,
              leftMinor: moved.from.balanceMinor,
            },
            next: adopt(record, { wallet: moved.from, owed }, mark, now),
          };
        });
      } catch (error) {
        console.error('A gift could not be written:', error);
        this.#refuse(client, 'gift', 'failed');
        return;
      }
      const taken = gave.answer;
      if (!taken.ok) {
        this.#refuse(client, 'gift', taken.code);
        return;
      }
      // Owed and not there yet: what they have is what they had.
      const given = gave.takerBalanceMinor ?? balanceOf(toRecord);

      const fromSocial = this.#socialOf(fromId);
      if (fromSocial !== undefined) {
        this.#social.set(fromId, noteGift(fromSocial, toId, taken.amountMinor, now));
      }
      this.#emit([
        {
          kind: 'gift',
          from: fromId,
          to: toId,
          giftId,
          amountMinor: taken.amountMinor,
          fromBalanceMinor: taken.leftMinor,
          toBalanceMinor: given,
        },
      ]);
    } finally {
      this.#giving.delete(fromId);
    }
  }

  /**
   * Buy one vehicle, with the price read here and nowhere else.
   *
   * `buyVehicle` is pure: it is handed this player's holdings and garage
   * and returns both, or a refusal with a sentence in it. Nothing is written
   * until it says yes, so a refused purchase leaves the player exactly as
   * they were, and a repeat of the same request id returns the first result
   * without touching the purse.
   */
  async #handleBuyVehicle(client: Client, kindId: string, requestId: string): Promise<void> {
    // A flat's rule, sold in a flat. A shared place sells nothing (finding 13).
    if (!this.isFlat) return;
    const done = await this.#withPurse<ReturnType<typeof buyVehicle>>(
      client.sessionId,
      (record) => {
        const result = buyVehicle(
          { wallet: record.till.holdings.wallet, inventory: emptyInventory() },
          record.flat.garage,
          kindId,
          this.#walletClock(),
          requestId,
        );
        if (!result.ok) return { answer: result };
        const next = this.#written(
          record,
          { wallet: result.holdings.wallet, flat: { ...record.flat, garage: result.garage } },
          { intentId: requestId, type: 'vehicle', id: kindId, count: 1 },
        );
        return next === undefined ? { answer: result } : { answer: result, next };
      },
    );
    if (done === undefined) return;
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

  /** What everybody else in the room holds of one kind, for rules that count the room. */
  #othersHold<T>(sessionId: string, pick: (record: PurseRecord) => readonly T[]): T[] {
    const out: T[] = [];
    for (const [other, record] of this.#purses) {
      if (other !== sessionId) out.push(...pick(record));
    }
    return out;
  }

  /**
   * Sell one ticket for a night out. Nothing is written until `sellTicket`
   * says yes; a repeat request id moves nothing.
   */
  async #handleBuyTicket(client: Client, eventId: string, requestId: string): Promise<void> {
    const code = this.#code;
    if (!this.isFlat || code === null) return;
    const sessionId = client.sessionId;
    const answer = await this.#withPurse<ReturnType<typeof sellTicket>>(sessionId, (record) => {
      const sold = sellTicket({
        wallet: record.till.holdings.wallet,
        tickets: record.flat.tickets,
        roomTickets: [
          ...record.flat.tickets,
          ...this.#othersHold(sessionId, (other) => other.flat.tickets),
        ],
        eventId,
        requestId,
        clock: this.#today(),
        seed: seedFromString(code),
      });
      if (!sold.ok) return { answer: sold };
      const next = this.#written(
        record,
        { wallet: sold.wallet, flat: { ...record.flat, tickets: sold.tickets } },
        { intentId: requestId, type: 'ticket', id: eventId, count: 1 },
      );
      return next === undefined ? { answer: sold } : { answer: sold, next };
    });
    if (answer === undefined) return;
    client.send(
      answer.ok ? SERVER_MESSAGE.ticketBought : SERVER_MESSAGE.ticketRefused,
      answer.message,
    );
  }

  /**
   * Serve one order at a counter. Nothing is written until `serveOrder`
   * says yes, and the client shows the receipt only when `counterServed`
   * arrives.
   */
  async #handleOrderAtCounter(
    client: Client,
    order: { brandId: string; lineId: string; count: number; requestId: string },
  ): Promise<void> {
    if (!this.isFlat) return;
    const answer = await this.#withPurse<ReturnType<typeof serveOrder>>(
      client.sessionId,
      (record) => {
        const served = serveOrder({
          wallet: record.till.holdings.wallet,
          receipts: record.flat.counter,
          ...order,
          clock: this.#today(),
        });
        if (!served.ok) return { answer: served };
        const next = this.#written(
          record,
          { wallet: served.wallet, flat: { ...record.flat, counter: served.receipts } },
          { intentId: order.requestId, type: 'counter', id: order.lineId, count: order.count },
        );
        return next === undefined ? { answer: served } : { answer: served, next };
      },
    );
    if (answer === undefined) return;
    client.send(
      answer.ok ? SERVER_MESSAGE.counterServed : SERVER_MESSAGE.counterRefused,
      answer.message,
    );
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

  /** The door: `atTheDoor` decides, and only a yes writes the purse. Flats only, as tickets. */
  async #handleEnterVenue(client: Client, intent: EnterVenueIntent): Promise<void> {
    const code = this.#code;
    if (!this.isFlat || code === null) return;
    if (this.#repeatAnswer(client, intent.requestId)) return;
    const outcome = await this.#withPurse<ReturnType<typeof atTheDoor>>(
      client.sessionId,
      (record) => {
        const door = atTheDoor({
          wallet: record.till.holdings.wallet,
          admissions: record.flat.admissions,
          tickets: record.flat.tickets,
          venueId: intent.venueId,
          wearing: intent.wearing,
          requestId: intent.requestId,
          clock: this.#today(),
          seed: seedFromString(code),
        });
        if (!door.ok) return { answer: door };
        const next = this.#written(
          record,
          { wallet: door.wallet, flat: { ...record.flat, admissions: door.admissions } },
          { intentId: intent.requestId, type: 'door', id: intent.venueId, count: 1 },
        );
        return next === undefined ? { answer: door } : { answer: door, next };
      },
    );
    if (outcome === undefined) return;
    this.#answerNight(
      client,
      intent.requestId,
      outcome.ok ? SERVER_MESSAGE.venueEntered : SERVER_MESSAGE.venueRefused,
      outcome.message,
    );
  }

  /** The bar: `atTheBar` decides, for a guest the door let in tonight. */
  async #handleOrderDrink(client: Client, intent: OrderDrinkIntent): Promise<void> {
    const code = this.#code;
    if (!this.isFlat || code === null) return;
    if (this.#repeatAnswer(client, intent.requestId)) return;
    const outcome = await this.#withPurse<ReturnType<typeof atTheBar>>(
      client.sessionId,
      (record) => {
        const bar = atTheBar({
          wallet: record.till.holdings.wallet,
          admissions: record.flat.admissions,
          venueId: intent.venueId,
          lineId: intent.lineId,
          requestId: intent.requestId,
          clock: this.#today(),
          seed: seedFromString(code),
        });
        if (!bar.ok) return { answer: bar };
        const next = this.#written(
          record,
          { wallet: bar.wallet },
          { intentId: intent.requestId, type: 'drink', id: intent.lineId, count: 1 },
        );
        return next === undefined ? { answer: bar } : { answer: bar, next };
      },
    );
    if (outcome === undefined) return;
    this.#answerNight(
      client,
      intent.requestId,
      outcome.ok ? SERVER_MESSAGE.drinkServed : SERVER_MESSAGE.drinkRefused,
      outcome.message,
    );
  }

  /** Check in at a hotel desk. Nothing is written until `deskCheckIn` says yes. */
  async #handleCheckIn(client: Client, intent: StayCheckInIntent): Promise<void> {
    if (!this.isFlat) return;
    const sessionId = client.sessionId;
    const answer = await this.#withPurse<ReturnType<typeof deskCheckIn>>(sessionId, (record) => {
      const desk = deskCheckIn({
        wallet: record.till.holdings.wallet,
        stays: record.flat.stays,
        roomStays: [
          ...record.flat.stays,
          ...this.#othersHold(sessionId, (other) => other.flat.stays),
        ],
        hotelId: intent.hotelId,
        roomType: intent.roomType,
        nights: intent.nights,
        requestId: intent.requestId,
        clock: this.#today(),
      });
      if (!desk.ok) return { answer: desk };
      const next = this.#written(
        record,
        { wallet: desk.wallet, flat: { ...record.flat, stays: desk.stays } },
        { intentId: intent.requestId, type: 'stay', id: intent.hotelId, count: intent.nights },
      );
      return next === undefined ? { answer: desk } : { answer: desk, next };
    });
    if (answer === undefined) return;
    client.send(
      answer.ok ? SERVER_MESSAGE.stayCheckedIn : SERVER_MESSAGE.stayRefused,
      answer.message,
    );
  }

  /** Serve one order at a hotel bar, or say why not. */
  async #handleBarOrder(client: Client, intent: BarOrderIntent): Promise<void> {
    if (!this.isFlat) return;
    const answer = await this.#withPurse<ReturnType<typeof barServe>>(
      client.sessionId,
      (record) => {
        const bar = barServe({
          wallet: record.till.holdings.wallet,
          served: record.flat.barServed,
          hotelId: intent.hotelId,
          itemId: intent.itemId,
          requestId: intent.requestId,
          clock: this.#today(),
        });
        if (!bar.ok) return { answer: bar };
        const next = this.#written(
          record,
          { wallet: bar.wallet, flat: { ...record.flat, barServed: bar.served } },
          { intentId: intent.requestId, type: 'hotel-bar', id: intent.itemId, count: 1 },
        );
        return next === undefined ? { answer: bar } : { answer: bar, next };
      },
    );
    if (answer === undefined) return;
    client.send(answer.ok ? SERVER_MESSAGE.barServed : SERVER_MESSAGE.stayRefused, answer.message);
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
        this.#grid(),
      );

      // Belt and braces: the step already refuses illegal moves, but never
      // write a position a raccoon could not stand in.
      if (isWalkable(next.x, next.z, MOVEMENT.radius, this.#grid())) {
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
    this.#finishChores();
    this.#stepHousehold();
    this.#stepFlatmates();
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
    const nowMs = this.nowMs();
    const everybody = [...this.state.players.entries()].map(([id, player]) => ({
      id,
      character: characterIdSchema.catch('boss').parse(player.characterId),
    }));
    this.#hold = stepFlatHold(
      this.#hold,
      this.#holdClock,
      now,
      everybody.map((p) => p.id),
    );
    this.#holdClock = now;

    // Each player's own arrival: nobody is cast while they are still coming
    // in, and the flat waits a while for its newest (`arrivals.ts`).
    const present = new Map<string, Arrival>();
    for (const [id, player] of this.state.players) {
      const arrival = this.#arrivals.get(id);
      if (arrival === undefined) continue;
      const stepped = stepArrival(arrival, player.x, player.z);
      if (stepped !== arrival) this.#arrivals.set(id, stepped);
      if (player.connected) present.set(id, stepped);
    }
    const gate = comedyGate(present, nowMs);
    const players = everybody.filter((p) => gate.castable.includes(p.id));

    // While the chooser's sheet is up the waiting bit's clock is put back,
    // for the reading time at most, so the game does not answer for a reader.
    const waiting = this.#comedy.director.running;
    if (this.#sheet !== null) {
      if (waiting === null || waiting.runId !== this.#sheet.runId) {
        this.#sheet = null;
      } else {
        const held = stepSheetHold(this.#sheet, nowMs);
        this.#sheet = held.hold;
        if (held.minutes > 0) {
          this.#comedy = {
            ...this.#comedy,
            director: {
              ...this.#comedy.director,
              running: { ...waiting, startedAt: waiting.startedAt + held.minutes },
            },
          };
        }
      }
    }

    const facts = flatFacts(this.#hold, now, this.#code ?? '', {
      // A meal ordered today is on its way: the delivery a bit argues over. A coffee is not.
      deliveryDue: [...this.#purses.values()].some((record) =>
        record.flat.counter.some((receipt) => receipt.day === now.day && isMealReceipt(receipt)),
      ),
    });
    const scene = holdScene(this.#hold, now, players, facts);
    const turn = tickComedyDesk(
      this.#comedy,
      gate.arriving ? { ...scene, arriving: true } : scene,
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
    for (const [id, record] of this.#purses) {
      holdings[id] = { wallet: record.till.holdings.wallet, inventory: emptyInventory() };
    }
    const now = this.#today();
    const settled = settleAnswered(answered, holdings, now);
    for (const [id, held] of Object.entries(settled.holdings)) {
      const before = this.#purses.get(id)?.till.holdings.wallet;
      if (before === undefined || before === held.wallet) continue;
      // What the bit charged or paid, written onto the purse as it now stands.
      void this.#replayOnPurse(id, held.wallet.ledger.slice(before.ledger.length), {
        intentId: `bit-${answered.stage.runId}`,
        type: 'comedy',
        id: answered.stage.runId,
        count: 1,
      });
    }
    this.#hold = fitBought(
      applyToHold(this.#hold, answered.ripple, now.day, answered.stage.runId),
      settled.bought,
    );
    this.broadcast(SERVER_MESSAGE.comedyStage, settled.stage);
  }
}
