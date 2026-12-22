/**
 * Which screens are mounted, as the player goes from one to the next.
 *
 * One is on show, and for the length of a crossing the one being left is
 * under it. The game is a third: under a screen that draws no scene of its
 * own it stays mounted, at rest and unseen (`GAME_STAYS_UNDER`), so putting
 * the map or the wallet away is a step back into the same world. Taken down,
 * the whole of it was built again behind the loading door every time.
 */

import type { Route } from '../state/router.ts';

/**
 * Screens too heavy to slide. The flat is a WebGL scene with the whole
 * apartment in it; sliding it across another screen would mean compositing a
 * full 3D frame in motion exactly where the game is meant to feel smooth. A
 * change to or from one of these is a flow hand-over instead (IDENTITY.md
 * §5): a veil fades over the screen being left, the screens swap under it,
 * and the veil lifts off the one arriving.
 */
const HEAVY: ReadonlySet<Route> = new Set<Route>(['play']);

/**
 * The screens the game waits under. Not the ones with a raccoon or a car in
 * a canvas of their own (a phone would hold two scenes), and not the way out
 * of the game: home and the title.
 */
const GAME_STAYS_UNDER: ReadonlySet<Route> = new Set<Route>([
  'map',
  'settings',
  'friends',
  'leaderboard',
  'stats',
  'inventory',
  'place',
  'events',
  'profile',
  'mileposts',
  'jar',
  'send',
  'ask',
  'trail',
  'stash',
  'papers',
  'larder',
  'work',
  'life',
  'forecourt',
  'help',
]);

/** How a screen change moves: a page sliding over, or a hand-over under a veil. */
export type Crossing = 'slide' | 'veil';

interface Mounted {
  /** One number a visit: the same number is the same mounted screen, with all the player did on it. */
  readonly visit: number;
  readonly route: Route;
}

export interface Pages {
  readonly here: Mounted;
  readonly going: (Mounted & { readonly kind: Crossing }) | null;
  /** The game, waiting for the player to come back to it, and where in the world he was. */
  readonly resting: { readonly visit: number; readonly where: string } | null;
  /** How the current screen arrived. It outlives the crossing, so a screen never replays its entrance. */
  readonly arrival: Crossing;
  /** Visits so far. */
  readonly visits: number;
}

export function firstPage(route: Route): Pages {
  return {
    here: { visit: 0, route },
    going: null,
    resting: null,
    arrival: 'slide',
    visits: 0,
  };
}

/**
 * On to another screen.
 * @param where Where the player stands in the world (`whereabouts`), or null when he is
 *   somewhere the game cannot wait.
 */
export function crossTo(pages: Pages, route: Route, where: string | null): Pages {
  const { here, resting, visits } = pages;
  const kind: Crossing = HEAVY.has(here.route) || HEAVY.has(route) ? 'veil' : 'slide';
  const back = route === 'play' && resting !== null && resting.where === where;
  const kept = here.route === 'play' && where !== null ? { visit: here.visit, where } : resting;
  return {
    here: { visit: back ? resting.visit : visits + 1, route },
    going: { ...here, kind },
    resting: GAME_STAYS_UNDER.has(route) ? kept : null,
    arrival: kind,
    visits: visits + 1,
  };
}

/** The crossing is over: the screen that was left goes, or is put to rest. */
export function crossed(pages: Pages): Pages {
  return pages.going === null ? pages : { ...pages, going: null };
}

/**
 * He is somewhere else now (a cab off the map, another raccoon): the world
 * waiting for him is the wrong one, and goes. The next is built behind its door.
 */
export function movedOn(pages: Pages, where: string | null): Pages {
  if (pages.resting === null || pages.resting.where === where) return pages;
  return { ...pages, resting: null };
}
