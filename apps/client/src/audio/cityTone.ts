/**
 * How loud the street is, hour by hour.
 *
 * The simulation has had a 24-hour crowd curve for days: the share of the
 * district that may be out of doors runs from 0.06 at three in the morning
 * to 0.9 at noon, and the weather scales it again — a wet afternoon keeps
 * more than half the city indoors. All of that is already true of what you
 * can *see*, and none of it was true of what you could hear, because out of
 * doors there was no sound at all.
 *
 * One multiplication fixes that: the street's bed is played at a gain taken
 * from the same two numbers the crowd is drawn from. Four in the morning and
 * one in the afternoon are then the same eight seconds of audio at two
 * different volumes, which is what a city actually sounds like.
 *
 * Pure: an hour and a weather factor in, one number out. No audio, no clock
 * and no store, so the curve is tested without a browser or a speaker.
 */

import { CROWD_DENSITY_BY_HOUR } from '@roomate/content';

/**
 * How quiet the street gets when nobody is out.
 *
 * Never zero. A city at four in the morning is not silent — it is a long way
 * off and still there — and a bed that fades to nothing reads as the sound
 * breaking rather than as the hour being quiet.
 */
export const STREET_QUIET = 0.3;

/** The crowd share at a fractional hour, read across the turn of the hour. */
export function crowdShareAt(hour: number): number {
  const wrapped = ((hour % 24) + 24) % 24;
  const from = Math.floor(wrapped);
  const to = (from + 1) % 24;
  const through = wrapped - from;
  const a = CROWD_DENSITY_BY_HOUR[from] ?? 0.4;
  const b = CROWD_DENSITY_BY_HOUR[to] ?? 0.4;
  return a + (b - a) * through;
}

/**
 * The gain on the street bed, 0 to 1.
 *
 * `weatherDensity` is the weather's own share of the crowd — `WeatherDef`'s
 * `density`, which is 1 bright and 0.44 in the rain. Lower, and the street
 * is both emptier and quieter, which is the same fact told twice.
 */
export function streetGain(hour: number, weatherDensity: number): number {
  const share = Math.min(1, Math.max(0, crowdShareAt(hour) * weatherDensity));
  return STREET_QUIET + (1 - STREET_QUIET) * share;
}
