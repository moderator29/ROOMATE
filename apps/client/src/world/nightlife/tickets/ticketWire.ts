/**
 * A night out's line to the server: the box office, the door and the bar.
 *
 * `NetProvider` plugs the live connection in when the player is in a flat
 * room (the only rooms with a purse: `HouseRoom` sells tickets, lets guests
 * in and pours drinks only in flats, as it sells vehicles) and unplugs it
 * when that room goes. The stores ask it whether a press goes to the
 * server or to the sim.
 */

import { useNetStore } from '../../../net/store.ts';

export interface NightLine {
  readonly buyTicket: (eventId: string, requestId: string) => void;
  readonly enterVenue: (venueId: string, requestId: string, wearing: readonly string[]) => void;
  readonly orderDrink: (venueId: string, lineId: string, requestId: string) => void;
}

let line: NightLine | null = null;

export const ticketWire = {
  plug(next: NightLine | null): void {
    line = next;
  },
  /** A flat room is plugged in and the connection is up. */
  online(): boolean {
    return line !== null && useNetStore.getState().status === 'connected';
  },
  send(eventId: string, requestId: string): void {
    line?.buyTicket(eventId, requestId);
  },
  enter(venueId: string, requestId: string, wearing: readonly string[]): void {
    line?.enterVenue(venueId, requestId, wearing);
  },
  order(venueId: string, lineId: string, requestId: string): void {
    line?.orderDrink(venueId, lineId, requestId);
  },
};
