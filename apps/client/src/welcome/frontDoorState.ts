/**
 * Where the front door is in its opening: the first-run intro, the wordmark
 * reveal, the "tap to start" moment, the menu, or the loading card.
 *
 * It lives outside the screen so that going to Settings and coming back
 * lands on the menu, not on the reveal again: the opening plays once a
 * visit. The intro plays once a device (`roomate.front.intro.v1`).
 */

import { create } from 'zustand';

export type FrontBeat = 'intro' | 'reveal' | 'press' | 'menu' | 'leaving';

const INTRO_KEY = 'roomate.front.intro.v1';

function introSeen(): boolean {
  try {
    return window.localStorage.getItem(INTRO_KEY) === 'seen';
  } catch {
    /* Storage refused: show the intro, it can be skipped. */
    return false;
  }
}

function rememberIntro(): void {
  try {
    window.localStorage.setItem(INTRO_KEY, 'seen');
  } catch {
    /* Storage refused: it plays again next time, which is harmless. */
  }
}

export interface FrontDoorStore {
  readonly beat: FrontBeat;
  /** Where a fresh visit starts: the intro on a first run, else the reveal. */
  readonly open: () => void;
  readonly endIntro: () => void;
  readonly revealed: () => void;
  readonly pressed: () => void;
  readonly leave: () => void;
  /** Back on the front door from another screen: straight to the menu. */
  readonly returnToMenu: () => void;
}

export const useFrontDoor = create<FrontDoorStore>((set, get) => ({
  beat: 'reveal',
  open: () => {
    set({ beat: introSeen() ? 'reveal' : 'intro' });
  },
  endIntro: () => {
    rememberIntro();
    if (get().beat === 'intro') set({ beat: 'reveal' });
  },
  revealed: () => {
    if (get().beat === 'reveal') set({ beat: 'press' });
  },
  pressed: () => {
    if (get().beat === 'press' || get().beat === 'reveal') set({ beat: 'menu' });
  },
  leave: () => {
    set({ beat: 'leaving' });
  },
  returnToMenu: () => {
    set({ beat: 'menu' });
  },
}));

/** Set once the opening has played this visit, so a return skips it. */
let openedThisVisit = false;

export function startFrontDoor(): void {
  const door = useFrontDoor.getState();
  if (openedThisVisit) {
    /*
     * Back from the flat, the door was left on its loading card: the menu.
     * Anywhere else it is already where it should be. A second call while
     * the opening is still playing (React's development double effect)
     * must not skip the reveal and the motto with it.
     */
    if (door.beat === 'leaving') door.returnToMenu();
    return;
  }
  openedThisVisit = true;
  door.open();
}
