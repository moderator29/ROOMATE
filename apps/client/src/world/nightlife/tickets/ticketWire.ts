/**
 * The box office's line to the server.
 *
 * `NetProvider` plugs the live connection in when the player is in a flat
 * room (the only rooms with a purse: `HouseRoom` sells tickets in flats, as
 * it sells vehicles) and unplugs it when that room goes. The ticket store
 * asks it whether a press goes to the server or to the sim.
 */

import { useNetStore } from '../../../net/store.ts';

type Send = (eventId: string, requestId: string) => void;

let sender: Send | null = null;

export const ticketWire = {
  plug(send: Send | null): void {
    sender = send;
  },
  /** A flat room is plugged in and the connection is up. */
  online(): boolean {
    return sender !== null && useNetStore.getState().status === 'connected';
  },
  send(eventId: string, requestId: string): void {
    sender?.(eventId, requestId);
  },
};
