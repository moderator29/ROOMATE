/**
 * The one purse every screen spends through.
 *
 * A screen asks to buy a thing under an intent id and waits for the answer.
 * It never learns where the answer came from. There are two answers to
 * "where":
 *
 * - **server**: the purse the game server owns. The store here is a mirror:
 *   it shows what the server last said and never decides
 *   (`state/serverPurse.ts`, against `docs/team/purse-contract.md`).
 * - **device**: a build with no game server at all (solo, development). The
 *   same rule (`buyOnce` in `packages/sim`) runs here against this device's
 *   save. It is labelled as such and can never send coins, earn a shared
 *   reward or appear on anything shared.
 *
 * Every purchase is `async` under both, so a screen has one code path: a
 * waiting state, then a receipt or a refusal that says whether trying the
 * same intent again could work.
 */

import { useEffect } from 'react';
import { t } from '@roomate/content';
import type { PurchaseReceipt, TillRefusalCode, WalletClock } from '@roomate/sim';
import type { PurseGuest, PursePays } from '@roomate/shared';
import { accessToken } from '../auth/session.ts';
import { serverUrl } from '../net/config.ts';
import {
  createServerPurse,
  guestIdentity,
  guestKey,
  httpPurseTransport,
  lastSaid,
  usePurseMirror,
  type PurseTransport,
  type ServerPurse,
} from './serverPurse.ts';
import { useProfile } from './profile.ts';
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

/** The way to the server's purse, for the one other file that asks it: `state/earn.ts`. */
export interface PurseLink {
  readonly transport: PurseTransport;
  readonly identity: () => Promise<string | null>;
  readonly purse: ServerPurse;
}

let link: PurseLink | null = null;

/**
 * The server's purse, made once.
 *
 * Signed in, the player is their account; otherwise this browser's guest
 * key, which the server mints the first time it is asked.
 */
export function purseLink(): PurseLink {
  if (link !== null) return link;
  const base = serverUrl().replace(/^ws/, 'http');
  const transport = httpPurseTransport(base, (input, init) => fetch(input, init));
  const identity = async (): Promise<string | null> => {
    const token = await accessToken();
    return token === undefined ? guestIdentity(transport) : `Bearer ${token}`;
  };
  link = { transport, identity, purse: createServerPurse({ transport, identity }) };
  return link;
}

/**
 * Whether play spends the server's purse.
 *
 * Not yet by default: wages, rent and fares are still settled on the device
 * (`state/jar.ts`), and a shop on one purse while wages land in another is
 * two purses again. `VITE_PURSE=server` turns the mirror on for a local
 * build against backend's server; the default flips in the piece of work
 * that moves earning over and deletes the device write paths.
 */
export function playsOnServer(): boolean {
  const value: unknown = import.meta.env['VITE_PURSE'];
  return value === 'server';
}

/**
 * The player's Coin: the one figure every screen shows. The server's where
 * there is one, this device's own otherwise, and never both.
 *
 * Until the server has answered it is what it said last time. Only a browser
 * that has never been answered shows the device's.
 */
export function useBalance(): number {
  const held = useProfile((s) => s.coinsMinor);
  const said = usePurseMirror((s) => s.view?.balanceMinor);
  const unasked = usePurseMirror((s) => s.phase === 'empty');
  useEffect(() => {
    if (unasked && playsOnServer()) void purseLink().purse.refresh();
  }, [unasked]);
  return playsOnServer() ? (said ?? lastSaid() ?? held) : held;
}

/**
 * Whether the server pays for this now. False until it has said so, and in a
 * build with no server purse: a card that names Coin asks here first.
 */
export function usePays(what: PursePays): boolean {
  const pays = usePurseMirror((s) => s.view?.pays?.includes(what) ?? false);
  return playsOnServer() && pays;
}

/**
 * Real days played, as the server counts them: the only number to show where
 * there is one. Null while it has not said, which is not nought: show what
 * was shown before.
 */
export function useDaysPlayed(): { readonly played: number; readonly today: boolean } | null {
  const days = usePurseMirror((s) => s.view?.days);
  return playsOnServer() ? (days ?? null) : null;
}

/** The purse play spends. */
export function purse(): Purse {
  return playsOnServer() ? purseLink().purse : devicePurse;
}

/**
 * This browser's guest purse key, for joining a room when nobody is signed
 * in: the same key the HTTP purse uses, so a guest has one purse in a room
 * and out of it. Null when the server cannot be reached; the visit then has
 * pocket money for that connection only, as the contract says.
 */
export async function roomGuestKey(): Promise<PurseGuest | null> {
  const base = serverUrl().replace(/^ws/, 'http');
  return guestKey(httpPurseTransport(base, (input, init) => fetch(input, init)));
}
