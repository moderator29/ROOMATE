import { createContext, useContext } from 'react';

/**
 * Whether the screen this is on is being left.
 *
 * The shell keeps a screen mounted for the length of the crossing to the next
 * one (`app/Router.tsx`), so a clean-up that runs on unmount runs up to half
 * a second after the player has gone. That is right for a picture that is
 * fading and wrong for anything that must stop at once: a microphone, a
 * sheet drawn over the whole page, a key that belongs to that screen. Those
 * listen for this instead of waiting to be unmounted.
 */
const LeavingContext = createContext(false);

/** The shell's: true round the screen that is on its way out. */
export const Leaving = LeavingContext.Provider;

const RestingContext = createContext(false);

/**
 * The shell's: true round the game while it waits, unseen, under a screen
 * opened from it. It is being left for as long as this lasts, too. What the
 * game writes on the whole document (its theme, its hour) comes off with this
 * and not with `Leaving`: the game can still be seen while it goes.
 */
export const Resting = RestingContext.Provider;

export function useResting(): boolean {
  return useContext(RestingContext);
}

export function useLeaving(): boolean {
  return useContext(LeavingContext);
}
