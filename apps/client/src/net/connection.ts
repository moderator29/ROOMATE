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
  mintRoomCode,
  simEventSchema,
  type CharacterId,
  type EmoteMark,
  type InteractVerb,
  type SimEvent,
} from '@roomate/shared';
import { serverUrl } from './config.ts';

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
}

export interface FridgeView {
  readonly open: boolean;
  readonly openedBy: string;
}

export interface HouseView {
  readonly code: string;
  readonly players: readonly NetPlayer[];
  readonly fridge: FridgeView;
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
}

export interface JoinRequest {
  /** The flat to be in. Minted by the caller when opening a new one. */
  readonly code: string;
  /** True when this player is opening the flat rather than joining one. */
  readonly create: boolean;
  readonly name: string;
  readonly characterId: CharacterId;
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
}

interface RawState {
  code: string;
  players: { forEach: (cb: (player: RawPlayer, key: string) => void) => void };
  fridge: { open: boolean; openedBy: string };
}

const CHARACTER_IDS: readonly string[] = ['boss', 'billpayer', 'freeloader', 'landlord'];

function toCharacterId(value: string): CharacterId {
  return (CHARACTER_IDS.includes(value) ? value : 'boss') as CharacterId;
}

/** A code minted in the browser, for a player opening a new flat. */
export function mintCodeInBrowser(): string {
  const random = (): number => {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return (buffer[0] ?? 0) / 2 ** 32;
  };
  return mintRoomCode(random);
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

    const joiningExisting = !request.create;
    const code = request.code;

    if (code.length !== ROOM_CODE_LENGTH || !isUsableRoomCode(code)) {
      this.#setStatus('failed', {
        kind: 'roomNotFound',
        title: 'That is not a room code',
        message: 'A room code is four letters, like BCDF.',
        canRetry: false,
      });
      return;
    }

    const options = { code, name: request.name, characterId: request.characterId };

    try {
      const room = joiningExisting
        ? await this.#client.join(ROOM_NAME, options)
        : await this.#client.joinOrCreate(ROOM_NAME, options);
      if (this.#closed) {
        void room.leave(true);
        return;
      }
      this.#attach(room);
      this.#setStatus('connected');
    } catch (error) {
      let failure = describe(error, joiningExisting);
      // Matchmaking hides a full room rather than reporting it, so "no such
      // flat" and "that flat is full" arrive as the same error. The server's
      // own lookup tells the two apart, and the player deserves the truth.
      if (joiningExisting && failure.kind === 'roomNotFound') {
        failure = (await this.#lookUp(code)) ?? failure;
      }
      this.#setStatus('failed', failure);
    }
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
    // is exactly the case this demo has to survive, so the bar is one second.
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
        });
      });
      this.#handlers.onState(
        { code: state.code, players, fridge: { ...state.fridge } },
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

    room.onError((_code, message) => {
      this.#setStatus('failed', {
        kind: 'offline',
        title: 'Something went wrong',
        message: message ?? 'The flat reported an error. Try joining again.',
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

  sendInteract(objectId: string, verb: InteractVerb): void {
    this.#room?.send(CLIENT_MESSAGE.interact, { objectId, verb });
  }

  sendEmote(mark: EmoteMark): void {
    this.#room?.send(CLIENT_MESSAGE.emote, { mark });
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
