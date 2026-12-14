/**
 * The Tailway ticket office's line to the server.
 *
 * `NetProvider` plugs the live connection in while the player is in a flat
 * room (the rooms with a purse, as for nights out and vehicles) and unplugs
 * it when that room goes. The ticket store asks it whether a press goes to
 * the server or to the sim.
 */

import type { RailBuyIntent } from '@roomate/shared';
import { useNetStore } from '../../../net/store.ts';

type Send = (intent: RailBuyIntent) => void;

let sender: Send | null = null;

export const railWire = {
  plug(send: Send | null): void {
    sender = send;
  },
  /** A flat room is plugged in and the connection is up. */
  online(): boolean {
    return sender !== null && useNetStore.getState().status === 'connected';
  },
  send(intent: RailBuyIntent): void {
    sender?.(intent);
  },
};
