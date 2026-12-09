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

import { CROWD_DENSITY_BY_HOUR, type WeatherId } from '@roomate/content';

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

/**
 * How loud the rain is, 0 when it is not raining.
 *
 * The weather has been simulated end to end for days — it picks the sky,
 * the fog, the lamps, how many people come out and how fast they walk —
 * and it has never made a sound. A wet street that sounds exactly like a
 * dry one is the same fault as a ride nobody ever watched: a rule that
 * exists in the data and not in the world.
 *
 * Overcast gets a little, because a city under a low sky is wetter than a
 * bright one and the bed is a hiss rather than a downpour; bright gets
 * none at all, not a whisper, because a bed that never quite stops is a
 * hiss the player learns to hear through.
 */
const RAIN_GAIN: Readonly<Record<WeatherId, number>> = {
  bright: 0,
  overcast: 0.12,
  rain: 0.8,
};

/**
 * The gain on the rain bed, 0 to 1.
 *
 * Indoors is the caller's business; this only answers for the sky. The
 * hour matters a little — rain at four in the morning is the same rain,
 * but a city asleep under it is quieter — so the night takes a fifth off.
 */
export function rainGain(hour: number, weather: WeatherId): number {
  const base = RAIN_GAIN[weather];
  if (base === 0) return 0;
  const wrapped = ((hour % 24) + 24) % 24;
  const night = wrapped < 6 || wrapped >= 22 ? 0.8 : 1;
  return base * night;
}

/**
 * How loud the stalls are, 0 to 1.
 *
 * The seed district is a market, so out of doors there are people trading
 * as well as traffic. The street bed carries the traffic; this carries the
 * voices, laid over it rather than replacing it, and it follows the crowd
 * curve much harder than the traffic does — a road still has cars on it at
 * two in the morning and a market has nobody at all.
 *
 * Squared, so the chatter falls away faster than the street does: at a
 * crowd share of a half it is a quarter as loud, which is the difference
 * between a busy row and a few traders packing up.
 */
export function marketGain(hour: number, weatherDensity: number): number {
  const share = Math.min(1, Math.max(0, crowdShareAt(hour) * weatherDensity));
  return share * share;
}
