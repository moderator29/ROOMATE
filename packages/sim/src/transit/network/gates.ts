/**
 * The gate line: open for a valid ticket for this station, or say why not.
 *
 * Valid means from or to this station, and inside its time. There is no fare
 * evasion mechanic and no fine: the gates simply do not open.
 */

import type { TailwayTicket } from './ticket.js';

export type TailwayGateResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'wrong-station'; readonly ticketFor: string }
  | { readonly ok: false; readonly reason: 'expired'; readonly at: number }
  | { readonly ok: false; readonly reason: 'not-yet'; readonly at: number };

/** Whether the gates at a stop open for a ticket at an absolute sim minute. */
export function tailwayGateCheck(
  ticket: TailwayTicket,
  stopId: string,
  minute: number,
): TailwayGateResult {
  if (ticket.fromStop !== stopId && ticket.toStop !== stopId) {
    return { ok: false, reason: 'wrong-station', ticketFor: ticket.fromStop };
  }
  if (minute < ticket.issuedAt) return { ok: false, reason: 'not-yet', at: ticket.issuedAt };
  if (minute >= ticket.expiresAt) return { ok: false, reason: 'expired', at: ticket.expiresAt };
  return { ok: true };
}
