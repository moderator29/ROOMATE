/**
 * What the lift's panel offers from the floor the raccoon is standing on.
 *
 * Pure, and tested on its own: the panel is a list of rows, each row is a
 * floor of the building (Number 14, or the Overnight), and every row is in exactly one of three states — the
 * floor you are on, a floor the car will take you to, or a floor it will
 * not, with the reason it will not. There is no fourth state and there is no
 * row without an answer, which is the whole point: CLAUDE.md §6 forbids a
 * button that refuses a player and says nothing.
 *
 * The rows come from the lift data and the portal table together. Neither
 * knows about the other: the plate says which floors exist, the portals say
 * which ones this car can reach from here, and the join is this function.
 */

import { LIFT_COPY, liftPlateAt, type LiftStopDef, type PortalDef } from '@roomate/content';
import type { LiftShaft } from '@roomate/world';

export type LiftRowState = 'here' | 'open' | 'shut';

export interface LiftRow {
  readonly stop: LiftStopDef;
  readonly state: LiftRowState;
  /** The ride, when there is one. Null on the floor you are on and on a shut one. */
  readonly portal: PortalDef | null;
  /** One short line under the floor's name, or null when the button just works. */
  readonly line: string | null;
}

/**
 * The plate, top floor first, for a raccoon standing at `place` with these
 * portals in reach. `stops` is the building's plate: by default the plate of
 * the building the raccoon is in, or `shaftPlate` of any kit building's lift.
 *
 * `portals` is every portal on the lift the raccoon is standing at, so a
 * floor is reachable exactly when one of them goes there. A floor the plate
 * names and no portal reaches is shut and says so, which is what would
 * happen if a landing were built and the lift were never told about it.
 */
export function liftRows(
  place: string,
  portals: readonly PortalDef[],
  stops: readonly LiftStopDef[] = liftPlateAt(place),
): readonly LiftRow[] {
  const rides = portals.filter((portal) => portal.kind === 'lift');
  return stops.map((stop) => {
    if (stop.place === place) {
      return { stop, state: 'here' as const, portal: null, line: LIFT_COPY.here };
    }
    const ride = rides.find((portal) => portal.to === stop.place) ?? null;
    if (ride !== null) {
      return { stop, state: 'open' as const, portal: ride, line: null };
    }
    return {
      stop,
      state: 'shut' as const,
      portal: null,
      line: stop.shutLine ?? LIFT_COPY.notStopping,
    };
  });
}

/**
 * The plate of a kit building's lift shaft, top floor first: one row per
 * stop, each opening onto the place `placeAt` names for its level, or shut
 * with `shutLine` where no interior is built behind the landing yet.
 */
export function shaftPlate(
  shaft: LiftShaft,
  placeAt: (level: number) => string | null,
  shutLine: string,
): readonly LiftStopDef[] {
  return [...shaft.stops].reverse().map((stop) => {
    const place = placeAt(stop.level);
    const name = stop.level === 0 ? 'Ground floor' : `Floor ${stop.plate}`;
    return place === null
      ? { level: stop.level, plate: stop.plate, name, place: null, shutLine }
      : { level: stop.level, plate: stop.plate, name, place };
  });
}
