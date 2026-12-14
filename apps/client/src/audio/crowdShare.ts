/**
 * How full the place around the player is, for the walla beds.
 *
 * The crowd on screen is drawn from the hour's crowd share times the
 * weather's (`CROWD_DENSITY_BY_HOUR`, `WeatherDef.density`), so by default
 * the walla reads the same two numbers and the ear hears what the eye sees.
 * When Lane 17's crowd knows its real head count near the player, it calls
 * `reportCrowdShare` and the walla follows that instead; `null` hands back
 * to the curve.
 */

import { crowdShareAt } from './cityTone.ts';

let reported: number | null = null;

/** Lane 17: the crowd's own share near the player, 0 to 1, or null. */
export function reportCrowdShare(share: number | null): void {
  reported = share === null ? null : Math.min(1, Math.max(0, share));
}

/** The share the walla plays at: the reported one, else the curve's. */
export function crowdShareNow(hour: number, weatherDensity: number): number {
  if (reported !== null) return reported;
  return Math.min(1, Math.max(0, crowdShareAt(hour) * weatherDensity));
}
