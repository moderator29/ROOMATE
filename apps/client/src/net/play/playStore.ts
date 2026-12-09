/**
 * The shipped game's side of being online: whether the player has opened
 * their flat to a roommate, and the flat's code once there is one.
 *
 * The code starts from the address, so an invite link walks a friend
 * straight into the flat it names, and it is kept for the session so
 * popping out to the street and back rejoins the same flat.
 */

import { create } from 'zustand';
import { roomCodeFromLocation } from '../config.ts';

interface PlayNetStore {
  readonly hosting: boolean;
  readonly flatCode: string | null;
  /** Open the flat to a roommate: the next render opens a room for it. */
  readonly host: () => void;
  readonly setFlatCode: (code: string | null) => void;
}

export const usePlayNet = create<PlayNetStore>((set) => ({
  hosting: false,
  flatCode: typeof window === 'undefined' ? null : roomCodeFromLocation(),
  host: () => set({ hosting: true }),
  setFlatCode: (flatCode) => set({ flatCode }),
}));
