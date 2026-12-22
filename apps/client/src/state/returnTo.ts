/**
 * Where every screen's back arrow goes, written down once.
 *
 * Twenty-seven screens carry a back paddle and each of them used to name its
 * own destination in its own JSX. That is not wrong anywhere in particular —
 * it is wrong as a whole, because there was no way to read the shape of the
 * game's navigation without opening twenty-seven files, and no way for a
 * test to notice a screen that came back to the wrong place. The audit of
 * 10 December asked for exactly this and called it what it is: "an audited
 * sweep ... That is a test, not a rebuild."
 *
 * So the table is here and the screens call `back()` with nothing.
 *
 * **It is a fallback, not the normal path.** When the player reached a
 * screen by pressing something, `back()` pops the history entry the router
 * pushed and they return where they actually came from, which no table can
 * know. This answers the other case: a deep link, a reload, a shared URL —
 * the twenty-four screens where Back used to walk the player out of the
 * game entirely before `router.ts` learned to recognise its own entries.
 *
 * Two rules the test enforces, both of them ways this could rot quietly:
 * no screen returns to itself, and following the returns from anywhere
 * reaches `home` in a few steps rather than going round in a circle.
 */

import type { Route } from './router.ts';

/**
 * The one place a screen's return is written.
 *
 * Read it as the tree the game actually has: most screens hang off Home, the
 * money screens hang off the Jar, the two dressing screens hang off the Bag,
 * and Mileposts hangs off the Den.
 */
export const RETURN_TO: Readonly<Partial<Record<Route, Route>>> = {
  /* Off Home. */
  friends: 'home',
  /* The spin and its cast hang off the Den, where who you are lives. */
  spin: 'den',
  cast: 'spin',
  stats: 'home',
  shop: 'home',
  leaderboard: 'home',
  settings: 'home',
  profile: 'home',
  events: 'home',
  inventory: 'home',
  map: 'home',
  jar: 'home',
  den: 'home',
  life: 'home',
  work: 'home',
  kerb: 'home',
  /* The yard's door is on the kerb screen, under the fares it saves you. */
  forecourt: 'kerb',
  larder: 'home',
  raccoon: 'home',
  help: 'home',

  /* Off the Jar: the money screens. */
  trail: 'jar',
  stash: 'jar',
  papers: 'jar',
  send: 'jar',
  ask: 'jar',

  /* Off the Bag: what you own and what you wear. */
  wardrobe: 'inventory',
  place: 'inventory',

  /* Off the Den. */
  mileposts: 'den',
};

/** The default return for a route, which is Home unless the table says so. */
export function returnFrom(route: Route): Route {
  return RETURN_TO[route] ?? 'home';
}

/** Whether this screen carries a back arrow at all. */
export function hasBack(route: Route): boolean {
  return route in RETURN_TO;
}
