/**
 * Getting into the hero car in the game, and out of it again, as pure
 * functions of time (`HERO_CAR.ride`, `HERO_CAR.street`): the climb in,
 * the door shutting behind him, the belt with its click, the key with the
 * dash sweeping up and the engine catching; then the engine off, the belt
 * off, the door open, and the climb out. `DriveSeat` plays them; each
 * sound is a cue that sounds once.
 */

import { HERO_CAR, type CharacterClip } from '@roomate/content';
import type { SoundId } from '../../audio/sounds.ts';

const R = HERO_CAR.ride;
const S = HERO_CAR.street;
const DOOR_S = HERO_CAR.door.seconds;

export interface HeroBeat {
  readonly clip: CharacterClip;
  readonly belted: boolean;
  /** The dials: 0 dark, 1 lit, more while they sweep. */
  readonly dash: number;
  /** The driver's door, 0 shut to 1 open. */
  readonly door: number;
  readonly engine: boolean;
  /** Getting in: the stick drives now. */
  readonly ready: boolean;
  /** Getting out: off the seat, on his feet beside the car. */
  readonly done: boolean;
  /** The sounds due by now; each id sounds once. */
  readonly cues: readonly { readonly id: string; readonly sound: SoundId }[];
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** The beats of getting in, from the moment he opens the door. */
export const GET_IN = (() => {
  const shut = R.climbSeconds + R.shutAfterIn;
  const belt = R.climbSeconds + S.beltAfterIn;
  const start = belt + R.beltSeconds + R.startAfterBelts;
  return {
    shut,
    shutHome: shut + DOOR_S,
    belt,
    click: belt + R.beltClickAt,
    start,
    ready: start + S.readyAfterStart,
  };
})();

/** The beats of getting out, from the moment he asks to. */
export const GET_OUT = (() => {
  const door = R.unbeltSeconds + R.outAfterUnbelt - R.doorAhead;
  const climb = R.unbeltSeconds + R.outAfterUnbelt;
  return { click: R.unbeltClickAt, door, climb, off: climb + R.offSeatAt };
})();

/** The dash at the key: swept up past full, then settled. */
function dashFrom(since: number): number {
  if (since < 0) return 0;
  const sweep = HERO_CAR.dash.sweepGlow / HERO_CAR.dash.litGlow;
  if (since < 0.4) return sweep * (since / 0.4);
  if (since < R.startSeconds) return sweep + (1 - sweep) * ((since - 0.4) / (R.startSeconds - 0.4));
  return 1;
}

/** `seconds` after he opened the door to get in. */
export function heroGetIn(seconds: number): HeroBeat {
  const b = GET_IN;
  const t = seconds;
  const clip: CharacterClip =
    t < R.climbSeconds
      ? 'car-enter'
      : t >= b.belt && t < b.belt + R.beltSeconds
        ? 'car-belt'
        : 'drive';
  const cues: { id: string; sound: SoundId }[] = [{ id: 'open', sound: 'carDoorOpen' }];
  if (t >= b.shutHome - 0.1) cues.push({ id: 'shut', sound: 'carDoor' });
  if (t >= b.click) cues.push({ id: 'click', sound: 'latch' });
  if (t >= b.start) cues.push({ id: 'start', sound: 'carStart' });
  return {
    clip,
    belted: t >= b.click,
    dash: dashFrom(t - b.start),
    door: clamp01(t / DOOR_S) * (1 - clamp01((t - b.shut) / DOOR_S)),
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
  const clip: CharacterClip =
    t < R.unbeltSeconds ? 'car-unbelt' : t < b.climb ? 'car-seated' : 'car-exit';
  const cues: { id: string; sound: SoundId }[] = [{ id: 'off', sound: 'carStop' }];
  if (t >= b.click) cues.push({ id: 'unclick', sound: 'latch' });
  if (t >= b.door) cues.push({ id: 'door', sound: 'carDoorOpen' });
  return {
    clip,
    belted: t < b.click,
    dash: 0,
    door: clamp01((t - b.door) / DOOR_S),
    engine: false,
    ready: false,
    done: t >= b.off,
    cues,
  };
}
