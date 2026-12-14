/**
 * The phone: whether it is out, which app is open, and what has been read.
 *
 * View state only. It decides nothing about the game — the messages
 * themselves are derived from the simulation in `hud/phone/flatThread.ts`,
 * and this just remembers which of them the player has already seen, so an
 * unread mark survives a reload and does not come back after it is read.
 *
 * Stored on its own key rather than inside the profile because it is not
 * part of who the raccoon is, and because a corrupt read list must never be
 * able to take a save file down with it: a parse failure here loses the
 * unread marks and nothing else.
 */

import { create } from 'zustand';
import { z } from 'zod';

export type PhoneApp = 'home' | 'messages' | 'wallet' | 'nosy' | 'notices';

/** Where the Messages app is: the list, one conversation, or starting one. */
export type ChatView =
  | { readonly kind: 'list' }
  | { readonly kind: 'thread'; readonly id: string }
  | { readonly kind: 'flat' }
  | { readonly kind: 'new' }
  | { readonly kind: 'group' }
  | { readonly kind: 'invite'; readonly id: string };

/**
 * What the player's hands are doing with the phone, for the raccoon to act
 * out (Lane 3's phone-in-hand animation reads `usePhoneInHand`).
 */
export type PhoneInHand = 'none' | 'reading' | 'typing';

const LIST: ChatView = { kind: 'list' };

const STORAGE_KEY = 'roomate.phone.v1';

/**
 * How many read marks are kept. The thread is derived from the day's own
 * facts, so ids stop being asked about once the day is over; this is only
 * a ceiling so a long save cannot grow the key without bound.
 */
const MOST_READ = 200;

const storedSchema = z.object({
  read: z.array(z.string().max(80)).max(MOST_READ).default([]),
});

export function parsePhone(stored: unknown): readonly string[] {
  const result = storedSchema.safeParse(stored);
  return result.success ? result.data.read : [];
}

function read(): readonly string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    return parsePhone(JSON.parse(raw) as unknown);
  } catch {
    /* Private browsing refuses storage, and a half-written key cannot be
       parsed. Either way the phone works; it just forgets what was read. */
    return [];
  }
}

function write(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ read: ids.slice(-MOST_READ) }));
  } catch {
    /* Nothing to do and nothing worth saying: losing an unread mark is not
       worth an error in front of a player. */
  }
}

export interface PhoneStore {
  readonly open: boolean;
  readonly app: PhoneApp;
  /** Ids of messages already seen, oldest first. */
  readonly read: readonly string[];
  readonly chat: ChatView;
  /** True while the player's thumb is in the message field. */
  readonly composing: boolean;
  readonly show: (app?: PhoneApp) => void;
  /** Opens the phone straight onto a Messages view. */
  readonly openChat: (view: ChatView) => void;
  readonly setComposing: (composing: boolean) => void;
  readonly hide: () => void;
  readonly goTo: (app: PhoneApp) => void;
  /** Mark everything in the open thread as seen. */
  readonly markRead: (ids: readonly string[]) => void;
  /**
   * Forget this raccoon's phone. Called by `wipeSave`, and it has to be:
   * unread marks are a save file like any other, and a new raccoon reading
   * a dead one's messages as already seen is the haunting that
   * `wipe.test.ts` exists to prevent.
   */
  readonly reset: () => void;
}

export const usePhone = create<PhoneStore>((set, get) => ({
  open: false,
  app: 'home',
  read: read(),
  chat: LIST,
  composing: false,

  show: (app = 'home') => {
    set({ open: true, app, chat: LIST });
  },

  openChat: (view) => {
    set({ open: true, app: 'messages', chat: view });
  },

  setComposing: (composing) => {
    if (get().composing !== composing) set({ composing });
  },

  hide: () => {
    set({ open: false, composing: false });
  },

  goTo: (app) => {
    set({ app, chat: LIST, composing: false });
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage refused. The in-memory state below is still cleared. */
    }
    set({ open: false, app: 'home', read: [], chat: LIST, composing: false });
  },

  markRead: (ids) => {
    const seen = new Set(get().read);
    const fresh = ids.filter((id) => !seen.has(id));
    if (fresh.length === 0) return;
    const next = [...get().read, ...fresh].slice(-MOST_READ);
    write(next);
    set({ read: next });
  },
}));

/** How many of these have not been seen. */
export function unreadCount(ids: readonly string[], seen: readonly string[]): number {
  const known = new Set(seen);
  return ids.filter((id) => !known.has(id)).length;
}

/**
 * The hook for the raccoon's hands: `none` with the phone away, `reading`
 * while it is out, `typing` while the thumb is in a message field. A
 * selector, so a scene reading it re-renders only when the answer changes.
 */
export function usePhoneInHand(): PhoneInHand {
  return usePhone((s) => (!s.open ? 'none' : s.composing ? 'typing' : 'reading'));
}
