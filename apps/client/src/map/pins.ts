/**
 * The one pin a player can drop, shared by every map in the game.
 *
 * The big map drops it, the mini map and the driving map draw it and steer to
 * it. It is a point of the city, and the place it stands on when it was
 * dropped on one. It is not a journey: nothing is charged and nobody moves
 * (`startJourney` does that).
 */

import { create } from 'zustand';
import type { CityPoint } from '@roomate/sim';
import { recordOf } from './registry.ts';

export interface MapPin {
  /** In city metres: a place's door where it has one. */
  readonly at: CityPoint;
  /** The destination it is on, or null for a bare spot on the ground. */
  readonly place: string | null;
  readonly name: string | null;
}

export interface PinStore {
  readonly pin: MapPin | null;
  /** Drop it on a destination the registry knows. An unknown id drops nothing. */
  readonly dropOn: (id: string) => void;
  /** Drop it on a bare point of the city. */
  readonly dropAt: (at: CityPoint) => void;
  readonly lift: () => void;
}

export const usePin = create<PinStore>((set) => ({
  pin: null,
  dropOn: (id) => {
    const record = recordOf(id);
    if (record === null) return;
    const at = record.door ?? record.point;
    set({ pin: { at: { x: at.x, z: at.z }, place: record.id, name: record.name } });
  },
  dropAt: (at) => {
    set({ pin: { at, place: null, name: null } });
  },
  lift: () => {
    set({ pin: null });
  },
}));
