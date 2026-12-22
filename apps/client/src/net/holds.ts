/**
 * The client's side of holding a shared thing: a seat, a bed, a cooker.
 *
 * The wire contract is `packages/shared/src/holds.ts`; this file is the one
 * place in the client that speaks it. A caller asks with `claim`, reads the
 * answer, and plays what it says. After a yes the adapter keeps the hold by
 * itself: it asks again once a second while the raccoon walks to the thing,
 * so the server sees the arrival without being told, and every
 * `HOLDS.renewSeconds` once settled. `release` lets go.
 *
 * With no room (solo play, or a build with no server) everything is quiet:
 * `claim` answers `null`, which means "nobody to ask, carry on", `release`
 * does nothing and the store stays empty. A room that does not answer is not
 * that: it is a no, with the code `no-answer`.
 */

import { HOLDS } from '@roomate/content';
import {
  HOLD_MESSAGE,
  choreDoneSchema,
  claimResultSchema,
  holdEndedSchema,
  holdSchema,
  type ChoreDone,
  type ClaimResult,
  type HoldEnded,
  type HoldView,
  type InteractVerb,
} from '@roomate/shared';

/** The little of a Colyseus room this file uses, so a test can stand in for one. */
export interface HoldRoom {
  readonly sessionId: string;
  readonly state: unknown;
  send(type: string, message: unknown): void;
  onMessage(type: string, callback: (payload: unknown) => void): unknown;
  onStateChange(callback: () => void): unknown;
}

/** Every hold in the room by slot: the object id, or `sofa#1` for a seat. */
export type HoldsBySlot = Readonly<Record<string, HoldView>>;

/**
 * What `claim` answers. The server's own yes or no; `no-answer`, a no, when
 * there was a room and it did not say in time; `null` only when there is no
 * room at all, and so nobody who could mind.
 */
export type ClaimAnswer =
  | ClaimResult
  | { readonly ok: false; readonly objectId: string; readonly code: 'no-answer' }
  | null;

type Listener<T> = (value: T) => void;
type Unsubscribe = () => void;

interface RawHolds {
  forEach: (callback: (hold: unknown, slot: string) => void) => void;
}

/** How often the hold is asked for again while walking to the thing. */
const APPROACH_ASK_MS = 1000;
/** A claim nobody answers is given up on, so a caller is never left waiting. */
const ANSWER_WAIT_MS = 5000;

/** How many times a press that came too soon after another is asked again. */
const TOO_SOON_RETRIES = 2;
const TOO_SOON_SLACK_MS = 50;

function tooSoon(answer: ClaimResult | null): boolean {
  return answer !== null && !answer.ok && answer.code === 'too-soon';
}

const NOTHING: HoldsBySlot = Object.freeze({});

interface Mine {
  readonly objectId: string;
  readonly verb: InteractVerb;
  readonly seat: number | undefined;
  /** The server has said yes at least once. */
  held: boolean;
  settled: boolean;
  timer: ReturnType<typeof setTimeout> | null;
}

interface Waiting {
  readonly resolve: (answer: ClaimResult | null) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

function sameHolds(a: HoldsBySlot, b: HoldsBySlot): boolean {
  const slots = Object.keys(a);
  if (slots.length !== Object.keys(b).length) return false;
  return slots.every((slot) => {
    const one = a[slot];
    const other = b[slot];
    return (
      one !== undefined &&
      other !== undefined &&
      one.by === other.by &&
      one.phase === other.phase &&
      one.verb === other.verb &&
      one.seat === other.seat &&
      one.objectId === other.objectId
    );
  });
}

export class HoldClient {
  #room: HoldRoom | null = null;
  /** Goes up on every bind, so a listener on an old room knows to keep quiet. */
  #binding = 0;
  #press = 0;
  #holds: HoldsBySlot = NOTHING;
  readonly #mine = new Map<string, Mine>();
  readonly #waiting = new Map<string, Waiting>();
  readonly #onHolds = new Set<Listener<HoldsBySlot>>();
  readonly #onEnded = new Set<Listener<HoldEnded>>();
  readonly #onChore = new Set<Listener<ChoreDone>>();

  /** Follow this room, or none. The connection calls it on join and on leave. */
  bind(room: HoldRoom | null): void {
    this.#binding += 1;
    const binding = this.#binding;
    for (const objectId of [...this.#mine.keys()]) this.#forget(objectId);
    for (const [requestId, waiting] of [...this.#waiting]) this.#answer(requestId, waiting, null);
    this.#room = room;
    this.#publish(NOTHING);
    if (room === null) return;

    const live = (): boolean => this.#binding === binding;
    room.onMessage(HOLD_MESSAGE.claimResult, (payload) => {
      if (live()) this.#onClaimResult(payload);
    });
    room.onMessage(HOLD_MESSAGE.holdEnded, (payload) => {
      const ended = holdEndedSchema.safeParse(payload);
      if (!live() || !ended.success) return;
      this.#forget(ended.data.objectId);
      for (const listener of [...this.#onEnded]) listener(ended.data);
    });
    room.onMessage(HOLD_MESSAGE.choreDone, (payload) => {
      const done = choreDoneSchema.safeParse(payload);
      if (!live() || !done.success) return;
      for (const listener of [...this.#onChore]) listener(done.data);
    });
    room.onStateChange(() => {
      if (live()) this.#readState(room);
    });
    this.#readState(room);
  }

  /**
   * Ask to hold a thing. After a yes the hold is kept alive until `release`,
   * a refusal, or the server letting go. After `no-answer` nothing is held:
   * the server is told to let go in case it had said yes, and a yes that
   * still arrives is handed straight back.
   */
  async claim(objectId: string, verb: InteractVerb, seat?: number): Promise<ClaimAnswer> {
    if (this.#room === null) return null;
    this.#forget(objectId);
    const mine: Mine = { objectId, verb, seat, held: false, settled: false, timer: null };
    this.#mine.set(objectId, mine);
    let answer = await this.#ask(objectId, verb, seat);
    // Two presses close together: the server asks for a breath between
    // claims. Take it and ask once more, so a caller never has to.
    for (let again = 0; again < TOO_SOON_RETRIES && tooSoon(answer); again += 1) {
      await new Promise((resolve) => setTimeout(resolve, HOLDS.cooldownMs + TOO_SOON_SLACK_MS));
      if (this.#mine.get(objectId) !== mine) break;
      answer = await this.#ask(objectId, verb, seat);
    }
    if (answer === null) {
      // Unless a newer press for the same thing is waiting: then it is that one's to settle.
      if (this.#mine.get(objectId) === mine) this.release(objectId);
      return { ok: false, objectId, code: 'no-answer' };
    }
    if (tooSoon(answer) && this.#mine.get(objectId) === mine) this.#forget(objectId);
    return answer;
  }

  /** Let go of one thing, or with no name, of everything this player holds. */
  release(objectId?: string): void {
    if (objectId === undefined) {
      for (const held of [...this.#mine.keys()]) this.#forget(held);
    } else {
      this.#forget(objectId);
    }
    this.#room?.send(HOLD_MESSAGE.release, objectId === undefined ? {} : { objectId });
  }

  /** Every hold in the room, as the server's state has it. A stable value between changes. */
  get holds(): HoldsBySlot {
    return this.#holds;
  }

  /** Who holds this thing, first seat first. Empty when it is free. */
  holdersOf(objectId: string): readonly HoldView[] {
    return Object.values(this.#holds)
      .filter((hold) => hold.objectId === objectId)
      .sort((a, b) => a.seat - b.seat);
  }

  /** This player's own hold on a thing, if the state shows one. */
  myHold(objectId: string): HoldView | null {
    const me = this.#room?.sessionId;
    return this.holdersOf(objectId).find((hold) => hold.by === me) ?? null;
  }

  /** Told whenever the room's holds change. Fits `useSyncExternalStore` with `holds`. */
  subscribe = (listener: Listener<HoldsBySlot>): Unsubscribe => {
    this.#onHolds.add(listener);
    return () => this.#onHolds.delete(listener);
  };

  /** Told when the server lets go of one of this player's holds for them. */
  onHoldEnded(listener: Listener<HoldEnded>): Unsubscribe {
    this.#onEnded.add(listener);
    return () => this.#onEnded.delete(listener);
  }

  /** Told when the room has watched one of this player's chores through. */
  onChoreDone(listener: Listener<ChoreDone>): Unsubscribe {
    this.#onChore.add(listener);
    return () => this.#onChore.delete(listener);
  }

  #ask(
    objectId: string,
    verb: InteractVerb,
    seat: number | undefined,
  ): Promise<ClaimResult | null> {
    const room = this.#room;
    if (room === null) return Promise.resolve(null);
    this.#press += 1;
    const requestId = `hold-${String(this.#press)}-${Date.now().toString(36)}`;
    return new Promise((resolve) => {
      const waiting: Waiting = {
        resolve,
        timer: setTimeout(() => this.#answer(requestId, waiting, null), ANSWER_WAIT_MS),
      };
      this.#waiting.set(requestId, waiting);
      room.send(HOLD_MESSAGE.claim, {
        requestId,
        objectId,
        verb,
        ...(seat === undefined ? {} : { seat }),
      });
    });
  }

  #answer(requestId: string, waiting: Waiting, answer: ClaimResult | null): void {
    clearTimeout(waiting.timer);
    this.#waiting.delete(requestId);
    waiting.resolve(answer);
  }

  #onClaimResult(payload: unknown): void {
    const parsed = claimResultSchema.safeParse(payload);
    if (!parsed.success) return;
    const answer = parsed.data;
    const mine = this.#mine.get(answer.objectId);
    const waiting = this.#waiting.get(answer.requestId);
    if (mine === undefined) {
      // A yes to a press that was given up on or let go: hand it back.
      if (answer.ok) this.#room?.send(HOLD_MESSAGE.release, { objectId: answer.objectId });
    } else if (waiting !== undefined || mine.held) {
      if (answer.ok) {
        mine.held = true;
        mine.settled = answer.phase === 'settled';
        this.#askLater(mine);
      } else if (answer.code === 'too-soon') {
        // Asked again too quickly is not a no: a hold already won stands.
        if (mine.held) this.#askLater(mine);
      } else {
        this.#forget(answer.objectId);
      }
    }
    if (waiting !== undefined) this.#answer(answer.requestId, waiting, answer);
  }

  #askLater(mine: Mine): void {
    if (mine.timer !== null) clearTimeout(mine.timer);
    mine.timer = setTimeout(
      () => {
        mine.timer = null;
        if (this.#mine.get(mine.objectId) !== mine) return;
        void this.#ask(mine.objectId, mine.verb, mine.seat).then((answer) => {
          // No answer at all (a dropped socket): keep trying while it is ours.
          if (answer === null && this.#mine.get(mine.objectId) === mine && mine.timer === null) {
            this.#askLater(mine);
          }
        });
      },
      mine.settled ? HOLDS.renewSeconds * 1000 : APPROACH_ASK_MS,
    );
  }

  #forget(objectId: string): void {
    const mine = this.#mine.get(objectId);
    if (mine === undefined) return;
    if (mine.timer !== null) clearTimeout(mine.timer);
    mine.timer = null;
    this.#mine.delete(objectId);
  }

  #readState(room: HoldRoom): void {
    const raw = (room.state as { holds?: RawHolds } | null | undefined)?.holds;
    // The schema arrives in pieces: until the map is decoded there is nothing to read.
    if (raw === undefined || typeof raw.forEach !== 'function') return;
    const next: Record<string, HoldView> = {};
    raw.forEach((hold, slot) => {
      const parsed = holdSchema.safeParse(hold);
      if (parsed.success) next[slot] = parsed.data;
    });
    this.#publish(next);
  }

  #publish(next: HoldsBySlot): void {
    if (sameHolds(this.#holds, next)) return;
    this.#holds = Object.keys(next).length === 0 ? NOTHING : next;
    for (const listener of [...this.#onHolds]) listener(this.#holds);
  }
}

/** The game's one hold client. `HouseConnection` binds it to the room it is in. */
export const holds = new HoldClient();
