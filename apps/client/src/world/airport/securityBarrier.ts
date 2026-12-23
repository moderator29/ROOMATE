/**
 * Security holds a raccoon back until the pass is scanned.
 *
 * The gap in the security line is walkable in the plan; this closes it from
 * the landside for anyone without a cleared pass for a flight that has not
 * left. It never closes behind someone already airside, so a raccoon whose
 * flight has gone can always walk back out.
 */

import { AIRPORT_PASS_GATE_ID, MOVEMENT, RIVERSIDE_INTL } from '@roomate/content';
import type { Bounds, Ticket } from '@roomate/sim';

/** How thick the closed line is, metres: thinner than a pace, wider than a step. */
const THICKNESS = 0.3;

const GATE = RIVERSIDE_INTL.objects.find((o) => o.id === AIRPORT_PASS_GATE_ID);

/** The closed gap, as a collision box across the pass gates. */
export const SECURITY_LINE: Bounds | null =
  GATE === undefined
    ? null
    : {
        /* The gates run across the line (turned a quarter), so their width lies along z. */
        minX: GATE.x - THICKNESS / 2,
        maxX: GATE.x + THICKNESS / 2,
        minZ: GATE.z - GATE.width / 2,
        maxZ: GATE.z + GATE.width / 2,
      };

/**
 * As far as a raccoon walking up to the closed line can get, with a finger's
 * width over. Anybody past this is in the gap or airside and on his way out:
 * a line that closed on him there held him by the middle for good.
 */
const REACH = GATE === undefined ? 0 : GATE.x - THICKNESS / 2 - MOVEMENT.radius + 0.03;

/** Whether the line is closed to a raccoon standing at `x`, holding `ticket`, at `now`. */
export function securityHolds(x: number, ticket: Ticket | null, now: number): boolean {
  if (GATE === undefined) return false;
  if (x > REACH) return false;
  return ticket === null || !ticket.cleared || ticket.departsAt <= now;
}
