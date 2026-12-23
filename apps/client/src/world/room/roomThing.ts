/**
 * Using something in a public room: he walks up to it, then sits, looks or
 * reads. The walk is the flat's own (`planApproach`), offered to
 * `resolveDrive` like any other, so a push on the stick wins: it calls the
 * walk off, and it is how he gets up.
 *
 * With other people in the room a seat is the server's to give
 * (`net/seatDesk.ts`): it is asked for before he sets off, and again when he
 * is there, and he sits only when the answer is yes.
 *
 * The walk is one mutable record, stepped with the mover; what the screen
 * draws of it is `useRoomKey`.
 */

import { create } from 'zustand';
import { CLOCK, type InteriorDef } from '@roomate/content';
import {
  planApproach,
  seatFrameIn,
  stepApproach,
  type ApproachActor,
  type ApproachState,
  type MoveInput,
  type Obstacles,
  type RestFrame,
  type RoomThing,
} from '@roomate/sim';
import type { ClaimResult } from '@roomate/shared';
import { keepForegroundAt } from '../../scene/camera/foregroundFade.ts';
import { seatDesk, type SeatLine } from '../../net/seatDesk.ts';

/** A line stays over his head for this long, in milliseconds. */
const LINE_MS = 4200;

/** What he says when it does not work out. Read, never heard. */
export const ROOM_KEY_COPY = {
  taken: 'Somebody has that seat. Keenly.',
  noAnswer: 'No answer. Try again.',
  noSeats: 'The chairs are resting. Try again soon.',
  stuck: 'He cannot get to that from here.',
} as const;

interface RoomKeyState {
  /** The seat he is in, or null while he is on his feet. */
  readonly rest: RestFrame | null;
  /** The walk or the asking is under way: the key waits. */
  readonly busy: boolean;
  /** What he has just read or seen. */
  readonly said: { readonly text: string; readonly count: number } | null;
  /** Why it did not work, for the toast. */
  readonly refused: { readonly text: string; readonly count: number } | null;
}

const IDLE: RoomKeyState = { rest: null, busy: false, said: null, refused: null };

export const useRoomKey = create<RoomKeyState>(() => IDLE);

export interface InRoom {
  readonly room: InteriorDef;
  readonly obstacles: Obstacles;
  /**
   * Who gives the seats: the server's desk while he is online, null when he
   * is alone, `none` on a server too old to give any.
   */
  readonly line: SeatLine | 'none' | null;
}

interface Doing extends InRoom {
  readonly thing: RoomThing;
  approach: ApproachState | null;
  sitting: boolean;
}

const STILL: MoveInput = { x: 0, z: 0, run: false };

let doing: Doing | null = null;
let intent: MoveInput = STILL;
let count = 0;
let hush: ReturnType<typeof setTimeout> | undefined;

function refuse(text: string): void {
  count += 1;
  useRoomKey.setState({ refused: { text, count } });
}

/** A no, in words: somebody has it, or it went wrong. */
function why(answer: ClaimResult | null): string {
  return answer?.ok === false && answer.code === 'taken'
    ? ROOM_KEY_COPY.taken
    : ROOM_KEY_COPY.noAnswer;
}

function say(text: string): void {
  count += 1;
  useRoomKey.setState({ said: { text, count } });
  clearTimeout(hush);
  hush = setTimeout(() => {
    useRoomKey.setState({ said: null });
  }, LINE_MS);
}

/** Up, or off the walk: his own push, another thing, or the server's word. */
export function leaveRoomThing(): void {
  if (doing === null) return;
  if (doing.thing.does === 'sit' && doing.line !== null && doing.line !== 'none')
    doing.line.release();
  /* Goes when `keepForegroundAt` goes. */
  if (doing.thing.does === 'sit') keepForegroundAt(null);
  doing = null;
  intent = STILL;
  useRoomKey.setState({ rest: null, busy: false });
}

/** He is out of the room: nothing of it comes with him. */
export function forgetRoom(): void {
  leaveRoomThing();
  clearTimeout(hush);
  useRoomKey.setState(IDLE);
}

/** The key is pressed. */
export async function goTo(
  thing: RoomThing,
  where: InRoom,
  at: { readonly current: ApproachActor },
): Promise<void> {
  leaveRoomThing();
  if (thing.does === 'sit' && where.line === 'none') {
    refuse(ROOM_KEY_COPY.noSeats);
    return;
  }
  const job: Doing = { ...where, thing, approach: null, sitting: false };
  doing = job;
  useRoomKey.setState({ busy: true, said: null });
  if (thing.does === 'sit' && typeof job.line === 'object' && job.line !== null) {
    const answer = await seatDesk.ask(job.line, thing.object.id, thing.seat);
    if (doing !== job) return;
    if (answer?.ok !== true) {
      leaveRoomThing();
      refuse(why(answer));
      return;
    }
  }
  /* The chair he is on his way to, and then in, is never cleared for the lens. Goes when `keepForegroundAt` goes. */
  if (thing.does === 'sit') keepForegroundAt(thing.at);
  /* The verb is the flat's business: here only the walk is used. */
  job.approach = planApproach(job.room, at.current, thing.object, 'sit');
}

async function arrived(job: Doing): Promise<void> {
  const { thing, room } = job;
  if (thing.does !== 'sit') {
    leaveRoomThing();
    if (thing.line !== null) say(thing.line);
    return;
  }
  if (typeof job.line === 'object' && job.line !== null) {
    const answer = await seatDesk.ask(job.line, thing.object.id, thing.seat);
    if (doing !== job) return;
    if (answer?.ok !== true || answer.phase !== 'settled') {
      leaveRoomThing();
      refuse(why(answer));
      return;
    }
  }
  job.sitting = true;
  useRoomKey.setState({ rest: seatFrameIn(room, thing.object.id, thing.seat), busy: false });
}

/** The walk, or the sitting still, for whoever drives his legs. Null when he is his own. */
export function roomWalk(): MoveInput | null {
  if (doing === null) return null;
  return doing.approach === null ? STILL : intent;
}

/** One step of it, with the mover's own time. */
export function stepRoomWalk(actor: ApproachActor, seconds: number): void {
  const job = doing;
  if (job === null || job.approach === null) return;
  const step = stepApproach(
    job.approach,
    actor,
    (seconds * 60) / CLOCK.secondsPerSimHour,
    job.obstacles,
  );
  if (step.kind === 'moving') {
    job.approach = step.approach;
    intent = step.intent;
    return;
  }
  job.approach = null;
  intent = STILL;
  if (step.kind === 'arrived') {
    void arrived(job);
    return;
  }
  leaveRoomThing();
  refuse(ROOM_KEY_COPY.stuck);
}

/**
 * Still in the seat: tells the server so, which also takes the seat for him
 * in a room he sat down in before anybody could hear. A no gets him up, and
 * so does a server that gives no seats: he never sits on his own screen only.
 */
export async function keepSeat(line: SeatLine | 'none'): Promise<void> {
  if (doing === null || !doing.sitting) return;
  if (line === 'none') {
    leaveRoomThing();
    refuse(ROOM_KEY_COPY.noSeats);
    return;
  }
  const mine: Doing = { ...doing, line };
  doing = mine;
  const answer = await seatDesk.ask(line, mine.thing.object.id, mine.thing.seat);
  if (doing !== mine || answer === null || answer.ok) return;
  leaveRoomThing();
  refuse(why(answer));
}
