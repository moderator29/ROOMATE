/**
 * What the site knows about the visitor, without loading the game.
 *
 * Two facts decide the gold key: whether this device has a flat saved
 * (then it says Continue), and whether somebody is signed in (then the
 * account keys give way to their name). The first is one storage read.
 * The second needs the account client, which is large, so it is woken on a
 * quiet page only where somebody has signed in before, or the moment
 * somebody reaches for Sign in, and mirrored here by `AccountEntry`.
 */

import type { CharacterId } from '@roomate/content';
import { create } from 'zustand';

/**
 * The flat's save key. It must match `STORAGE_KEY` in `state/flatSave.ts`,
 * which this module cannot import without pulling the game in;
 * `siteAccount.test.ts` holds the two together.
 */
export const FLAT_SAVE_KEY = 'roomate.flat.v1';

/**
 * The mark every signed-in visit leaves. It must match `KEY` in
 * `auth/activity.ts`; the same test holds it.
 */
export const SIGNED_IN_KEY = 'roomate.auth.lastActive';

export type SiteAccountStatus = 'unknown' | 'guest' | 'signedIn';
export type CardStart = 'signin' | 'signup';

export interface SiteAccountStore {
  readonly status: SiteAccountStatus;
  readonly name: string;
  /** True when this device has a flat to go back to. */
  readonly returning: boolean;
  /** Which account form is open, or null. */
  readonly card: CardStart | null;
  /** The form the card last opened on, kept while it animates closed. */
  readonly start: CardStart;
  /** Whether the account client has been asked for. */
  readonly awake: boolean;
  /**
   * The raccoon picked on the landing page, or null. Sign-up carries it onto
   * the account (`auth/pendingRaccoon.ts`); the store only mirrors it.
   */
  readonly pick: CharacterId | null;
  readonly wake: () => void;
  /** Keeps the pick for sign-up and opens the sign-up card. */
  readonly moveIn: (id: CharacterId) => void;
  /** Reads a pick saved on an earlier visit. */
  readonly recallPick: () => void;
  readonly openCard: (start: CardStart) => void;
  readonly closeCard: () => void;
}

/** Where `auth/pendingRaccoon.ts` keeps a pick: with none there, its code is not fetched. */
const PICK_KEY = 'roomate.pending.raccoon';

function holds(key: string): boolean {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    /* Storage refused: a first visit, as far as anyone can tell. */
    return false;
  }
}

/** Whether anybody has been signed in here, so the account client is worth its weight. */
export function mayBeSignedIn(): boolean {
  return holds(SIGNED_IN_KEY);
}

export const useSiteAccount = create<SiteAccountStore>((set) => ({
  status: 'unknown',
  name: '',
  returning: holds(FLAT_SAVE_KEY),
  card: null,
  start: 'signin',
  awake: false,
  pick: null,
  wake: () => {
    set({ awake: true });
  },
  moveIn: (id) => {
    set({ pick: id, awake: true, card: 'signup', start: 'signup' });
    /* Loaded on demand so its schema stays out of the landing's first load. */
    void Promise.all([import('../../auth/pendingRaccoon.ts'), import('@roomate/shared')]).then(
      ([{ rememberRaccoonChoice }, { characterIdSchema }]) => {
        /* Only playable raccoons are offered, and every one of them parses
           (`siteAccount.test.ts`); a raccoon the account cannot hold is not kept. */
        const parsed = characterIdSchema.safeParse(id);
        if (parsed.success) rememberRaccoonChoice(parsed.data);
      },
    );
  },
  recallPick: () => {
    if (!holds(PICK_KEY)) return;
    void import('../../auth/pendingRaccoon.ts').then(({ pendingRaccoon }) => {
      const saved = pendingRaccoon();
      if (saved !== null) set({ pick: saved });
    });
  },
  openCard: (start) => {
    set({ awake: true, card: start, start });
  },
  closeCard: () => {
    set({ card: null });
  },
}));
