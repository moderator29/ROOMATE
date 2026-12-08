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

export const ROUTES = [
  'boot',
  'title',
  'welcome',
  'home',
  'create',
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
  'play',
] as const;

export type Route = (typeof ROUTES)[number];

/** Narrow a tab id or a hash fragment to a route the shell knows. */
export function isRoute(value: string): value is Route {
  return (ROUTES as readonly string[]).includes(value);
}

function routeFromHash(): Route | null {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (raw === '' || raw === 'boot') return null;
  return isRoute(raw) ? raw : null;
}

export interface RouterStore {
  readonly route: Route;
  /** Which way the next transition should slide. */
  readonly direction: 'forward' | 'back';
  readonly go: (route: Route) => void;
  readonly back: (fallback?: Route) => void;
}

export const useRouter = create<RouterStore>((set, get) => ({
  route: 'boot',
  direction: 'forward',

  go: (route) => {
    if (get().route === route) return;
    set({ route, direction: 'forward' });
    const hash = route === 'boot' ? '' : `#${route}`;
    if (window.location.hash !== hash) window.history.pushState(null, '', hash || ' ');
  },

  back: (fallback = 'home') => {
    set({ direction: 'back' });
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    set({ route: fallback });
    window.history.replaceState(null, '', `#${fallback}`);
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
  return routeFromHash();
}
