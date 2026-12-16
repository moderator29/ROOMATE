/**
 * The weather, decided once a day and never rolled again.
 *
 * It is a seed and a day number, which means two players in the same city on
 * the same day get the same sky without a message ever being sent about it.
 * What it changes is colour, contrast, how many people are out and how fast
 * they walk — never a particle, never a post-process over the whole screen.
 */

import {
  FIRST_DAY_WEATHER,
  SEASON,
  SLEET,
  WEATHERS,
  getWeather,
  type Season,
  type WeatherDef,
} from '@roomate/content';
import { createRng, pickWeighted, seedFromString } from '../../core/rng.js';

/**
 * The day's sky in a season: in winter (`SLEET.season`) the rain falls as
 * sleet, rain and snow together. The roll itself is the same in every
 * season, so the same days are wet whatever the city is dressed for.
 */
export function weatherOnDay(seed: string, day: number, season: Season = SEASON): WeatherDef {
  const rolled = rolledWeather(seed, day);
  return rolled.id === 'rain' && season === SLEET.season ? getWeather('sleet') : rolled;
}

function rolledWeather(seed: string, day: number): WeatherDef {
  /* Day one is the one sky nobody rolls for: `FIRST_DAY_WEATHER` says why. */
  if (day <= 1) {
    const first = WEATHERS.find((weather) => weather.id === FIRST_DAY_WEATHER);
    if (first !== undefined) return first;
  }
  const rng = createRng(seedFromString(`${seed}:weather:${day}`));
  const picked = pickWeighted(rng, WEATHERS, (weather) => weather.weight);
  const first = WEATHERS[0];
  if (first === undefined) throw new Error('No weather is defined.');
  return picked.value ?? first;
}

/**
 * How far up the street lamps are, 0 to 1.
 *
 * Dusk arrives earlier under cloud and earlier still in the rain, which is
 * the cheapest honest way to make weather read on a street without touching
 * a single pixel of post-processing. They fade over an hour rather than
 * switching, because a hundred lamps appearing on one frame is a bug that
 * looks like a bug.
 */
export function lampGlow(hour: number, weather: WeatherDef, on: number, off: number): number {
  const onAt = on - weather.lampHoursEarly;
  const offAt = off + weather.lampHoursEarly * 0.4;
  const now = ((hour % 24) + 24) % 24;
  const lit = onAt <= offAt ? now >= onAt && now < offAt : now >= onAt || now < offAt;
  if (!lit) return 0;
  const since = now >= onAt ? now - onAt : now + 24 - onAt;
  const until = offAt > now ? offAt - now : offAt + 24 - now;
  return Math.max(0, Math.min(1, since, until));
}

/** Whether the lamps are on at all. */
export function lampsLit(hour: number, weather: WeatherDef, on: number, off: number): boolean {
  return lampGlow(hour, weather, on, off) > 0;
}
