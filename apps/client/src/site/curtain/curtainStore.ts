/**
 * The crown curtain: the one way from the site into the game.
 *
 * `close(route)` starts the game's download, draws the night over the page
 * with the crown in the middle, and hands over to the game once both the
 * curtain has closed and the bundle is here. The game's first screen is the
 * same night, so the curtain never has to open again: it is replaced.
 */

import { create } from 'zustand';
import { loadGame } from '../gameLoader.tsx';
import { useSurface } from '../surface.ts';

export type CurtainState = 'open' | 'closing';

export interface CurtainStore {
  readonly state: CurtainState;
  readonly route: string;
  /** Where the curtain grows from, in viewport pixels: the key that was pressed. */
  readonly origin: { readonly x: number; readonly y: number } | null;
  readonly close: (route: string, origin?: { readonly x: number; readonly y: number }) => void;
  /** Called by the curtain when its closing motion has finished. */
  readonly closed: () => void;
}

export const useCurtain = create<CurtainStore>((set, get) => ({
  state: 'open',
  route: 'play',
  origin: null,
  close: (route, origin) => {
    if (get().state === 'closing') return;
    /* A failure is met once the curtain has closed. */
    loadGame(route).catch(() => undefined);
    set({ state: 'closing', route, origin: origin ?? null });
  },
  closed: () => {
    const { route } = get();
    /*
     * Into the game either way: if its code never came, the entrance asks
     * once more and then says so with a retry, where the curtain on its own
     * would have run its hairline for ever.
     */
    const enter = (): void => {
      useSurface.getState().enterGame(route);
    };
    loadGame(route).then(enter, enter);
  },
}));
