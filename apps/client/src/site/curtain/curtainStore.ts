/**
 * The crown curtain: the one way from the site into the game.
 *
 * `close(route)` starts the game's download, draws the night over the page
 * with the crown in the middle, and hands over to the game once both the
 * curtain has closed and the bundle is here. The game's first screen is the
 * same night, so the curtain never has to open again: it is replaced.
 *
 * Where the download takes longer than the curtain, the wait is spent
 * looking at the flat you are about to walk into (`Curtain.tsx`), and the
 * night comes back over it for the hand-over.
 */

import { create } from 'zustand';
import { loadGame } from '../gameLoader.tsx';
import { useSurface } from '../surface.ts';

export type CurtainState = 'open' | 'closing' | 'waiting' | 'leaving';

/** A game that arrives this soon after the curtain needs no picture. */
const SOON_MS = 160;
/** The night coming back over the picture: `--motion-state` and a little. */
const NIGHT_MS = 260;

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
    if (get().state !== 'open') return;
    /* A failure is met once the curtain has closed. */
    loadGame(route).catch(() => undefined);
    set({ state: 'closing', route, origin: origin ?? null });
  },
  closed: () => {
    const { route } = get();
    const late = window.setTimeout(() => {
      set({ state: 'waiting' });
    }, SOON_MS);
    /*
     * Into the game either way: if its code never came, the entrance asks
     * once more and then says so with a retry, where the curtain on its own
     * would have waited for ever.
     */
    const enter = (): void => {
      window.clearTimeout(late);
      const seen = get().state === 'waiting';
      if (seen) set({ state: 'leaving' });
      window.setTimeout(
        () => {
          useSurface.getState().enterGame(route);
        },
        seen ? NIGHT_MS : 0,
      );
    };
    loadGame(route).then(enter, enter);
  },
}));
