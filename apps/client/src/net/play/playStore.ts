/**
 * The shipped game's side of being online: whether the player has opened
 * their flat to a roommate, and the flat's code once there is one.
 *
 * The code starts from the address, so an invite link walks a friend
 * straight into the flat it names, and it is kept for the session so
 * popping out to the street and back rejoins the same flat.
 */

import { create } from 'zustand';
import { companyKnownBy } from '../../state/company.ts';
import { forgetRoomInUrl, roomCodeFromLocation } from '../config.ts';

interface PlayNetStore {
  readonly hosting: boolean;
  readonly flatCode: string | null;
  /** Open the flat to a roommate: the next render opens a room for it. */
  readonly host: () => void;
  readonly setFlatCode: (code: string | null) => void;
  /** Forget the flat and play alone again: the code is no good. */
  readonly playAlone: () => void;
}

export const usePlayNet = create<PlayNetStore>((set) => ({
  hosting: false,
  flatCode: typeof window === 'undefined' ? null : roomCodeFromLocation(),
  host: () => set({ hosting: true }),
  setFlatCode: (flatCode) => set({ flatCode }),
  /*
   * An invite that has run out leaves a code nothing will answer: the join
   * fails, the retry repeats it and the player is held offline for as long
   * as they keep the tab open. So the code goes — from here and from the
   * address bar, or a refresh would walk back into it — and the flat is
   * played alone, which is what it was before the link (finding 5).
   */
  playAlone: () => {
    if (typeof window !== 'undefined') forgetRoomInUrl();
    set({ hosting: false, flatCode: null });
  },
}));

companyKnownBy(() => {
  const { hosting, flatCode } = usePlayNet.getState();
  return hosting || flatCode !== null;
});
