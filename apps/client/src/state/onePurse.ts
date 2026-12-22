/**
 * The one purse every screen spends through.
 *
 * A screen asks to buy a thing under an intent id and waits for the answer.
 * It never learns where the answer came from. There are two answers to
 * "where":
 *
 * - **server**: the purse the game server owns. The store here is a mirror:
 *   it shows what the server last said and never decides. Built against
 *   backend's `docs/team/purse-contract.md`; not selectable until that page
 *   and its schemas are final and earning is settled there too, because a
 *   shop on one purse while wages land in another is two purses again.
 * - **device**: a build with no game server at all (solo, development). The
 *   same rule (`buyOnce` in `packages/sim`) runs here against this device's
 *   save. It is labelled as such and can never send coins, earn a shared
 *   reward or appear on anything shared.
 *
 * Every purchase is `async` under both, so a screen has one code path: a
 * waiting state, then a receipt or a refusal that says whether trying the
 * same intent again could work.
 */

import { t } from '@roomate/content';
import type { PurchaseReceipt, TillRefusalCode, WalletClock } from '@roomate/sim';
import { useThings } from './things.ts';

export type PurseKind = 'device' | 'server';

/** What a screen asks for. Never a price. */
export interface PurseAsk {
  /** Made once per press and sent unchanged on every retry of that press. */
  readonly intentId: string;
  readonly itemId: string;
  readonly count: number;
  /** The counter it is bought at, when it is not the corner shop. */
  readonly venueId?: string;
}

export type PurseRefusalCode = TillRefusalCode | 'unsaved' | 'offline' | 'venue';

export type PurseBought =
  | { readonly ok: true; readonly receipt: PurchaseReceipt; readonly replayed: boolean }
  | {
      readonly ok: false;
      readonly code: PurseRefusalCode;
      /** A sentence a player can read. */
      readonly reason: string;
      readonly shortByMinor: number;
      /** Whether sending the same intent again could go through. */
      readonly retry: boolean;
    };

export interface Purse {
  readonly kind: PurseKind;
  /** A line to show beside the balance, or null when there is nothing to say. */
  readonly notice: string | null;
  readonly buy: (ask: PurseAsk, at: WalletClock) => Promise<PurseBought>;
}

/** Refusals a second try of the same intent can get past. */
const RETRYABLE: ReadonlySet<PurseRefusalCode> = new Set<PurseRefusalCode>(['unsaved', 'offline']);

/** The purse of a build with no server: this device's own save. */
export const devicePurse: Purse = {
  kind: 'device',
  notice: t('purse.device.notice'),
  buy: (ask, at) => {
    const done = useThings
      .getState()
      .buyOnce({ id: ask.intentId, itemId: ask.itemId, count: ask.count }, at, ask.venueId);
    if (done.ok) return Promise.resolve(done);
    return Promise.resolve({ ...done, retry: RETRYABLE.has(done.code) });
  },
};

/** The purse play spends. */
export function purse(): Purse {
  return devicePurse;
}
