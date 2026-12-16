/**
 * The surface on screen, and the one way to move between them.
 *
 * The site and the game share one page and one React root, so going from
 * the landing into the flat is a state change, not a reload: the crown
 * curtain closes, the game's bundle arrives under it, and the address bar
 * says `/play#play` (docs/LANDING-BRIEF.md §6, "crown curtain").
 *
 * This module is in the landing's first download, so it imports nothing
 * from the game.
 */

import { create } from 'zustand';
import { GAME_PATH, currentAddress, pathFor, surfaceFor, type Surface } from './siteRoute.ts';

export interface SurfaceStore {
  readonly surface: Surface;
  /** Go to a site surface, pushing a history entry. */
  readonly visit: (surface: Surface) => void;
  /**
   * Into the game. `route` is the hash route it opens on: `play` for the
   * flat, `profile` for the account, and so on.
   */
  readonly enterGame: (route: string) => void;
}

export const useSurface = create<SurfaceStore>((set, get) => ({
  surface: surfaceFor(currentAddress()),

  visit: (surface) => {
    const path = pathFor(surface);
    if (window.location.pathname !== path || window.location.hash !== '') {
      window.history.pushState(null, '', path);
    }
    if (get().surface.kind !== surface.kind || surface.kind === 'page') set({ surface });
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  enterGame: (route) => {
    window.history.pushState(null, '', `${GAME_PATH}#${route}`);
    set({ surface: { kind: 'game' } });
  },
}));

/**
 * Keeps the store in step with the browser's own back and forward. Leaving
 * the game for the landing by Back is a full page load: the game holds
 * WebGL, audio and a server connection that a state change cannot unwind.
 */
export function startSurfaceSync(): () => void {
  const apply = (): void => {
    const next = surfaceFor(currentAddress());
    const now = useSurface.getState().surface;
    if (now.kind === 'game' && next.kind !== 'game') {
      window.location.reload();
      return;
    }
    if (next.kind === 'game' && now.kind !== 'game') {
      useSurface.setState({ surface: next });
      return;
    }
    if (
      next.kind !== now.kind ||
      (next.kind === 'page' && now.kind === 'page' && next.page !== now.page)
    ) {
      useSurface.setState({ surface: next });
    }
  };
  window.addEventListener('popstate', apply);
  return () => {
    window.removeEventListener('popstate', apply);
  };
}
