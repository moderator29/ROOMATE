/**
 * What the site knows about the visitor, without loading the game.
 *
 * Two facts decide the gold key: whether this device has a flat saved
 * (then it says Continue), and whether somebody is signed in (then the
 * account keys give way to their name). The first is one storage read.
 * The second needs the account client, which is large, so it is woken when
 * the page is idle or the moment somebody reaches for Sign in, and mirrored
 * here by `AccountEntry`.
 */

import { create } from 'zustand';

/**
 * The flat's save key. It must match `STORAGE_KEY` in `state/flatSave.ts`,
 * which this module cannot import without pulling the game in;
 * `siteAccount.test.ts` holds the two together.
 */
export const FLAT_SAVE_KEY = 'roomate.flat.v1';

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
  readonly wake: () => void;
  readonly openCard: (start: CardStart) => void;
  readonly closeCard: () => void;
}

function hasFlatSave(): boolean {
  try {
    return window.localStorage.getItem(FLAT_SAVE_KEY) !== null;
  } catch {
    /* Storage refused: a first visit, as far as anyone can tell. */
    return false;
  }
}

export const useSiteAccount = create<SiteAccountStore>((set) => ({
  status: 'unknown',
  name: '',
  returning: hasFlatSave(),
  card: null,
  start: 'signin',
  awake: false,
  wake: () => {
    set({ awake: true });
  },
  openCard: (start) => {
    set({ awake: true, card: start, start });
  },
  closeCard: () => {
    set({ card: null });
  },
}));
