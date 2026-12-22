/**
 * Which tills go through the room, decided in one place.
 *
 * Only a flat's room keeps a purse. A shared place, the food court and the
 * high street among them, hears no order and gives no gift: an order sent
 * there is never answered, and the till would wait for ever. So the line is
 * up only while a flat's room is connected, and everywhere else the till is
 * the player's own, as the box office already is (`ticketWire.ts`).
 */

import { useCounterOrder } from '../state/counterOrder.ts';
import { useGiftPress } from '../state/giftPress.ts';
import { canSendCoin } from '../state/sendCoin.ts';
import type { ConnectionStatus, HouseConnection } from './connection.ts';

export interface TillLine {
  readonly status: ConnectionStatus;
  /** The shared place this room is for, or undefined for a flat. */
  readonly area: string | undefined;
}

export function plugTills(
  connection: Pick<HouseConnection, 'orderAtCounter' | 'sendGift'>,
  { status, area }: TillLine,
): void {
  const up = status === 'connected' && area === undefined;
  useCounterOrder.getState().setSender(
    up
      ? (intent) => {
          connection.orderAtCounter(intent);
        }
      : null,
  );
  useGiftPress.getState().setSender(
    up && canSendCoin()
      ? (press) => {
          connection.sendGift(press);
        }
      : null,
  );
}

/** The room is going away: nothing is sent to it, and what it owes is remembered. */
export function unplugTills(): void {
  useCounterOrder.getState().setSender(null);
  useGiftPress.getState().setSender(null);
}
