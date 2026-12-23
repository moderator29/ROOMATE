/**
 * Giving somebody a gift: one press, one id, however often it is sent.
 *
 * A gift is Coin, and the answer to one can be lost: a lift, a tunnel, a
 * room that closed. The id is made when the thumb lands and goes with every
 * try of that press, in this room or the next, so the server can say "that
 * one is done" and move nothing twice. Only a new press makes a new id.
 *
 * One at a time: until the server has answered, there is nothing to press.
 */

import { create } from 'zustand';
import type { GiftId } from '@roomate/shared';

export interface GiftPress {
  /** The other player, as this room names them. */
  readonly to: string;
  readonly giftId: GiftId;
  readonly requestId: string;
}

export type GiftSender = (press: GiftPress) => void;

export interface GiftPressStore {
  /** The press the server has not answered yet. */
  readonly waiting: GiftPress | null;
  readonly sender: GiftSender | null;
  /** A thumb on a gift. Its id, or null with nobody to send it or one still out. */
  readonly press: (to: string, giftId: GiftId) => string | null;
  /** The same press, sent again. Nothing if there is none waiting. */
  readonly retry: () => void;
  /** The server gave it, or said why not. */
  readonly answered: () => void;
  /** The line to the room: up again after a cut, whatever is waiting goes with it. */
  readonly setSender: (sender: GiftSender | null) => void;
}

export const useGiftPress = create<GiftPressStore>((set, get) => ({
  waiting: null,
  sender: null,

  press: (to, giftId) => {
    const { sender, waiting } = get();
    if (sender === null || waiting !== null) return null;
    const press = { to, giftId, requestId: crypto.randomUUID() };
    set({ waiting: press });
    sender(press);
    return press.requestId;
  },

  retry: () => {
    const { sender, waiting } = get();
    if (waiting !== null) sender?.(waiting);
  },

  answered: () => {
    set({ waiting: null });
  },

  setSender: (sender) => {
    set({ sender });
    get().retry();
  },
}));
