/**
 * Today's sky, as every part of the client reads it: the sim's seeded roll
 * (`weatherOnDay`) in the season the city is dressed for (`seasonNow`), so
 * the street, the clock, the flat's windows and the sound agree.
 *
 * Development builds can ask for a sky with `&weather=sleet` (or `rain`,
 * `overcast`, `bright`), for the pitch films and stills: the founder's
 * sleet (16 December) can be filmed on any day without waiting for the
 * dice. Gated on `import.meta.env.DEV`, like `&season=`, so it never ships.
 */

import { MARKET_ROW, WEATHERS, getWeather, type WeatherDef } from '@roomate/content';
import { weatherOnDay } from '@roomate/sim';
import { seasonNow } from './winter/season.ts';

export function weatherAsked(): WeatherDef | null {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  const asked = new URLSearchParams(window.location.search).get('weather');
  const found = WEATHERS.find((weather) => weather.id === asked);
  return found === undefined ? null : getWeather(found.id);
}

/** The sky over a district on a sim day. */
export function weatherToday(day: number, seed: string = MARKET_ROW.seed): WeatherDef {
  return weatherAsked() ?? weatherOnDay(seed, day, seasonNow());
}
