/**
 * Whether this build lets a player send Coin to anybody.
 *
 * Off unless `VITE_SEND_COIN=1`. Off means no way to send is on any screen:
 * no key beside another raccoon, no Send or Ask in the Jar, no request to
 * pay, no setting about who may, and no milepost only a send could pass.
 * What a save already holds is untouched and comes back when it is on.
 *
 * It hides; it does not protect. The server refuses a transfer behind its
 * own switch, because a browser can be told anything.
 *
 * Read each time rather than once, so a test can stand on either side of it.
 */

import type { Route } from './router.ts';

export function canSendCoin(): boolean {
  return import.meta.env['VITE_SEND_COIN'] === '1';
}

/** The two screens that exist only to move Coin between players. */
const SEND_ROUTES: ReadonlySet<Route> = new Set<Route>(['send', 'ask']);

/** Where a route really leads: a shut money screen is the Jar it hangs off. */
export function openRoute(route: Route): Route {
  return SEND_ROUTES.has(route) && !canSendCoin() ? 'jar' : route;
}
