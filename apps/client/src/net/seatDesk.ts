/**
 * Asking the server for a seat, and hearing back.
 *
 * `connection.ts` carries the messages; this pairs each answer with the
 * press that asked for it. Nobody sits on the strength of a press alone: no
 * answer in time is a no.
 */

import type { ClaimIntent, ClaimResult, HoldEnded } from '@roomate/shared';

/** No answer by now is a no, in milliseconds. */
const WAIT_MS = 2500;

/** The part of the connection that carries a seat's messages. */
export interface SeatLine {
  readonly claim: (intent: ClaimIntent) => void;
  readonly release: () => void;
}

const asked = new Map<string, (result: ClaimResult | null) => void>();
let presses = 0;
let onEnded: ((ended: HoldEnded) => void) | null = null;

export const seatDesk = {
  /** Asks for a seat, or to keep it. Null when nobody answered. */
  ask(line: SeatLine, objectId: string, seat: number): Promise<ClaimResult | null> {
    presses += 1;
    const requestId = `seat-${String(presses)}`;
    return new Promise((resolve) => {
      const done = (result: ClaimResult | null): void => {
        clearTimeout(timer);
        asked.delete(requestId);
        resolve(result);
      };
      const timer = setTimeout(() => {
        done(null);
      }, WAIT_MS);
      asked.set(requestId, done);
      line.claim({ requestId, objectId, verb: 'sit', seat });
    });
  },
  answered(result: ClaimResult): void {
    asked.get(result.requestId)?.(result);
  },
  ended(ended: HoldEnded): void {
    onEnded?.(ended);
  },
  /** Who is told when the server takes a seat back. */
  whenEnded(listener: ((ended: HoldEnded) => void) | null): void {
    onEnded = listener;
  },
};
