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

export function useLeaving(): boolean {
  return useContext(LeavingContext);
}
