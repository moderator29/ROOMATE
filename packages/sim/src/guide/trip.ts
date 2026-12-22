/**
 * The whole way to a place, in legs: the drive, the walk from the car, and
 * the ride where the place is not on this street at all.
 *
 * Two places are joined on the ground only when they share one walkable plan.
 * Market Row and Tower Quay do not, so there the way in is a journey the map
 * sells (`ways.ts`), and the guide takes over again where it puts the player
 * down. It never draws a line across ground that is not built.
 */

import { apartM, type GuidePoint } from './area.js';
import { driveRoute, type CarPose, type DriveRoute } from './drive.js';
import type { DriveNet } from './lanes.js';
import { footRoute, type FootRoute, type WalkGuide } from './walk.js';

/** Everything worked out about one place, kept for as long as it stands. */
export interface GuidePlan {
  readonly walk: WalkGuide;
  readonly drive: DriveNet | null;
}

export interface GuideSpot {
  /** The place whose plan the point is in. */
  readonly area: string;
  readonly at: GuidePoint;
}

export type TripLeg =
  FootRoute | DriveRoute | { readonly kind: 'ride'; readonly from: string; readonly to: string };

export interface TripAsk {
  readonly from: GuideSpot;
  /** The car being driven, when there is one. */
  readonly car: CarPose | null;
  readonly to: GuideSpot;
  /** Where a journey to that place puts a raccoon down: on a street, or in the room itself. */
  readonly landing: GuideSpot;
}

/** The legs of a trip, or null when nothing honest can be offered. */
export function planTrip(
  planOf: (area: string) => GuidePlan | null,
  ask: TripAsk,
): readonly TripLeg[] | null {
  const { from, to, car, landing } = ask;
  if (from.area !== to.area) {
    const ride: TripLeg = { kind: 'ride', from: from.area, to: landing.area };
    /* A journey into a room ends there: there is no street left to walk. */
    const there = landing.area === to.area ? planOf(to.area) : null;
    if (there === null || apartM(landing.at, to.at) < 0.01) return [ride];
    const walk = footRoute(there.walk, landing.at, to.at);
    return walk === null ? null : [ride, walk];
  }
  const here = planOf(from.area);
  if (here === null) return null;
  if (car === null) {
    const walk = footRoute(here.walk, from.at, to.at);
    return walk === null ? null : [walk];
  }
  if (here.drive === null) return null;
  const drive = driveRoute(here.drive, car, to.at);
  if (drive === null) return null;
  const walk = footRoute(here.walk, drive.park, to.at);
  return walk === null ? null : [drive, walk];
}
