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
 * The plate of the building the raccoon is in, top floor first, for a
 * raccoon standing at `place` with these portals in reach.
 *
 * `portals` is every portal on the lift the raccoon is standing at, so a
 * floor is reachable exactly when one of them goes there. A floor the plate
 * names and no portal reaches is shut and says so, which is what would
 * happen if a landing were built and the lift were never told about it.
 */
export function liftRows(place: string, portals: readonly PortalDef[]): readonly LiftRow[] {
  const rides = portals.filter((portal) => portal.kind === 'lift');
  return liftPlateAt(place).map((stop) => {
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
