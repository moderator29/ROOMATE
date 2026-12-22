/**
 * Getting into the hero car in the game, and out of it again, as pure
 * functions of time (`HERO_CAR.ride`, `HERO_CAR.street`): he steps up to the
 * handle, the door swings open, he steps into it and climbs in, it shuts
 * behind him, the belt goes on with its click, the key turns; then the
 * engine off, the belt off, the door open, the climb out, and a step back
 * out of the door's way. `DriveSeat` plays them; each sound is a cue that
 * sounds once.
 *
 * Time comes from `stepBeat`, which follows the clock on the wall and never
 * passes a contact without landing on it: on a slow phone every beat is
 * still on screen for a frame, and the whole takes no longer than it should.
 */

import { HERO_CAR, type CharacterClip } from '@roomate/content';
import type { SoundId } from '../../audio/sounds.ts';
import { STEP_S, handleSpot, waitSpot } from '../vehicles/hero/ride.ts';

const R = HERO_CAR.ride;
const S = HERO_CAR.street;
const DOOR_S = HERO_CAR.door.seconds;

/** On his feet beside the car, in the car's own frame. */
export interface OnFoot {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Metres a second, for his legs. */
  readonly speed: number;
}

export interface HeroBeat {
  /** Where he stands, or null once he is on the seat. */
  readonly foot: OnFoot | null;
  readonly clip: CharacterClip | null;
  readonly belted: boolean;
  /** The dials: 0 dark, 1 lit, more while they sweep. */
  readonly dash: number;
  /** The driver's door, 0 shut to 1 open. */
  readonly door: number;
  readonly engine: boolean;
  /** Getting in: the stick drives now. */
  readonly ready: boolean;
  /** Getting out: on his feet, clear of the door. */
  readonly done: boolean;
  /** The sounds due by now; each id sounds once. */
  readonly cues: readonly { readonly id: string; readonly sound: SoundId }[];
}

interface Spot {
  readonly x: number;
  readonly z: number;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** The beats of getting in, from the moment he is at the handle. */
export const GET_IN = (() => {
  const step = R.climbAfter;
  const climb = step + STEP_S;
  const seated = climb + R.climbSeconds;
  const shut = seated + R.shutAfterIn;
  const belt = seated + S.beltAfterIn;
  const click = belt + R.beltClickAt;
  const start = click + S.startAfterClick;
  return {
    door: 0,
    step,
    climb,
    seated,
    shut,
    shutHome: shut + DOOR_S,
    belt,
    click,
    start,
    ready: start + S.readyAfterStart,
  };
})();

/** The beats of getting out, from the moment he asks to. */
export const GET_OUT = (() => {
  const climb = R.unbeltSeconds + R.outAfterUnbelt;
  const stood = climb + R.exitSeconds;
  return {
    click: R.unbeltClickAt,
    door: climb - R.doorAhead,
    climb,
    off: climb + R.offSeatAt,
    stood,
    clear: stood + STEP_S,
  };
})();

const HANDLE = handleSpot('driver');
const DOOR = waitSpot('driver');

/** Where his walk up starts, no further off than `walkMaxM`, and how long it takes. */
export function walkUp(from: Spot): { readonly from: Spot; readonly seconds: number } {
  const dx = from.x - HANDLE.x;
  const dz = from.z - HANDLE.z;
  const away = Math.hypot(dx, dz);
  const k = away > S.walkMaxM ? S.walkMaxM / away : 1;
  return {
    from: { x: HANDLE.x + dx * k, z: HANDLE.z + dz * k },
    seconds: (away * k) / S.walkMps,
  };
}

function between(from: Spot, to: Spot, share: number, speed: number): OnFoot {
  const k = clamp01(share);
  return {
    x: from.x + (to.x - from.x) * k,
    z: from.z + (to.z - from.z) * k,
    facing: Math.atan2(to.x - from.x, to.z - from.z),
    speed,
  };
}

const STEP_MPS = Math.hypot(DOOR.x - HANDLE.x, DOOR.z - HANDLE.z) / STEP_S;

/** The clock: where in the beats he is, and the frame time still owed to them. */
export interface BeatClock {
  readonly at: number;
  readonly owed: number;
}

export const BEAT_START: BeatClock = { at: 0, owed: 0 };

/**
 * One frame on. The clock keeps up with the seconds that passed, except that
 * it stops at each contact it would have jumped, for one frame, and makes up
 * the difference on the next ones.
 */
export function stepBeat(
  clock: BeatClock,
  seconds: number,
  contacts: readonly number[],
  hold = Number.POSITIVE_INFINITY,
): BeatClock {
  const owed = Math.min(clock.owed + Math.max(0, seconds), S.beatOwedMaxS);
  let to = Math.min(clock.at + owed, hold);
  for (const contact of contacts) if (contact > clock.at + 1e-6 && contact < to) to = contact;
  to = Math.max(to, clock.at);
  /* Held for the car to come: that wait is not owed to anybody. */
  return { at: to, owed: to >= hold ? 0 : clock.at + owed - to };
}

/** The contacts of getting in, `walk` seconds after he set off for the door. */
export function getInContacts(walk: number): readonly number[] {
  const b = GET_IN;
  return [0, b.step, b.climb, b.seated, b.shutHome, b.click, b.start, b.ready].map((t) => t + walk);
}

export const GET_OUT_CONTACTS: readonly number[] = [
  GET_OUT.click,
  GET_OUT.climb,
  GET_OUT.off,
  GET_OUT.stood,
  GET_OUT.clear,
];

/** The dash at the key: swept up past full, then settled. */
function dashFrom(since: number): number {
  if (since < 0) return 0;
  const sweep = HERO_CAR.dash.sweepGlow / HERO_CAR.dash.litGlow;
  if (since < 0.4) return sweep * (since / 0.4);
  if (since < R.startSeconds) return sweep + (1 - sweep) * ((since - 0.4) / (R.startSeconds - 0.4));
  return 1;
}

/** `seconds` after he set off for his door, walking up as `walk` says. */
export function heroGetIn(
  seconds: number,
  walk: ReturnType<typeof walkUp> = { from: HANDLE, seconds: 0 },
): HeroBeat {
  const b = GET_IN;
  const t = seconds - walk.seconds;
  const foot =
    t < 0
      ? between(walk.from, HANDLE, seconds / walk.seconds, S.walkMps)
      : t < b.step
        ? { ...HANDLE, facing: DOOR.facing, speed: 0 }
        : t < b.climb
          ? between(HANDLE, DOOR, (t - b.step) / STEP_S, STEP_MPS)
          : null;
  const clip: CharacterClip | null =
    foot !== null
      ? null
      : t < b.seated
        ? 'car-enter'
        : t >= b.belt && t < b.belt + R.beltSeconds
          ? 'car-belt'
          : 'drive';
  const cues: { id: string; sound: SoundId }[] = [];
  if (t >= b.door) cues.push({ id: 'open', sound: 'carDoorOpen' });
  if (t >= b.shutHome - 0.1) cues.push({ id: 'shut', sound: 'carDoor' });
  if (t >= b.click) cues.push({ id: 'click', sound: 'latch' });
  if (t >= b.start) cues.push({ id: 'start', sound: 'carStart' });
  return {
    foot,
    clip,
    belted: t >= b.click,
    dash: dashFrom(t - b.start),
    door: clamp01((t - b.door) / DOOR_S) * (1 - clamp01((t - b.shut) / DOOR_S)),
    engine: t >= b.start,
    ready: t >= b.ready,
    done: false,
    cues,
  };
}

/** `seconds` after he asked to get out. */
export function heroGetOut(seconds: number): HeroBeat {
  const b = GET_OUT;
  const t = seconds;
  const foot =
    t < b.off
      ? null
      : t < b.stood
        ? { ...DOOR, speed: 0 }
        : between(DOOR, HANDLE, (t - b.stood) / STEP_S, t < b.clear ? STEP_MPS : 0);
  const clip: CharacterClip | null =
    t < R.unbeltSeconds
      ? 'car-unbelt'
      : t < b.climb
        ? 'car-seated'
        : t < b.stood
          ? 'car-exit'
          : null;
  const cues: { id: string; sound: SoundId }[] = [{ id: 'off', sound: 'carStop' }];
  if (t >= b.click) cues.push({ id: 'unclick', sound: 'latch' });
  if (t >= b.door) cues.push({ id: 'door', sound: 'carDoorOpen' });
  return {
    foot,
    clip,
    belted: t < b.click,
    dash: 0,
    door: clamp01((t - b.door) / DOOR_S),
    engine: false,
    ready: false,
    done: t >= b.clear,
    cues,
  };
}
