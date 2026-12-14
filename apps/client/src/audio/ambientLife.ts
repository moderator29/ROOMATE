/**
 * Which kind of place the player is standing in, and whether an hour is
 * inside a window.
 *
 * The story and the remarks ask the first ("is this the flat?"); the sound
 * engine's zone registry (`engine/rules.ts`, `zoneOf`) answers the finer
 * question of what a place sounds like. Pure: no audio, no store, no timers.
 */

import { HOME_BUILDING, SEED_DISTRICT, venueAt, type AmbientScene } from '@roomate/content';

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
