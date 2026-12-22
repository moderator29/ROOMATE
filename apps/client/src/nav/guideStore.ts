/**
 * Where the player is being shown the way to, and the way.
 *
 * The store holds what changes a few times in a walk: the target, the legs,
 * what the card says. Where the player is along the way changes every look,
 * so it lives in `guideNow`, which the map and the trail read as they draw.
 *
 * Anything may set a target: the big map drops a pin or picks a place, a
 * quest names a door, the car key points at the car.
 */

import { create } from 'zustand';
import { GUIDE_COPY } from '@roomate/content';
import {
  nearestOpen,
  type Following,
  type GuidePoint,
  type GuideRoute,
  type GuideSpot,
  type GuideStep,
} from '@roomate/sim';
import { usePin, type MapPin } from '../map/pins.ts';
import { REGISTRY } from '../map/registry.ts';
import { targetFor } from '../map/travelWorld.ts';
import { doorOf, guidePlan, spotOf, streetUnder } from './areas.ts';

/** The door of a building that has one, against its wall. */
export interface GuideDoor extends GuidePoint {
  /** Radians: the way somebody walking up to it looks. */
  readonly facing: number;
}

export interface GuideTarget {
  readonly kind: 'place' | 'pin' | 'car';
  readonly name: string;
  readonly spot: GuideSpot;
  /** Null for a pin, a car, a square and a room. */
  readonly door: GuideDoor | null;
  /** Where a journey there would put the player, for a target on another street. */
  readonly landing: GuideSpot;
}

/**
 * - `none`: nowhere asked for.
 * - `guiding`: there is a way and it is being followed.
 * - `parked`: the drive is done; the walk starts when the player gets out.
 * - `ride`: the target is on another street, and the map sells the way.
 * - `lost`: no honest way can be offered from here.
 * - `arrived`: there.
 */
export type GuideStatus = 'none' | 'guiding' | 'parked' | 'ride' | 'lost' | 'arrived';

export interface GuideStore {
  readonly target: GuideTarget | null;
  readonly status: GuideStatus;
  readonly route: GuideRoute | null;
  readonly steps: readonly GuideStep[];
  /** At the wheel, the walk from the bay to the door. */
  readonly onward: readonly GuidePoint[];
  /** Indoors, the door the way leads to. Null out on the street. */
  readonly door: GuidePoint | null;
  /** A short line that stands on the card for a moment, or null. */
  readonly note: string | null;
  /** Show the way to a place by its address. False when it has no spot. */
  readonly toPlace: (place: string) => boolean;
  /** Drop a pin, in the metres of the street it is on. False over water or out of the world. */
  readonly toPoint: (area: string, at: GuidePoint) => boolean;
  /** Back to a car standing on a street (`useParkedVehicles`). */
  readonly toCar: (car: GuidePoint, area: string) => boolean;
  readonly stop: () => void;
}

/** How far a dropped pin may be moved to stand on open ground. */
const PIN_SLACK_M = 24;

/** Where the player is along the way, rewritten in place. Null with no way to follow. */
export const guideNow: { following: Following | null } = { following: null };

const NOWHERE = {
  status: 'none',
  route: null,
  steps: [],
  onward: [],
  door: null,
  note: null,
} as const;

export const useGuide = create<GuideStore>((set) => {
  const aim = (target: GuideTarget): true => {
    guideNow.following = null;
    set({ ...NOWHERE, target, status: 'guiding' });
    return true;
  };
  return {
    ...NOWHERE,
    target: null,

    toPlace: (place) => {
      const spot = spotOf(place);
      const travel = targetFor(place);
      if (spot === null || travel === null) return false;
      return aim({
        kind: 'place',
        name: REGISTRY.byId.get(place)?.name ?? REGISTRY.places.get(place)?.name ?? '',
        spot,
        door: doorOf(place),
        landing: { area: travel.place, at: travel.landing },
      });
    },

    toPoint: (area, at) => {
      const plan = guidePlan(area);
      const open = plan === null ? null : nearestOpen(plan.walk, at);
      if (open === null || Math.hypot(open.x - at.x, open.z - at.z) > PIN_SLACK_M) return false;
      const spot = { area, at: open };
      return aim({ kind: 'pin', name: GUIDE_COPY.pin, spot, door: null, landing: spot });
    },

    toCar: ({ x, z }, area) => {
      const spot = { area, at: { x, z } };
      return aim({ kind: 'car', name: GUIDE_COPY.car, spot, door: null, landing: spot });
    },

    stop: () => {
      guideNow.following = null;
      set({ ...NOWHERE, target: null });
      /* The big map's pin is this target's own mark, so it comes up with it. */
      if (usePin.getState().pin !== null) usePin.getState().lift();
    },
  };
});

/** The pin dropped on any map becomes the target; lifting it ends the showing. */
export function guideToPin(pin: MapPin | null): void {
  const { toPlace, toPoint, stop, target } = useGuide.getState();
  if (pin === null) {
    if (target !== null && target.kind !== 'car') stop();
    return;
  }
  const place = pin.place === null ? undefined : REGISTRY.byId.get(pin.place)?.place;
  if (place !== undefined && toPlace(place)) return;
  const street = streetUnder(pin.at);
  if (street === null || !toPoint(street.area, street.at)) stop();
}
