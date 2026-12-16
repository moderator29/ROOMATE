/**
 * The cupboards, opened over the flat at the cooker (ACT-094).
 *
 * The cooker's Cook walks the raccoon to the hob and opens the Larder's
 * Cook tab beside him, over the live flat, rather than sending the player
 * off to a menu. While a recipe is on, his body cooks at the hob too.
 */

import { create } from 'zustand';

interface KitchenStore {
  /** The Larder is open over the flat. */
  readonly open: boolean;
  /** A pot is on: the raccoon at the hob plays his cooking clip. */
  readonly cooking: boolean;
  readonly show: () => void;
  readonly close: () => void;
  readonly setCooking: (cooking: boolean) => void;
}

export const useKitchen = create<KitchenStore>((set) => ({
  open: false,
  cooking: false,
  show: () => {
    set({ open: true });
  },
  close: () => {
    set({ open: false, cooking: false });
  },
  setCooking: (cooking) => {
    set({ cooking });
  },
}));
