/**
 * The phone's notice history (PHONE-AND-STREAKS.md §7).
 *
 * Only real events write here, from the place each is known to be true: a
 * message or invite the server delivered (`useArrivalNotice`), and the
 * streak's answers from the account server (`useStreakKeeper`). Nothing is
 * written from a button. One toast still shows the moment it lands; this is
 * where the player finds it afterwards. Kept for the session only.
 */

import { create } from 'zustand';

export type NoticeKind = 'message' | 'invite' | 'streak' | 'reward';

export interface Notice {
  readonly id: number;
  readonly kind: NoticeKind;
  readonly text: string;
  /** Device time, as the messages it sits beside. */
  readonly at: number;
}

/** The newest this many are kept. */
export const NOTICE_LIMIT = 30;

export interface NoticeStore {
  readonly items: readonly Notice[];
  /** Notices that arrived since the list was last looked at. */
  readonly unseen: number;
  readonly add: (kind: NoticeKind, text: string, at: number) => void;
  readonly markSeen: () => void;
  readonly reset: () => void;
}

let nextId = 1;

export const useNotices = create<NoticeStore>((set, get) => ({
  items: [],
  unseen: 0,

  add: (kind, text, at) => {
    const items = [{ id: nextId++, kind, text, at }, ...get().items].slice(0, NOTICE_LIMIT);
    set({ items, unseen: Math.min(NOTICE_LIMIT, get().unseen + 1) });
  },

  markSeen: () => {
    if (get().unseen !== 0) set({ unseen: 0 });
  },

  reset: () => {
    set({ items: [], unseen: 0 });
  },
}));
