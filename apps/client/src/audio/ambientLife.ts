/**
 * Which place the player is standing in, and what the background does there.
 *
 * Pure: a place id, an hour and a sky in; a scene, a list of beds and the
 * next scattered event out. No audio, no store, no timers — so the whole
 * timetable can be tested without a speaker, which is the only way to check
 * that a dog barks at night and a bird does not.
 */

import {
  AMBIENT_BEDS,
  AMBIENT_SCATTERS,
  HOME_BUILDING,
  SEED_DISTRICT,
  venueAt,
  type AmbientBed,
  type AmbientScatter,
  type AmbientScene,
} from '@roomate/content';
import { SOUNDS, type SoundId } from './sounds.ts';

/**
 * Which scene a place sounds like.
 *
 * The flat is anywhere inside the player's own building — a landing is as
 * much indoors as a bedroom. Out of doors on the Row is the market, because
 * the Row *is* a market and its stalls are what a player hears; anywhere
 * else out of doors is the street. A shop or a hall is a venue: a room with
 * people in it, which sounds like neither.
 *
 * The indoor test is **Number 14**, not the district. It used to be the
 * district, and that was a real bug on a real screen: every block under the
 * Row — the market hall's forecourt, the hospital's, the shop fronts, and
 * Fairlight Square — is an address under `market-row/`, so standing in the
 * middle of the square played the flat's room tone and none of the square's
 * own air. Only the blocks that happen to hold a venue escaped it, and they
 * escaped it on the line above rather than on their merits. The block is
 * not the building either: `block-a` is the pavement Number 14 stands on,
 * and the pavement is the street.
 */
export function sceneOf(place: string): AmbientScene {
  if (place === SEED_DISTRICT) return 'market';
  if (venueAt(place) !== undefined) return 'venue';
  return place === HOME_BUILDING || place.startsWith(`${HOME_BUILDING}/`) ? 'flat' : 'street';
}

/**
 * Is an hour inside a window? `[21, 5]` wraps midnight, `[0, 24]` is always.
 *
 * Half-open at the top, so two windows that meet at an hour — a bird until
 * nineteen, a cricket from twenty — never both claim it.
 */
export function inWindow(hours: readonly [number, number], hour: number): boolean {
  const [from, to] = hours;
  const h = ((hour % 24) + 24) % 24;
  if (from === to) return true;
  return from < to ? h >= from && h < to : h >= from || h < to;
}

function weatherAllows(wants: 'wet' | 'dry' | undefined, wet: boolean): boolean {
  if (wants === undefined) return true;
  return wants === 'wet' ? wet : !wet;
}

/** The sound set's own names, so a timetable typo cannot play silence. */
function known(sound: string): sound is SoundId {
  return Object.hasOwn(SOUNDS, sound);
}

/** The beds wanted in a place at an hour under a given sky. */
export function bedsFor(scene: AmbientScene, hour: number, wet: boolean): readonly AmbientBed[] {
  return AMBIENT_BEDS.filter(
    (bed) =>
      bed.scene === scene &&
      inWindow(bed.hours, hour) &&
      weatherAllows(bed.weather, wet) &&
      known(bed.sound),
  );
}

/** The scattered events that may happen in a place at an hour. */
export function scattersFor(
  scene: AmbientScene,
  hour: number,
  wet: boolean,
): readonly AmbientScatter[] {
  return AMBIENT_SCATTERS.filter(
    (scatter) =>
      scatter.scene === scene &&
      inWindow(scatter.hours, hour) &&
      weatherAllows(scatter.weather, wet) &&
      known(scatter.sound),
  );
}

export interface ScatterShape {
  readonly sound: SoundId;
  readonly gain: number;
  readonly rate: number;
  /** Seconds to wait before the next one of these. */
  readonly waitSeconds: number;
}

/**
 * One instance of a scattered event: how loud, how high, how long until the
 * next.
 *
 * `random` is passed in rather than taken from `Math.random`, so a test can
 * hold it still. Each of the three numbers gets its own draw, because a
 * quiet bird that is always also a low bird is a pattern the ear finds.
 */
export function shapeScatter(scatter: AmbientScatter, random: () => number): ScatterShape {
  const sound = scatter.sound;
  if (!known(sound)) throw new Error(`no sound called ${sound}`);
  return {
    sound,
    gain: between(scatter.gain, random()),
    rate: between(scatter.rate, random()),
    waitSeconds: between(scatter.gap, random()),
  };
}

function between(range: readonly [number, number], at: number): number {
  const [low, high] = range;
  return low + (high - low) * at;
}

/**
 * The first wait for a scatter, when a place has just been arrived in.
 *
 * Not the full gap: arriving on the Row and hearing nothing for twenty-six
 * seconds is the version of this that reads as broken. A fraction of the
 * gap, drawn at random, so the first few events are spread rather than all
 * landing together on the first second.
 */
export function openingWait(scatter: AmbientScatter, random: () => number): number {
  return between(scatter.gap, random()) * 0.35;
}
