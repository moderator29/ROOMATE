/**
 * The server's purse, mirrored.
 *
 * Built against `docs/team/purse-contract.md`. This side decides nothing: it
 * sends an intent that names a thing and never an amount, and shows what the
 * server answered. Success is drawn only on `ok: true`; the balance is the
 * answer's `balanceMinor`, never a sum worked out here.
 *
 * One intent id per press. A request that could not be sent, or a purse that
 * could not be written (503), is `offline` with `retry: true`: the screen
 * offers Try again and this same intent goes out again, so a timeout and a
 * retry end as one ledger line.
 *
 * The transport is a seam: HTTP here, the room message when in a room (same
 * schemas, same answers). A screen never learns which.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { t } from '@roomate/content';
import {
  PURSE_ROUTES,
  purseAnswerSchema,
  purseGuestSchema,
  pursePlayedSchema,
  purseViewSchema,
  purseWorkLeftSchema,
  type PurseAnswer,
  type PurseGuest,
  type PurseIntent,
  type PursePlayed,
  type PurseRefusal,
  type PurseView,
  type PurseWorkLeft,
} from '@roomate/shared';
import { TILL_REFUSAL, firstPlace, type PurchaseReceipt } from '@roomate/sim';
import { buyable } from '@roomate/content';
import type { Purse, PurseBought, PurseRefusalCode } from './onePurse.ts';

/** What came back from the wire: a decided answer, or nothing usable. */
export type Sent<T> = { readonly sent: true; readonly body: T } | { readonly sent: false };

/** The way an intent reaches the purse. HTTP below; a room message elsewhere. */
export interface PurseTransport {
  readonly guest: () => Promise<Sent<PurseGuest>>;
  readonly view: (identity: string) => Promise<Sent<PurseView>>;
  readonly intent: (identity: string, intent: PurseIntent) => Promise<Sent<PurseAnswer>>;
  /** How much paid work the player's day still holds. */
  readonly workLeft: (identity: string) => Promise<Sent<PurseWorkLeft>>;
  /** The player is there: said once a minute, answered with the days played. */
  readonly minute: (identity: string) => Promise<Sent<PursePlayed>>;
}

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

/** The purse over HTTP: every decided answer is a 200, refusals included. */
export function httpPurseTransport(base: string, fetcher: Fetcher): PurseTransport {
  const ask = async <T>(
    path: string,
    init: RequestInit,
    parse: (body: unknown) => T | null,
  ): Promise<Sent<T>> => {
    try {
      const response = await fetcher(`${base}${path}`, init);
      if (!response.ok) return { sent: false };
      const body = parse(await response.json());
      return body === null ? { sent: false } : { sent: true, body };
    } catch {
      return { sent: false };
    }
  };
  const read =
    <T>(schema: { safeParse: (value: unknown) => { success: boolean; data?: T } }) =>
    (body: unknown): T | null => {
      const parsed = schema.safeParse(body);
      return parsed.success && parsed.data !== undefined ? parsed.data : null;
    };
  return {
    guest: () => ask(PURSE_ROUTES.guest, { method: 'POST' }, read(purseGuestSchema)),
    view: (identity) =>
      ask(PURSE_ROUTES.view, { headers: { Authorization: identity } }, read(purseViewSchema)),
    minute: (identity) =>
      ask(
        PURSE_ROUTES.minute,
        { method: 'POST', headers: { Authorization: identity } },
        read(pursePlayedSchema),
      ),
    workLeft: (identity) =>
      ask(
        PURSE_ROUTES.workLeft,
        { headers: { Authorization: identity } },
        read(purseWorkLeftSchema),
      ),
    intent: (identity, intent) =>
      ask(
        PURSE_ROUTES.intents,
        {
          method: 'POST',
          headers: { Authorization: identity, 'Content-Type': 'application/json' },
          body: JSON.stringify(intent),
        },
        read(purseAnswerSchema),
      ),
  };
}

export type MirrorPhase = 'empty' | 'loading' | 'ready' | 'offline';

export interface PurseMirror {
  /** The last thing the server said. Null until it has said anything. */
  readonly view: PurseView | null;
  readonly phase: MirrorPhase;
}

/** What the screens read. Written only from a server answer. */
export const usePurseMirror = create<PurseMirror>(() => ({ view: null, phase: 'empty' }));

const SAID_KEY = 'roomate.purse.said.v1';

/**
 * What the server last said the balance was, on an earlier visit: shown for
 * the moment before it answers, so a page never opens on another figure.
 */
export function lastSaid(): number | null {
  try {
    const kept = z.coerce
      .number()
      .int()
      .nonnegative()
      .safeParse(window.localStorage.getItem(SAID_KEY) ?? undefined);
    return kept.success ? kept.data : null;
  } catch {
    return null;
  }
}

/** The only way a purse gets into the mirror: whole, and from the server. */
function hold(view: PurseView): void {
  usePurseMirror.setState({ view, phase: 'ready' });
  try {
    window.localStorage.setItem(SAID_KEY, String(view.balanceMinor));
  } catch {
    // The next visit shows the figure a moment later, that is all.
  }
}

/**
 * The room's `purse` message, sent whenever the purse changes. Pocket money
 * for a visit is left out: that is not the purse this browser keeps.
 */
export function holdFromRoom(payload: unknown): void {
  const said = purseViewSchema.safeParse(payload);
  if (said.success && !said.data.playerId.startsWith('s_')) hold(said.data);
}

/** A refusal in the player's words. Till codes keep the till's own sentences. */
function reasonFor(code: PurseRefusal): string {
  if (code === 'unknown' || code === 'invalid' || code === 'short') return TILL_REFUSAL[code];
  if (code === 'owned' || code === 'mismatch') return TILL_REFUSAL[code];
  return TILL_REFUSAL.invalid;
}

function refusalCode(code: PurseRefusal): PurseRefusalCode {
  return code === 'unknown' || code === 'short' || code === 'owned' || code === 'mismatch'
    ? code
    : 'invalid';
}

const OFFLINE: PurseBought = {
  ok: false,
  code: 'offline',
  reason: t('purse.offline'),
  shortByMinor: 0,
  retry: true,
};

export interface ServerPurseDeps {
  readonly transport: PurseTransport;
  /**
   * The `Authorization` value for this player: `Bearer <token>` signed in,
   * `Guest <id>.<secret>` otherwise, or null when neither can be had.
   */
  readonly identity: () => Promise<string | null>;
}

export interface ServerPurse extends Purse {
  /** Ask the server for the purse and mirror it. False when it did not answer. */
  readonly refresh: () => Promise<boolean>;
}

export function createServerPurse({ transport, identity }: ServerPurseDeps): ServerPurse {
  const refresh = async (): Promise<boolean> => {
    const who = await identity();
    if (who === null) {
      usePurseMirror.setState({ phase: 'offline' });
      return false;
    }
    if (usePurseMirror.getState().view === null) usePurseMirror.setState({ phase: 'loading' });
    const got = await transport.view(who);
    if (!got.sent) {
      usePurseMirror.setState({ phase: 'offline' });
      return false;
    }
    hold(got.body);
    return true;
  };

  return {
    kind: 'server',
    notice: null,
    refresh,
    buy: async (ask) => {
      const who = await identity();
      if (who === null) return OFFLINE;
      const sent = await transport.intent(who, {
        intentId: ask.intentId,
        kind: 'spend',
        what: {
          type: 'item',
          id: ask.itemId,
          count: ask.count,
          ...(ask.venueId === undefined ? {} : { params: { venueId: ask.venueId } }),
        },
      });
      if (!sent.sent) {
        usePurseMirror.setState({ phase: 'offline' });
        return OFFLINE;
      }
      const answer = sent.body;
      const held = usePurseMirror.getState().view;
      if (!answer.ok) {
        if (held !== null) {
          usePurseMirror.setState({ view: { ...held, balanceMinor: answer.balanceMinor } });
        }
        return {
          ok: false,
          code: refusalCode(answer.code),
          reason: reasonFor(answer.code),
          shortByMinor: answer.shortByMinor ?? 0,
          retry: false,
        };
      }
      /* The whole purse again, so lines, places and the ledger are the server's. */
      const fresh = await refresh();
      if (!fresh && held !== null) {
        hold({ ...held, balanceMinor: answer.balanceMinor, owned: answer.owned });
      }
      const receipt: PurchaseReceipt = answer.receipt ?? receiptFromEntry(ask.itemId, answer);
      return { ok: true, receipt, replayed: answer.replayed };
    },
  };
}

/**
 * A receipt for an answer old enough that the server no longer holds one
 * (its receipt book keeps the newest 120). Every figure is the server's own
 * ledger entry; only where the thing went is looked up, from the mirror.
 */
function receiptFromEntry(
  itemId: string,
  answer: Extract<PurseAnswer, { ok: true }>,
): PurchaseReceipt {
  const { entry } = answer;
  const item = buyable(itemId);
  const line = usePurseMirror.getState().view?.lines.find((one) => one.itemId === itemId);
  const paid = Math.abs(entry.amountMinor);
  return {
    intentId: entry.intentId,
    itemId,
    count: entry.count,
    paidMinor: paid,
    unitPriceMinor: Math.round(paid / entry.count),
    leftMinor: entry.balanceMinor,
    place: line?.place ?? (item === undefined ? 'carried' : firstPlace(item)),
    lineId: line?.id ?? 0,
    txnId: 0,
    day: 0,
    minuteOfDay: 0,
  };
}

const GUEST_KEY = 'roomate.purse.guest.v1';

/**
 * This browser's guest identity: made once by the server, kept here.
 *
 * Read with the same schema the server answers with, so a hand-edited key is
 * a missing key and a new one is asked for.
 */
export async function guestKey(transport: PurseTransport): Promise<PurseGuest | null> {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(GUEST_KEY) ?? 'null');
    const kept = purseGuestSchema.safeParse(stored);
    if (kept.success) return kept.data;
  } catch {
    /* Unreadable or blocked: ask for a new one below. */
  }
  const made = await transport.guest();
  if (!made.sent) return null;
  try {
    window.localStorage.setItem(GUEST_KEY, JSON.stringify(made.body));
  } catch {
    /* A browser that keeps nothing gets a purse for this visit only. */
  }
  return made.body;
}

/** The same key as the `Authorization` value the purse's HTTP routes read. */
export async function guestIdentity(transport: PurseTransport): Promise<string | null> {
  const key = await guestKey(transport);
  return key === null ? null : `Guest ${key.playerId}.${key.secret}`;
}
