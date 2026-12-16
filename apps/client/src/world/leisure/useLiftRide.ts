/** The lift ride in progress (Number 14's or the Overnight's), if any: one value the game and the car read. */

import { create } from 'zustand';
import type { PortalDef } from '@roomate/content';
import { startRide, type Ride } from './liftRide.ts';

export interface LiftRideStore {
  readonly ride: Ride | null;
  /** Start a ride for this portal. False when it is not a lift with a riding car. */
  readonly begin: (portal: PortalDef) => boolean;
  readonly set: (ride: Ride | null) => void;
}

export const useLiftRide = create<LiftRideStore>((set, get) => ({
  ride: null,
  begin: (portal) => {
    if (get().ride !== null) return true;
    const ride = startRide(portal);
    if (ride === null) return false;
    set({ ride });
    return true;
  },
  set: (ride) => {
    set({ ride });
  },
}));
