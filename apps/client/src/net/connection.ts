/**
 * The client's one connection to a house.
 *
 * Everything that talks to Colyseus lives here, so the React side only ever
 * sees plain data and a status. The client sends intents and nothing else;
 * positions arrive from the server and are reconciled, never asserted.
 */

import { Client, type Room } from '@colyseus/sdk';
import {
  CLIENT_MESSAGE,
  NET,
  ROOM_CODE_LENGTH,
  SERVER_MESSAGE,
  isUsableRoomCode,
  simEventSchema,
  type CharacterId,
  socialRefusedSchema,
  type EmoteMark,
  type InteractVerb,
  type PhraseId,
  type Reach,
  type ReportReasonId,
  type SimEvent,
  type SocialRefused,
  CHAT_WIRE,
  chatLineSchema,
  voiceNoteSchema,
  type ChatLine,
  type VoiceMime,
  type VoiceNote,
  iceServersSchema,
  rtcSignalSchema,
  dmSchema,
  dmAckSchema,
  dmReadSchema,
  dmTypingSchema,
  groupAckSchema,
  groupGoneSchema,
  groupInvitedSchema,
  groupMessageSchema,
  groupViewSchema,
  type GroupInvited,
  type GroupMessage,
  type GroupView,
  type Dm,
  type DmAck,
  type DmRead,
  type DmTyping,
  type IceServers,
  type RtcSignal,
  type RtcSignalIntent,
  PLACE_ROOM,
  PRESENCE_MESSAGE,
  coinReceivedSchema,
  HOLD_MESSAGE,
  claimResultSchema,
  coinResultSchema,
  holdEndedSchema,
  type ClaimIntent,
  type ClaimResult,
  type HoldEnded,
  type HoldView,
  counterRefusedSchema,
  counterServedSchema,
  ticketBoughtSchema,
  venueEnteredSchema,
  venueRefusedSchema,
  drinkServedSchema,
  drinkRefusedSchema,
  type VenueEnteredMessage,
  type VenueRefusedMessage,
  type DrinkServedMessage,
  type DrinkRefusedMessage,
  ticketRefusedSchema,
  type TicketBoughtMessage,
  type TicketRefusedMessage,
  type CoinReceived,
  type CoinResult,
  type CounterRefusedMessage,
  type CounterServedMessage,
  type OrderAtCounterIntent,
  type Pose,
  type PoseIntent,
  comedyStageSchema,
  type ComedyChoiceIntent,
  type ComedyStageMessage,
} from '@roomate/shared';
import { MULTIPLAYER } from '@roomate/content';
import { serverUrl } from './config.ts';
import { inTime } from './inTime.ts';
import { canSendCoin } from '../state/sendCoin.ts';
import type { GiftPress } from '../state/giftPress.ts';

const ROOM_NAME = 'house';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed';

export interface NetPlayer {
  readonly sessionId: string;
  readonly name: string;
  readonly characterId: CharacterId;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
  readonly lastSeq: number;
  readonly level: number;
  readonly xp: number;
  readonly isHost: boolean;
  readonly connected: boolean;
  /** What the server says this player has to give, in minor units. */
  readonly coinsMinor: number;
  /** Who they will hear from, as the server holds it. */
  readonly openTo: Reach;
  /** True while their microphone is on for live voice. */
  readonly liveMic: boolean;
  /** True when this player has a purse a gift can land in, signed in or guest. */
  readonly takesCoin: boolean;
  /** What they have on, as item ids: the server's own list, one to a slot. */
  readonly worn: readonly string[];
}

export interface FridgeView {
  readonly open: boolean;
  readonly openedBy: string;
}

export interface HouseView {
  readonly code: string;
  readonly players: readonly NetPlayer[];
  readonly fridge: FridgeView;
  /**
   * Who has which seat, as the server holds it. Null from a server too old to
   * give seats: it must not be asked for one, because it hangs up on a
   * message it does not know.
   */
  readonly holds: readonly HoldView[] | null;
}

/**
 * What went wrong, in words a player can act on.
 *
 * `kind` is the same three cases Agent A1's `ErrorScreen` takes, so the game
 * shell can render that screen straight from this object:
 * `<ErrorScreen kind={failure.kind} onRetry={requestRetry} />`.
 */
export interface Failure {
  readonly kind: 'roomNotFound' | 'roomFull' | 'offline';
  readonly title: string;
  readonly message: string;
  readonly canRetry: boolean;
}

export interface ConnectionHandlers {
  readonly onStatus: (status: ConnectionStatus, failure?: Failure) => void;
  readonly onState: (view: HouseView, receivedAt: number) => void;
  readonly onSimEvent: (event: SimEvent) => void;
  readonly onPing: (roundTripMs: number) => void;
  /**
   * A social intent the server would not carry out. Private to this client:
   * nobody else in the flat is told that somebody was refused.
   */
  readonly onSocialRefused: (refused: SocialRefused) => void;
  /** A typed line somebody in this flat said, as the server carried it. */
  readonly onChat: (line: ChatLine) => void;
  /** A voice note somebody in this flat sent, whole. */
  readonly onVoice: (note: VoiceNote) => void;
  /** A live voice signal from one named player to this one. */
  readonly onRtcSignal: (signal: RtcSignal) => void;
  /** Which ICE servers live voice should use. */
  readonly onIceServers: (servers: IceServers) => void;
  /** The answer to this player asking for a seat, and the server taking one back. */
  readonly onClaimResult?: (result: ClaimResult) => void;
  readonly onHoldEnded?: (ended: HoldEnded) => void;
  /** The answer to this player's own Coin send. */
  readonly onCoinResult?: (result: CoinResult) => void;
  /** Somebody sent this player Coin. */
  readonly onCoinReceived?: (received: CoinReceived) => void;
  /** A phone message from another player, and what became of this player's own. */
  readonly onDm: (message: Dm) => void;
  readonly onDmAck: (ack: DmAck) => void;
  readonly onDmRead: (read: DmRead) => void;
  readonly onDmTyping: (typing: DmTyping) => void;
  /** Phone groups: how one stands, an invite, one closed, a message, an answer. */
  readonly onGroupView: (view: GroupView) => void;
  readonly onGroupInvited: (invite: GroupInvited) => void;
  readonly onGroupGone: (id: string) => void;
  readonly onGroupMessage: (message: GroupMessage) => void;
  readonly onGroupAck: (ack: DmAck) => void;
  /** The answer to this player's own order at a counter. */
  readonly onCounterAnswer?: (
    answer:
      | { readonly ok: true; readonly served: CounterServedMessage }
      | { readonly ok: false; readonly refused: CounterRefusedMessage },
  ) => void;
  /** A part of a comedy bit: its setup and choice, its outcome, or a callback. */
  readonly onComedyStage?: (stage: ComedyStageMessage) => void;
  /** The box office sold this player a ticket (Lane 13). */
  readonly onTicketBought?: (bought: TicketBoughtMessage) => void;
  /** The box office would not sell it, with the line to show (Lane 13). */
  readonly onTicketRefused?: (refused: TicketRefusedMessage) => void;
  /** The door's answer, and the bar's (Lane 13). */
  readonly onVenueEntered?: (entered: VenueEnteredMessage) => void;
  readonly onVenueRefused?: (refused: VenueRefusedMessage) => void;
  readonly onDrinkServed?: (served: DrinkServedMessage) => void;
  readonly onDrinkRefused?: (refused: DrinkRefusedMessage) => void;
}

interface JoinFields {
  readonly name: string;
  readonly characterId: CharacterId;
  /** Where the raccoon stands as it walks in, so it appears there for everyone. */
  readonly pose?: Pose;
  /** The player's Supabase token, so the server can tell who they are. Never stored. */
  readonly accessToken?: string;
  /** This browser's guest purse key, when nobody is signed in. */
  readonly guest?: { readonly playerId: string; readonly secret: string };
}

/** A house the server has opened and is holding a code for. */
export interface OpenHouse {
  readonly code: string;
  readonly roomId: string;
}

/**
 * Either open a flat or join one by code.
 *
 * Opening one carries the house itself rather than a code, because the
 * server mints the code: the browser used to, and a code the browser chose
 * let a client open houses straight at Colyseus's matchmaker, past the
 * per-address limit on the create route. It is a promise so the caller can
 * ask for the house once per attempt and hand the same one to both halves
 * of React's development double-mount — the old code memoised the minted
 * code for exactly that reason, and without it a host opens two flats and
 * abandons one.
 */
export type JoinRequest =
  | (JoinFields & { readonly create: true; readonly house: Promise<OpenHouse> })
  | (JoinFields & { readonly create: false; readonly code: string })
  | (JoinFields & { readonly create: false; readonly area: string });

/** The join options every room reads, without the fields that are undefined. */
function joinOptions(request: JoinFields): Record<string, unknown> {
  return {
    name: request.name,
    characterId: request.characterId,
    ...(request.pose === undefined ? {} : { pose: request.pose }),
    ...(request.accessToken === undefined ? {} : { accessToken: request.accessToken }),
    ...(request.guest === undefined ? {} : { guest: request.guest }),
  };
}

/**
 * Ask the server to open a house. Rejects with `HouseRefused` carrying the
 * status it refused under, which `houseRefused` turns into a line a player
 * can act on.
 */
export async function openHouse(endpoint: string = serverUrl()): Promise<OpenHouse> {
  const response = await fetch(`${endpoint.replace(/\/$/, '')}/rooms`, { method: 'POST' });
  if (!response.ok) throw new HouseRefused(response.status);
  const body: unknown = await response.json();
  const code = readString(body, 'code');
  const roomId = readString(body, 'roomId');
  // A reply we cannot read is a broken server, not a full one.
  if (code === null || roomId === null) throw new HouseRefused(0);
  return { code, roomId };
}

/** Colyseus hands back a decoded schema; this is the shape ours decodes to. */
interface RawPlayer {
  sessionId: string;
  name: string;
  characterId: string;
  x: number;
  z: number;
  facing: number;
  speed: number;
  lastSeq: number;
  level: number;
  xp: number;
  isHost: boolean;
  connected: boolean;
  coinsMinor: number;
  openTo: string;
  liveMic: boolean;
  /** Absent from a server older than the purse. */
  takesCoin?: boolean;
  /** Absent from a server older than the purse. */
  worn?: Iterable<string>;
}

interface RawState {
  code: string;
  players: { forEach: (cb: (player: RawPlayer, key: string) => void) => void };
  fridge: { open: boolean; openedBy: string };
  holds?: { forEach: (cb: (hold: HoldView, slot: string) => void) => void };
}

const CHARACTER_IDS: readonly string[] = ['boss', 'billpayer', 'freeloader', 'landlord'];

const REACHES: readonly string[] = ['anyone', 'friends', 'nobody'];

/** Narrow the server's reach string. An unknown one reads as the tightest. */
function toReach(value: string): Reach {
  return (REACHES.includes(value) ? value : 'nobody') as Reach;
}

function toCharacterId(value: string): CharacterId {
  return (CHARACTER_IDS.includes(value) ? value : 'boss') as CharacterId;
}

/** The server declined to open a house, with the status it declined under. */
export class HouseRefused extends Error {
  constructor(readonly status: number) {
    super(`The server would not open a house (${String(status)})`);
    this.name = 'HouseRefused';
  }
}

/** Read one string field off a parsed JSON body, or null if it is not there. */
function readString(body: unknown, key: string): string | null {
  if (typeof body !== 'object' || body === null || !(key in body)) return null;
  const value: unknown = (body as Record<string, unknown>)[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/**
 * What to tell a player whose new flat would not open.
 *
 * 429 is the per-address create limit, which in practice means a shared
 * network or a very impatient thumb; 503 means the building is full of
 * houses. Both are worth waiting out, so both offer a retry. 403 is the
 * server refusing this page's address, which no amount of retrying mends. The screen
 * itself is the offline one, which is not quite right for either — a
 * screen of their own is in `docs/TODO.md`, held because the kind list
 * lives in a file another lane is editing.
 */
export function houseRefused(error: unknown): Failure {
  const status = error instanceof HouseRefused ? error.status : 0;
  if (status === 429) {
    return {
      kind: 'offline',
      title: 'Too many new flats',
      message: 'This network has opened a lot of flats. Give it a minute.',
      canRetry: true,
    };
  }
  if (status === 403) {
    /*
     * The server only opens flats for pages it has been told about. A 403
     * means this page's address is not on that list, which is never the
     * player's doing and never fixes itself: it is a deployment with
     * `ALLOWED_ORIGINS` unset, stale, or missing this domain. Without this
     * branch it fell through to "the house server did not answer, check
     * your connection" with a Retry that can never succeed — one wrong
     * environment variable, presented to every player as their own broken
     * wifi. So: no retry, and words that point at the real cause for
     * whoever is running it.
     */
    return {
      kind: 'offline',
      title: 'This page cannot open flats',
      message: 'The game server does not know this address. Whoever set it up needs to add it.',
      canRetry: false,
    };
  }
  if (status === 503) {
    return {
      kind: 'offline',
      title: 'The building is full',
      message: 'Every flat is taken right now. Try again shortly.',
      canRetry: true,
    };
  }
  return {
    kind: 'offline',
    title: 'Could not open a flat',
    message: 'The house server did not answer. Check your connection.',
    canRetry: true,
  };
}

function describe(error: unknown, joiningExisting: boolean): Failure {
  const message = error instanceof Error ? error.message : '';
  if (/not found|no rooms|locked/i.test(message) && joiningExisting) {
    return {
      kind: 'roomNotFound',
      title: 'No flat with that code',
      message: 'Check the four letters, or start a new flat of your own.',
      canRetry: false,
    };
  }
  if (/full|maxClients/i.test(message)) {
    return {
      kind: 'roomFull',
      title: 'That flat is full',
      message: `Four raccoons is the limit. Try again when someone leaves.`,
      canRetry: true,
    };
  }
  return {
    kind: 'offline',
    title: 'Cannot reach the flat',
    message: 'The game server did not answer. Check your connection and try again.',
    canRetry: true,
  };
}

/** A room that answers in time; one that answers later is left again, with nobody in it. */
function walkIn(joining: Promise<Room>): Promise<Room> {
  return inTime(joining, MULTIPLAYER.answerSeconds, (room) => {
    void room.leave(true);
  });
}

export class HouseConnection {
  readonly #client: Client;
  readonly #endpoint: string;
  readonly #handlers: ConnectionHandlers;
  #room: Room | null = null;
  #status: ConnectionStatus = 'idle';
  #pingTimer: ReturnType<typeof setInterval> | null = null;
  #closed = false;

  constructor(handlers: ConnectionHandlers, endpoint: string = serverUrl()) {
    this.#client = new Client(endpoint);
    this.#endpoint = endpoint.replace(/\/$/, '');
    this.#handlers = handlers;
  }

  get status(): ConnectionStatus {
    return this.#status;
  }

  get sessionId(): string {
    return this.#room?.sessionId ?? '';
  }

  get code(): string {
    const state = this.#room?.state as RawState | undefined;
    return state?.code ?? '';
  }

  #setStatus(status: ConnectionStatus, failure?: Failure): void {
    if (this.#status === status && failure === undefined) return;
    this.#status = status;
    this.#handlers.onStatus(status, failure);
  }

  async join(request: JoinRequest): Promise<void> {
    this.#closed = false;
    this.#setStatus('connecting');

    if (!request.create && 'area' in request) {
      await this.#joinPlace(request.area, request);
      return;
    }
    if (!request.create) {
      const { code } = request;
      if (code.length !== ROOM_CODE_LENGTH || !isUsableRoomCode(code)) {
        this.#setStatus('failed', {
          kind: 'roomNotFound',
          title: 'That is not a room code',
          message: 'A room code is four letters, like BCDF.',
          canRetry: false,
        });
        return;
      }
      await this.#joinExisting(code, request);
      return;
    }

    await this.#openNew(request);
  }

  /**
   * Walk into a shared place: the street, a shop, a landing. Anybody there
   * is in the same room, so it is `joinOrCreate` on the place id; the server
   * refuses an id that is not a public place.
   */
  async #joinPlace(area: string, request: JoinFields): Promise<void> {
    try {
      await this.#settle(
        await walkIn(this.#client.joinOrCreate(PLACE_ROOM, { area, ...joinOptions(request) })),
      );
    } catch (error) {
      this.#setStatus('failed', describe(error, false));
    }
  }

  /** Join a flat somebody else is already in. */
  async #joinExisting(code: string, request: JoinFields): Promise<void> {
    const options = { code, ...joinOptions(request) };
    try {
      await this.#settle(await walkIn(this.#client.join(ROOM_NAME, options)));
    } catch (error) {
      let failure = describe(error, true);
      // Matchmaking hides a full room rather than reporting it, so "no such
      // flat" and "that flat is full" arrive as the same error. The server's
      // own lookup tells the two apart, and the player deserves the truth.
      if (failure.kind === 'roomNotFound') {
        failure = (await this.#lookUp(code)) ?? failure;
      }
      this.#setStatus('failed', failure);
    }
  }

  /**
   * Open a new flat: ask the server for one, then walk in by its id.
   *
   * The server mints the code and opens the house in that one request, and
   * it will not open a house under a code it did not just mint. That is why
   * this is two steps rather than `joinOrCreate`, which let any client make
   * houses under codes of its own choosing and never met the per-address
   * create limit.
   */
  async #openNew(request: JoinFields & { readonly house: Promise<OpenHouse> }): Promise<void> {
    let opened: OpenHouse;
    try {
      opened = await inTime(request.house, MULTIPLAYER.answerSeconds);
    } catch (error) {
      this.#setStatus('failed', houseRefused(error));
      return;
    }
    const options = { code: opened.code, ...joinOptions(request) };
    try {
      await this.#settle(await walkIn(this.#client.joinById(opened.roomId, options)));
    } catch (error) {
      this.#setStatus('failed', describe(error, false));
    }
  }

  /** Attach a joined room, unless this connection was closed while waiting. */
  async #settle(room: Room): Promise<void> {
    if (this.#closed) {
      await room.leave(true);
      return;
    }
    this.#attach(room);
    this.#setStatus('connected');
  }

  /** Ask the server what it knows about a code, when a join came back empty. */
  async #lookUp(code: string): Promise<Failure | null> {
    try {
      const response = await fetch(`${this.#endpoint}/rooms/${code}`);
      if (!response.ok) return null;
      const body: unknown = await response.json();
      const full =
        typeof body === 'object' && body !== null && 'full' in body && body.full === true;
      return full
        ? {
            kind: 'roomFull',
            title: 'That flat is full',
            message: 'Four raccoons is the limit. Try again when someone leaves.',
            canRetry: true,
          }
        : null;
    } catch {
      // The lookup is a nicety; if it fails the first message still stands.
      return null;
    }
  }

  #attach(room: Room): void {
    this.#room = room;

    // The SDK reconnects by itself, but only once a room has been up for five
    // seconds. A player who loses signal in a lift ten seconds after joining
    // is exactly the case this game has to survive, so the bar is one second.
    room.reconnection.minUptime = 1000;

    const publish = (): boolean => {
      const state = room.state as RawState | undefined;
      // The schema arrives in pieces: until the players map is decoded there
      // is nothing to read, and reading it would throw inside the join.
      if (!state || typeof state.players?.forEach !== 'function') return false;
      const players: NetPlayer[] = [];
      state.players.forEach((player) => {
        players.push({
          sessionId: player.sessionId,
          name: player.name,
          characterId: toCharacterId(player.characterId),
          x: player.x,
          z: player.z,
          facing: player.facing,
          speed: player.speed,
          lastSeq: player.lastSeq,
          level: player.level,
          xp: player.xp,
          isHost: player.isHost,
          connected: player.connected,
          coinsMinor: player.coinsMinor,
          openTo: toReach(player.openTo),
          liveMic: player.liveMic === true,
          takesCoin: player.takesCoin === true,
          worn: player.worn === undefined ? [] : [...player.worn],
        });
      });
      const holds: HoldView[] = [];
      const givesSeats = typeof state.holds?.forEach === 'function';
      state.holds?.forEach(({ objectId, seat, by, verb, phase }) => {
        holds.push({ objectId, seat, by, verb, phase });
      });
      this.#handlers.onState(
        {
          code: state.code,
          players,
          fridge: { ...state.fridge },
          holds: givesSeats ? holds : null,
        },
        performance.now(),
      );
      return true;
    };

    room.onStateChange(() => {
      publish();
    });

    // The join handshake carries the first state, which arrives before the
    // listener above exists. Without this read, a player joining a still room
    // would see nobody until somebody moved. It is retried briefly because
    // the schema finishes decoding a moment after the join resolves.
    let tries = 0;
    const publishFirst = (): void => {
      if (this.#room !== room || this.#closed) return;
      if (publish()) return;
      tries += 1;
      if (tries < 30) setTimeout(publishFirst, 100);
    };
    publishFirst();

    room.onMessage(SERVER_MESSAGE.simEvents, (payload: unknown) => {
      if (!Array.isArray(payload)) return;
      for (const raw of payload) {
        // An event from a newer server is dropped rather than breaking this build.
        const parsed = simEventSchema.safeParse(raw);
        if (parsed.success) this.#handlers.onSimEvent(parsed.data);
      }
    });

    room.onMessage(SERVER_MESSAGE.socialRefused, (payload: unknown) => {
      const parsed = socialRefusedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onSocialRefused(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.chat, (payload: unknown) => {
      const parsed = chatLineSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onChat(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.voice, (payload: unknown) => {
      const parsed = voiceNoteSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onVoice(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.rtcSignal, (payload: unknown) => {
      const parsed = rtcSignalSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onRtcSignal(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.dm, (payload: unknown) => {
      const parsed = dmSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onDm(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.dmAck, (payload: unknown) => {
      const parsed = dmAckSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onDmAck(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.dmRead, (payload: unknown) => {
      const parsed = dmReadSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onDmRead(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.dmTyping, (payload: unknown) => {
      const parsed = dmTypingSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onDmTyping(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.groupView, (payload: unknown) => {
      const parsed = groupViewSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onGroupView(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.groupInvited, (payload: unknown) => {
      const parsed = groupInvitedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onGroupInvited(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.groupGone, (payload: unknown) => {
      const parsed = groupGoneSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onGroupGone(parsed.data.id);
    });

    room.onMessage(SERVER_MESSAGE.groupMessage, (payload: unknown) => {
      const parsed = groupMessageSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onGroupMessage(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.groupAck, (payload: unknown) => {
      const parsed = groupAckSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onGroupAck(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.iceServers, (payload: unknown) => {
      const parsed = iceServersSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onIceServers(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.comedyStage, (payload: unknown) => {
      // A part from a newer server is dropped rather than breaking this build.
      const parsed = comedyStageSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onComedyStage?.(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.ticketBought, (payload: unknown) => {
      const parsed = ticketBoughtSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onTicketBought?.(parsed.data);
    });
    room.onMessage(SERVER_MESSAGE.ticketRefused, (payload: unknown) => {
      const parsed = ticketRefusedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onTicketRefused?.(parsed.data);
    });
    room.onMessage(SERVER_MESSAGE.venueEntered, (payload: unknown) => {
      const parsed = venueEnteredSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onVenueEntered?.(parsed.data);
    });
    room.onMessage(SERVER_MESSAGE.venueRefused, (payload: unknown) => {
      const parsed = venueRefusedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onVenueRefused?.(parsed.data);
    });
    room.onMessage(SERVER_MESSAGE.drinkServed, (payload: unknown) => {
      const parsed = drinkServedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onDrinkServed?.(parsed.data);
    });
    room.onMessage(SERVER_MESSAGE.drinkRefused, (payload: unknown) => {
      const parsed = drinkRefusedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onDrinkRefused?.(parsed.data);
    });
    room.onMessage(HOLD_MESSAGE.claimResult, (payload: unknown) => {
      const parsed = claimResultSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onClaimResult?.(parsed.data);
    });
    room.onMessage(HOLD_MESSAGE.holdEnded, (payload: unknown) => {
      const parsed = holdEndedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onHoldEnded?.(parsed.data);
    });

    room.onMessage(PRESENCE_MESSAGE.coinResult, (payload: unknown) => {
      const parsed = coinResultSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onCoinResult?.(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.counterServed, (payload: unknown) => {
      const parsed = counterServedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onCounterAnswer?.({ ok: true, served: parsed.data });
    });

    room.onMessage(SERVER_MESSAGE.counterRefused, (payload: unknown) => {
      const parsed = counterRefusedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onCounterAnswer?.({ ok: false, refused: parsed.data });
    });

    room.onMessage(PRESENCE_MESSAGE.coinReceived, (payload: unknown) => {
      const parsed = coinReceivedSchema.safeParse(payload);
      if (parsed.success) this.#handlers.onCoinReceived?.(parsed.data);
    });

    room.onMessage(SERVER_MESSAGE.pong, (payload: unknown) => {
      if (typeof payload !== 'object' || payload === null) return;
      const sent = (payload as { t?: unknown }).t;
      if (typeof sent !== 'number') return;
      this.#handlers.onPing(Math.max(0, performance.now() - sent));
    });

    room.onDrop(() => {
      this.#setStatus('reconnecting');
    });

    room.onReconnect(() => {
      this.#setStatus('connected');
    });

    room.onLeave((code) => {
      this.#stopPinging();
      if (this.#closed) return;
      if (code === 4290) {
        this.#setStatus('failed', {
          kind: 'offline',
          title: 'Too much, too fast',
          message: 'The flat stopped listening after a flood of messages. Rejoin to carry on.',
          canRetry: true,
        });
        return;
      }
      this.#setStatus('failed', {
        kind: 'offline',
        title: 'You left the flat',
        message: 'The connection closed. Rejoin whenever you are ready.',
        canRetry: true,
      });
    });

    /*
     * The server's own words do not reach the screen.
     *
     * This used to render `message` straight into the player's error screen
     * under the heading "Something went wrong", which put server-authored
     * text — "The building is full. Try again in a minute." among others —
     * on a player's screen under the wrong heading and with no one having
     * read it. In development it goes to the console, where it is useful and
     * nobody but us is looking; in a build it is dropped, because the client
     * has no console of its own and §8 asks for none. The player gets a line
     * written for them either way.
     */
    room.onError((code, message) => {
      if (import.meta.env.DEV) console.warn('The flat reported an error:', code, message);
      this.#setStatus('failed', {
        kind: 'offline',
        title: 'Something went wrong',
        message: 'The flat stopped answering. Try joining again.',
        canRetry: true,
      });
    });

    this.#startPinging();
  }

  #startPinging(): void {
    this.#stopPinging();
    const send = (): void => {
      this.#room?.send(CLIENT_MESSAGE.ping, { t: performance.now() });
    };
    send();
    this.#pingTimer = setInterval(send, 2000);
  }

  #stopPinging(): void {
    if (this.#pingTimer !== null) clearInterval(this.#pingTimer);
    this.#pingTimer = null;
  }

  /** One movement intent. Called at the send rate, never per frame. */
  sendMove(intent: { seq: number; x: number; z: number; run: boolean }): void {
    this.#room?.send(CLIENT_MESSAGE.move, intent);
  }

  /**
   * Where this player's own raccoon is, as their device predicted it. The
   * server bounds it; everyone else draws what the server kept.
   */
  sendPose(intent: PoseIntent): void {
    this.#room?.send(PRESENCE_MESSAGE.pose, intent);
  }

  /** Ask for a seat, or to keep one: the server answers with `claimResult`. */
  claim(intent: ClaimIntent): void {
    this.#room?.send(HOLD_MESSAGE.claim, intent);
  }

  /** Get up: whatever this player holds is free again. */
  release(): void {
    this.#room?.send(HOLD_MESSAGE.release, {});
  }

  /**
   * Send Coin to the raccoon in front of you: who and how much. Who is
   * paying is this connection; the server's purse moves the coins.
   */
  sendCoin(intent: { requestId: string; to: string; amountMinor: number }): void {
    if (!canSendCoin()) return;
    this.#room?.send(PRESENCE_MESSAGE.coinSend, intent);
  }

  /** An order at a counter: names, a count and a request id. Never a price. */
  orderAtCounter(intent: OrderAtCounterIntent): void {
    this.#room?.send(CLIENT_MESSAGE.orderAtCounter, intent);
  }

  /** Ask the box office for a ticket: a night's id and this press's id, never a price. */
  sendBuyTicket(eventId: string, requestId: string): void {
    this.#room?.send(CLIENT_MESSAGE.buyTicket, { eventId, requestId });
  }

  /** At a venue's door: which venue, this press, and what is worn (for the dress rule only). */
  sendEnterVenue(venueId: string, requestId: string, wearing: readonly string[]): void {
    this.#room?.send(CLIENT_MESSAGE.enterVenue, { venueId, requestId, wearing: [...wearing] });
  }

  /** At the bar: which line, never its price. */
  sendOrderDrink(venueId: string, lineId: string, requestId: string): void {
    this.#room?.send(CLIENT_MESSAGE.orderDrink, { venueId, lineId, requestId });
  }

  sendInteract(objectId: string, verb: InteractVerb): void {
    this.#room?.send(CLIENT_MESSAGE.interact, { objectId, verb });
  }

  /** The answer to a bit waiting on this player: a run id and an answer, never a result. */
  sendComedyChoice(intent: ComedyChoiceIntent): void {
    this.#room?.send(CLIENT_MESSAGE.comedyChoice, intent);
  }

  sendEmote(mark: EmoteMark): void {
    this.#room?.send(CLIENT_MESSAGE.emote, { mark });
  }

  /** Say one line from the phrasebook. The words never leave this build. */
  sendSay(phraseId: PhraseId): void {
    this.#room?.send(CLIENT_MESSAGE.say, { phraseId });
  }

  /**
   * Ask the server to give somebody a gift.
   *
   * The id is the press's own, the same on every try (`state/giftPress.ts`).
   * Note what is not here: an amount. The server reads the price out of its
   * own table, which is the whole point. See `docs/FEEL.md` section 12 and
   * `apps/server/src/rooms/social.ts`.
   */
  sendGift({ to, giftId, requestId }: GiftPress): void {
    /* A gift is Coin with a name on it, so it is shut with the rest. */
    if (!canSendCoin()) return;
    this.#room?.send(CLIENT_MESSAGE.gift, { to, giftId, requestId });
  }

  /** Tell the server who this player will hear from. */
  sendReach(openTo: Reach): void {
    this.#room?.send(CLIENT_MESSAGE.reach, { openTo });
  }

  /** Mute somebody and say why. The mute is the server's to enforce. */
  sendReport(about: string, reasonId: ReportReasonId): void {
    this.#room?.send(CLIENT_MESSAGE.report, { about, reasonId });
  }

  /** A phone message to one player. The server judges it and answers with an acknowledgement. */
  sendDm(intent: { to: string; text: string; ref: string }): boolean {
    if (this.#room === null) return false;
    this.#room.send(CLIENT_MESSAGE.dm, intent);
    return true;
  }

  /** Phone groups. Each one is judged by the server, which answers with the group as it stands. */
  sendGroup(intent: { group: string; text: string; ref: string }): boolean {
    if (this.#room === null) return false;
    this.#room.send(CLIENT_MESSAGE.groupSend, intent);
    return true;
  }

  createGroup(intent: { ref: string; name: string; invite: string[] }): boolean {
    if (this.#room === null) return false;
    this.#room.send(CLIENT_MESSAGE.groupCreate, intent);
    return true;
  }

  inviteToGroup(group: string, to: string): void {
    this.#room?.send(CLIENT_MESSAGE.groupInvite, { group, to });
  }

  answerGroup(group: string, join: boolean): void {
    this.#room?.send(CLIENT_MESSAGE.groupAnswer, { group, join });
  }

  leaveGroup(group: string): void {
    this.#room?.send(CLIENT_MESSAGE.groupLeave, { group });
  }

  sendDmRead(to: string, upTo: string): void {
    this.#room?.send(CLIENT_MESSAGE.dmRead, { to, upTo });
  }

  sendDmTyping(to: string): void {
    this.#room?.send(CLIENT_MESSAGE.dmTyping, { to });
  }

  /** A typed line. The server tidies and judges it; what comes back is what is shown. */
  sendChat(text: string): void {
    this.#room?.send(CLIENT_MESSAGE.chat, { text });
  }

  /**
   * A voice note, in pieces small enough for the transport's frame limit:
   * a head saying what is coming, then the chunks in order.
   */
  sendVoice(clip: { mime: VoiceMime; durationMs: number; data: Uint8Array }): void {
    const room = this.#room;
    if (room === null) return;
    const clipId = Math.floor(Math.random() * 36 ** 8).toString(36);
    const chunks = Math.ceil(clip.data.byteLength / CHAT_WIRE.voiceChunkBytes);
    room.send(CLIENT_MESSAGE.voiceStart, {
      clipId,
      mime: clip.mime,
      durationMs: clip.durationMs,
      bytes: clip.data.byteLength,
      chunks,
    });
    for (let index = 0; index < chunks; index += 1) {
      const start = index * CHAT_WIRE.voiceChunkBytes;
      room.send(CLIENT_MESSAGE.voiceChunk, {
        clipId,
        index,
        data: clip.data.slice(start, start + CHAT_WIRE.voiceChunkBytes),
      });
    }
  }

  /** Live voice: the microphone switch. */
  sendLiveMic(on: boolean): void {
    this.#room?.send(CLIENT_MESSAGE.liveMic, { on });
  }

  /** One live voice signal, relayed by the server to the one player named. */
  sendRtcSignal(signal: RtcSignalIntent): void {
    this.#room?.send(CLIENT_MESSAGE.rtcSignal, signal);
  }

  /** What this player will hear. The server stops what they turned off before it leaves. */
  sendChatPrefs(prefs: { text: boolean; voice: boolean; live: boolean }): void {
    this.#room?.send(CLIENT_MESSAGE.chatPrefs, prefs);
  }

  /** Mute or unmute somebody, without a report. */
  sendMute(about: string, on: boolean): void {
    this.#room?.send(CLIENT_MESSAGE.mute, { about, on });
  }

  async leave(): Promise<void> {
    this.#closed = true;
    this.#stopPinging();
    const room = this.#room;
    this.#room = null;
    this.#setStatus('idle');
    if (room) await room.leave(true);
  }
}

export const SEND_INTERVAL_MS = 1000 / NET.sendHz;
