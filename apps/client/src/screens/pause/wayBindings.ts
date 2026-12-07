/**
 * What each way on the pause map opens.
 *
 * `WAYS` says what the map is; this says where each tile goes. They are kept
 * apart for the same reason the Den's tree and `denBindings.ts` are: the map
 * is content and may be reordered or reworded without touching a screen, and
 * the screen draws whatever it is handed.
 *
 * `NOT_YET` names the ways nothing can answer for yet, and who owns the
 * screen that will. A way in neither map fails `wayBindings.test.ts`, so a
 * way cannot be added and quietly ignored, and a way with nothing behind it
 * is never drawn for a player to press. Same convention, same promise.
 */

import { WAYS, type WayDef, type WayGroupDef } from '@roomate/content';
import type { Route } from '../../state/router.ts';

/** Where each way goes, by the id the map gives it. */
export const WAY_TARGETS: Readonly<Record<string, Route>> = {
  jar: 'jar',
  trail: 'trail',
  stash: 'stash',
  papers: 'papers',
  work: 'work',
  /*
   * Two doors that were shipped and walled in. Nothing in the game opened
   * the Larder, and nothing in the flat opened Life: both were finished
   * screens on working routes that a player could only reach by typing a
   * hash. Found on 2026-12-07 and cut here.
   */
  larder: 'larder',
  life: 'life',
  events: 'events',
  map: 'map',
  kerb: 'kerb',
  shop: 'shop',
  den: 'den',
  bag: 'inventory',
  wardrobe: 'wardrobe',
  mileposts: 'mileposts',
  badges: 'profile',
  stats: 'stats',
  flat: 'friends',
  ranks: 'leaderboard',
};

/**
 * Ways the pause map does not draw yet, and why.
 *
 * Empty today, and kept rather than deleted: it is the half of the contract
 * that lets a way be written into the map before its screen exists without
 * a player ever seeing the hole. The test reads both halves.
 */
export const WAY_NOT_YET: Readonly<Record<string, string>> = {};

export function targetFor(id: string): Route | undefined {
  return id in WAY_NOT_YET ? undefined : WAY_TARGETS[id];
}

/** Whether this way can be drawn for a player today. */
export function isWired(way: WayDef): boolean {
  return targetFor(way.id) !== undefined;
}

/** The map as pause draws it: every group that has a way left in it. */
export function wiredWays(): readonly WayGroupDef[] {
  return WAYS.map((group) => ({ ...group, ways: group.ways.filter(isWired) })).filter(
    (group) => group.ways.length > 0,
  );
}
