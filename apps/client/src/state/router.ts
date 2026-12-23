/**
 * A hash router, small enough to read in one sitting.
 *
 * The shell has ten screens and no nested routes, so a dependency would cost
 * more than it saves. The hash is the source of truth: the back button works,
 * a reload lands on the same screen, and a tester can link to one.
 *
 * `boot` is the only route that is never written to the hash. It is where the
 * app starts and it is not somewhere a player can navigate back to.
 */

import { create } from 'zustand';
import { returnFrom } from './returnTo.ts';
import { openRoute } from './sendCoin.ts';

export const ROUTES = [
  'boot',
  'title',
  'welcome',
  'home',
  'create',
  'choose',
  'settings',
  'leaderboard',
  'friends',
  'shop',
  'stats',
  'inventory',
  'wardrobe',
  'place',
  'map',
  'events',
  'profile',
  'den',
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
  'kerb',
  'forecourt',
  'raccoon',
  'help',
  'spin',
  'cast',
  'play',
] as const;

export type Route = (typeof ROUTES)[number];

/** Narrow a tab id or a hash fragment to a route the shell knows. */
export function isRoute(value: string): value is Route {
  return (ROUTES as readonly string[]).includes(value);
}

function routeFromHash(): Route | null {
  /* No address: a test, or a tool drawing screens outside a page. */
  if (typeof window === 'undefined' || !('location' in window)) return null;
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (raw === '' || raw === 'boot') return null;
  return isRoute(raw) ? openRoute(raw) : null;
}

/** A shut screen opened the one it hangs off: the address bar says that one. */
function nameInBar(route: Route): void {
  const hash = `#${route}`;
  if (window.location.hash.replace(/^#\/?/, '#') === hash) return;
  window.history.replaceState(window.history.state, '', hash);
}

/**
 * The mark `go` leaves on every entry it pushes.
 *
 * `history.length` cannot answer "is there a screen of ours behind this
 * one": a tab that was already somewhere else counts two before the game
 * has drawn anything. So Back on a screen opened from a link — a tester's
 * deep link, a reload, a shared URL — ran `history.back()` and left the
 * game altogether, on all twenty-four screens that carry a back arrow. The
 * entry this router pushed carries this mark; the one the browser arrived
 * on does not.
 */
const OURS = { roomate: true } as const;

/** Whether the entry showing now is one this router pushed. */
function pushedByUs(): boolean {
  const state: unknown = window.history.state;
  return typeof state === 'object' && state !== null && 'roomate' in state;
}

export interface RouterStore {
  readonly route: Route;
  /** Which way the next transition should slide. */
  readonly direction: 'forward' | 'back';
  readonly go: (route: Route) => void;
  /**
   * Go back. The fallback is only used when the entry showing now is not one
   * this router pushed — a deep link, a reload, a shared URL — and it comes
   * from `returnTo.ts` unless a caller has a reason to override it.
   */
  readonly back: (fallback?: Route) => void;
}

export const useRouter = create<RouterStore>((set, get) => ({
  /* A link to a screen opens on that screen, with no start-up card first. */
  route: initialRouteFromHash() ?? 'boot',
  direction: 'forward',

  go: (asked) => {
    const route = openRoute(asked);
    if (get().route === route) return;
    set({ route, direction: 'forward' });
    const hash = route === 'boot' ? '' : `#${route}`;
    if (window.location.hash !== hash) window.history.pushState(OURS, '', hash || ' ');
  },

  back: (fallback) => {
    const to = fallback ?? returnFrom(get().route);
    set({ direction: 'back' });
    if (pushedByUs()) {
      window.history.back();
      return;
    }
    set({ route: to });
    window.history.replaceState(null, '', `#${to}`);
  },
}));

/**
 * Keep the store and the address bar in step. Called once from the Router so
 * that a browser back or a pasted link lands on the right screen.
 */
export function startRouteSync(): () => void {
  const apply = (): void => {
    const raw = window.location.hash.replace(/^#\/?/, '');
    const next = routeFromHash();
    if (next === null && raw !== '' && raw !== 'boot') {
      // A hash nobody knows. Put the address bar back in step with the screen
      // rather than leaving a URL that lies about where the player is.
      const current = useRouter.getState().route;
      window.history.replaceState(null, '', current === 'boot' ? ' ' : `#${current}`);
      return;
    }
    if (next !== null && next !== useRouter.getState().route) {
      useRouter.setState({ route: next, direction: 'back' });
    }
    if (next !== null) nameInBar(next);
  };
  window.addEventListener('popstate', apply);
  window.addEventListener('hashchange', apply);
  return () => {
    window.removeEventListener('popstate', apply);
    window.removeEventListener('hashchange', apply);
  };
}

/** The route the hash asks for at startup, if it names a real screen. */
export function initialRouteFromHash(): Route | null {
  const route = routeFromHash();
  if (route !== null) nameInBar(route);
  return route;
}
