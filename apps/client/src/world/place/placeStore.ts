/**
 * Where the player is, and the crossing they are part way through.
 *
 * One store for the whole journey: the flat, the landings, the street. The
 * scene reads `place` and draws whatever interior stands there; the overlay
 * reads `crossing` and shows the honest wait. Nothing here decides anything
 * about the world — the portal data does that, and `arrive.ts` works out the
 * landing point.
 *
 * A crossing is deliberately two beats rather than a fade over a swap: the
 * portal is taken, the overlay comes up and the new place is mounted behind
 * it, and when the portal's own time is up the overlay goes. Nothing cuts and
 * nothing is hidden behind a black screen with a word on it.
 */

import { create } from 'zustand';
import {
  HOME_UNIT,
  portalById,
  type PortalDef,
} from '@roomate/content';
import type { Landing } from '@roomate/world';
import { landingFor } from './arrive.ts';

export interface Crossing {
  readonly portalId: string;
  readonly kind: PortalDef['kind'];
  /** Where the player is coming out. Shown on the overlay. */
  readonly toName: string;
  /** The floor, or the street: one short line under the name. */
  readonly note: string | null;
  readonly seconds: number;
  /** Page milliseconds it began, for the overlay's own progress. */
  readonly startedAt: number;
}

export interface PlaceState {
  /** The place the scene is drawing. */
  readonly place: string;
  /** Where the raccoon stands in it, in that place's own metres. */
  readonly landing: Landing;
  /**
   * Bumped on every arrival. The player's mover watches it and re-places
   * itself: without a key, a raccoon mounted once can never arrive anywhere,
   * which is the bug that kept the front door opening onto nothing.
   */
  readonly arrivals: number;
  readonly crossing: Crossing | null;
  /** The line a shut door answers with, until it is dismissed. */
  readonly refused: { readonly id: number; readonly line: string } | null;
  readonly take: (portal: PortalDef, now: number, landing?: Landing) => void;
  readonly settle: () => void;
  readonly refuse: (line: string) => void;
  readonly clearRefusal: () => void;
  /** Put the player somewhere outright. The shell uses it to start at home. */
  readonly placeAt: (place: string, landing: Landing) => void;
}

/** Where a session starts: home, just inside the front door. */
const START: Landing = { x: 2, z: 2.6, facing: 0 };

export const usePlace = create<PlaceState>((set, get) => ({
  place: HOME_UNIT,
  landing: START,
  arrivals: 0,
  crossing: null,
  refused: null,

  take: (portal, now, landing) => {
    if (get().crossing !== null) return;
    if (portal.to === null) {
      get().refuse(portal.shutLine ?? portal.label);
      return;
    }
    set({
      place: portal.to,
      landing: landing ?? landingFor(portal),
      arrivals: get().arrivals + 1,
      crossing: {
        portalId: portal.id,
        kind: portal.kind,
        toName: portal.label,
        note: portal.note ?? null,
        seconds: portal.seconds,
        startedAt: now,
      },
      refused: null,
    });
  },

  settle: () => {
    set({ crossing: null });
  },

  refuse: (line) => {
    set({ refused: { id: Date.now(), line } });
  },

  clearRefusal: () => {
    set({ refused: null });
  },

  placeAt: (place, landing) => {
    set({ place, landing, arrivals: get().arrivals + 1, crossing: null, refused: null });
  },
}));

/** The portal a crossing names, for anything that needs more than the id. */
export function crossingPortal(crossing: Crossing): PortalDef | null {
  return portalById(crossing.portalId);
}
