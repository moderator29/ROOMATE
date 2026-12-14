import { create } from 'zustand';

/**
 * Whether the player has put the buttons away to look at the game.
 *
 * Benchmark 05 of 14 December: a "Show buttons" key that clears the screen
 * for a look at the room, and brings everything back with one more tap.
 * Held for the sitting, not saved: a player who opens the game tomorrow to
 * a screen with no controls on it would think it was broken.
 *
 * The HUD reads this directly; everything drawn outside it (the stick's
 * ghost, Go, the network chip) reads `data-hud="hidden"` on the document,
 * which `HideHudKey` writes.
 */
interface HudHiddenState {
  readonly hidden: boolean;
  readonly toggle: () => void;
  readonly show: () => void;
}

export const useHudHidden = create<HudHiddenState>((set) => ({
  hidden: false,
  toggle: () => {
    set((state) => ({ hidden: !state.hidden }));
  },
  show: () => {
    set({ hidden: false });
  },
}));
