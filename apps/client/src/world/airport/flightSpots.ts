/**
 * Where in the terminal the flight's steps are taken: the check-in desk, the
 * security gates and the gate desk. Read off the terminal's own objects, so
 * a desk that moves in the plan moves its prompt with it.
 */

import {
  AIRPORT_GATES,
  AIRPORT_PASS_GATE_ID,
  CHECKIN_DESK_ID,
  RIVERSIDE_INTL,
} from '@roomate/content';

/** A gate desk is named with its gate: `gate:1`. */
export type FlightSpot = 'desk' | 'security' | `gate:${string}`;

/** The gate a spot boards, or null for the desk and security. */
export function gateOf(spot: FlightSpot | null): string | null {
  return spot !== null && spot.startsWith('gate:') ? spot.slice('gate:'.length) : null;
}

/** How close to a spot a raccoon has to be, in metres. */
const REACH = 1.6;

function spotAt(id: string): { readonly x: number; readonly z: number } | null {
  return RIVERSIDE_INTL.objects.find((o) => o.id === id)?.interactAt ?? null;
}

const SPOTS: readonly {
  readonly spot: FlightSpot;
  readonly at: { x: number; z: number } | null;
}[] = [
  { spot: 'desk', at: spotAt(CHECKIN_DESK_ID) },
  { spot: 'security', at: spotAt(AIRPORT_PASS_GATE_ID) },
  ...AIRPORT_GATES.map((g) => ({ spot: `gate:${g.gate}` as const, at: spotAt(g.deskId) })),
];

/** The step a raccoon standing here can take, or null. */
export function flightSpotAt(x: number, z: number): FlightSpot | null {
  for (const { spot, at } of SPOTS) {
    if (at !== null && Math.hypot(at.x - x, at.z - z) <= REACH) return spot;
  }
  return null;
}
