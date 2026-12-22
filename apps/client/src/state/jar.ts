/**
 * The Jar: the player's wallet, as the shell holds it.
 *
 * Every rule about money already exists in `packages/sim/src/economy`. This
 * store owns none of them. It holds the state those functions take and give
 * back — a ledger, a pot, some goals, some requests, some papers — writes it
 * to localStorage, and calls into the simulation for every movement. There is
 * no arithmetic on a balance anywhere in this file or in any screen above it.
 *
 * **One balance, not two.** `profile.coinsMinor` is what the rest of the app
 * already reads: the coin chip, the shop, the day recap. The ledger here is
 * the account of how that number got where it is. They are kept in step two
 * ways:
 *
 * - every movement the Jar makes moves the profile by the same amount, in
 *   the same call;
 * - `reconcile` catches anything that moved the purse without telling the
 *   Jar — a shop purchase, a chore wage — and writes it into the Trail as one
 *   line, so the ledger still adds up to the balance it claims.
 *
 * Nothing here sells coins for real money, and nothing ever will.
 */

import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { z } from 'zod';
import { readFlatSave } from './flatSave.ts';
import {
  askFor,
  cancelRequest,
  credit,
  debit,
  declineRequest,
  deposit,
  isUsername,
  normaliseUsername,
  canSend,
  creditOnce,
  EARNING_KEYS_KEPT,
  askReply,
  roommateAskToday,
  transferOnce,
  applyForPaper,
  openGoal,
  potShares,
  reachGoal,
  reviewSend,
  openWallet,
  payRequest,
  withdraw,
  type Goal,
  type MoneyRequest,
  type Savings,
  type Txn,
  type TxnKind,
  type Wallet,
  type WalletClock,
} from '@roomate/sim';
import {
  CHARACTERS,
  documentById,
  PURSE,
  ROOMMATE_ASKS,
  ROOMMATES,
  t,
  type HeldDocument,
} from '@roomate/content';
import { takePurseNotes, type PurseNote } from './purseNotes.ts';
import { useProfile } from './profile.ts';
import { useDayRecap } from './dayRecap.ts';
import { useGameStore } from '../game/store.ts';
import { reportSaveIssue } from './saveHealth.ts';
import { tellStory } from '../story/missions/bus.ts';
import { useNotices } from './notices.ts';
import { canSendCoin } from './sendCoin.ts';
import { dayOneClock } from './firstMorning.ts';

const STORAGE_KEY = 'roomate.jar.v1';

/** The handle a player falls back to before they have named themselves. */
export const DEFAULT_HANDLE = 'roomate';

/** The paper every raccoon has from the day they move in. */
const FIRST_PAPER: HeldDocument = { id: 'resident-card', issuedDay: 1 };

const TXN_KINDS = [
  'earn',
  'spend',
  'transfer-out',
  'transfer-in',
  'refund',
  'rent',
  'bill',
  'save',
  'unsave',
] as const satisfies readonly TxnKind[];

const txnSchema: z.ZodType<Txn> = z.object({
  id: z.number().int().positive(),
  kind: z.enum(TXN_KINDS),
  amountMinor: z.number().int().positive(),
  balanceAfter: z.number().int(),
  day: z.number().int().nonnegative(),
  minuteOfDay: z.number().nonnegative(),
  counterparty: z.string(),
  note: z.string(),
});

/*
 * Rebuilt field by field rather than passed straight through: `Goal` says
 * `itemId?: string`, and a key that is present and undefined is not the same
 * thing as a key that is absent. The two optional fields are therefore only
 * spread in when they are really there.
 */
const goalSchema = z
  .object({
    id: z.number().int().positive(),
    label: z.string().min(1),
    targetMinor: z.number().int().positive(),
    itemId: z.string().optional(),
    openedDay: z.number().int().nonnegative(),
    reachedDay: z.number().int().nonnegative().optional(),
  })
  .transform((raw): Goal => ({
    id: raw.id,
    label: raw.label,
    targetMinor: raw.targetMinor,
    openedDay: raw.openedDay,
    ...(raw.itemId === undefined ? {} : { itemId: raw.itemId }),
    ...(raw.reachedDay === undefined ? {} : { reachedDay: raw.reachedDay }),
  }));

const requestSchema: z.ZodType<MoneyRequest> = z.object({
  id: z.number().int().positive(),
  from: z.string(),
  to: z.string(),
  amountMinor: z.number().int().positive(),
  note: z.string(),
  day: z.number().int().nonnegative(),
  minuteOfDay: z.number().nonnegative(),
  status: z.enum(['pending', 'paid', 'declined', 'cancelled', 'expired']),
});

/** One movement of the Stash: positive in, negative out. */
export interface StashMove {
  readonly day: number;
  readonly amountMinor: number;
}

const stashMoveSchema: z.ZodType<StashMove> = z.object({
  day: z.number().int().nonnegative(),
  amountMinor: z.number().int(),
});

const paperSchema: z.ZodType<HeldDocument> = z.object({
  id: z.string().min(1),
  issuedDay: z.number().int().nonnegative(),
});

/**
 * Every field carries its own fallback, the same rule the profile keeps: one
 * unreadable goal must cost the player that goal and not their whole ledger.
 */
const persistedSchema = z.object({
  ledger: z.array(txnSchema).catch([]),
  potMinor: z.number().int().nonnegative().catch(0),
  goals: z.array(goalSchema).catch([]),
  nextGoalId: z.number().int().positive().catch(1),
  requests: z.array(requestSchema).catch([]),
  nextRequestId: z.number().int().positive().catch(1),
  /**
   * What has gone in and out of the Stash, newest last.
   *
   * Kept because a goal's "n days at this rate" has to be measured against
   * saving, not against spending: the two are both money leaving the wallet
   * and quoting one as the other told the player a number that was not true.
   * Capped, because this is a rate over a week and not a second history.
   */
  stashMoves: z.array(stashMoveSchema).catch([]).default([]),
  papers: z.array(paperSchema).catch([FIRST_PAPER]),
  /**
   * The keys of one-off movements already made (`creditOnce`,
   * `transferOnce`): a story reward paid here is never paid again, even if
   * the story's own save lost the claim, and one Send leaves only once.
   */
  settledKeys: z.array(z.string().min(1).max(120)).catch([]).default([]),
});
export type PersistedJar = z.infer<typeof persistedSchema>;

const DEFAULTS: PersistedJar = {
  ledger: [],
  potMinor: 0,
  goals: [],
  nextGoalId: 1,
  requests: [],
  nextRequestId: 1,
  stashMoves: [],
  papers: [FIRST_PAPER],
  settledKeys: [],
};

/** Read one stored jar. Exported so the save rules are testable without a browser. */
export function parseJar(stored: unknown): PersistedJar {
  const result = persistedSchema.safeParse(stored);
  return result.success ? result.data : DEFAULTS;
}

function read(): PersistedJar {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    reportSaveIssue('blocked');
    return DEFAULTS;
  }
  if (raw === null) return DEFAULTS;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parseJar(parsed);
  } catch {
    reportSaveIssue('unreadable');
    return DEFAULTS;
  }
}

function write(jar: PersistedJar): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jar));
  } catch {
    reportSaveIssue('blocked');
  }
}

/**
 * The handle other players send coins to.
 *
 * The Den lets a player set one. Until they have, it is built from the name
 * they chose, so nobody has to invent a second identity before they can be
 * paid. Anything the wallet would not accept — too short, spaces,
 * punctuation — falls back rather than producing a name no transfer reaches.
 */
export function handleFor(handle: string, name: string): string {
  if (isUsername(handle)) return normaliseUsername(handle);
  const stripped = normaliseUsername(name).replace(/[^a-z0-9_-]/g, '');
  return isUsername(stripped) ? normaliseUsername(stripped) : DEFAULT_HANDLE;
}

/**
 * The handles a Send can reach: the flat's roommates, by id, never the
 * player's own raccoon. Until a server-backed transfer to a known player
 * exists, these are the only wallets the game holds for anyone else.
 */
export function housemateHandles(player: string): readonly string[] {
  return ROOMMATES.filter((mate) => mate.id !== player).map((mate) => mate.id);
}

/** The player's own handle, live. */
function ownHandle(): string {
  const profile = useProfile.getState();
  return handleFor(profile.handle, profile.name);
}

/**
 * Put the ledger back in step with the purse.
 *
 * The shop, a chore wage and the rent all move `profile.coinsMinor` without
 * going through the Jar. Rather than let the Trail quietly disagree with the
 * balance above it, the difference is written down as one line: money in, or
 * money out, with a note saying it happened in the flat. The first one on an
 * empty ledger is the opening balance.
 *
 * Pure, and the only place the two numbers are ever compared. The movement
 * itself is `credit` and `debit` from the simulation, so a difference that
 * cannot be written — a fraction arriving from a corrupt save — leaves the
 * wallet exactly as it was rather than inventing an entry.
 */
export function reconcile(
  wallet: Wallet,
  purseMinor: number,
  at: WalletClock,
  notes: readonly PurseNote[] = [],
): Wallet {
  const gap = purseMinor - wallet.balanceMinor;
  if (gap === 0) return wallet;
  /*
   * Each explained movement gets its own line, money in first so the
   * spending after it can always be met (Lane F, wave 90). Only when the
   * notes account for the whole gap: notes that do not add up are a sync
   * that raced a movement, and one honest lump beats lines that overshoot.
   */
  const explained = notes.reduce((sum, one) => sum + one.amountMinor, 0);
  if (wallet.ledger.length > 0 && notes.length > 0 && explained === gap) {
    let book = wallet;
    const ordered = [...notes].sort((a, b) => b.amountMinor - a.amountMinor);
    for (const one of ordered) {
      const moved =
        one.amountMinor > 0
          ? credit(book, one.amountMinor, 'earn', one.note, at)
          : debit(book, -one.amountMinor, 'spend', one.note, at);
      if (!moved.ok) return lump(wallet, gap, at);
      book = moved.wallet;
    }
    return book;
  }
  return lump(wallet, gap, at);
}

/** The whole gap as one line: what the flat moved without saying why. */
function lump(wallet: Wallet, gap: number, at: WalletClock): Wallet {
  if (gap > 0) {
    const note = wallet.ledger.length === 0 ? t('jar.note.opening') : t('jar.note.earned');
    const moved = credit(wallet, gap, 'earn', note, at);
    return moved.ok ? moved.wallet : wallet;
  }
  const moved = debit(wallet, -gap, 'spend', t('jar.note.spent'), at);
  return moved.ok ? moved.wallet : wallet;
}

export interface JarStore extends PersistedJar {
  /** The wallet the simulation's functions take. Rebuilt from the ledger. */
  readonly wallet: Wallet;
  readonly savings: Savings;
  /** Writes whatever moved the purse behind the Jar's back into the Trail. */
  readonly sync: (purseMinor: number, at: WalletClock) => void;
  /**
   * Money earned in the world, with the note the Trail should carry.
   *
   * Wages used to arrive the long way round: whatever paid the player moved
   * `profile.coinsMinor`, and `reconcile` later wrote the difference into
   * the Trail as "Earned in the flat" — which is the wrong sentence for a
   * shift at the market hall, and no sentence at all for the one after it
   * on the same day. This moves the coins and names them in one call, so a
   * day's work reads as a day's work.
   */
  readonly earn: (amountMinor: number, note: string, at: WalletClock) => Earned;
  /**
   * An earning owed for one thing that happened once, under its key. A key
   * already paid moves nothing and answers `txn: null`, so the caller can
   * close the debt it was settling without paying it twice.
   */
  readonly earnOnce: (
    key: string,
    amountMinor: number,
    note: string,
    at: WalletClock,
  ) => EarnedOnce;
  /**
   * Money spent in the world on something with no till of its own: a tab
   * settled in a story scene. The debit is the simulation's, so a purse
   * that cannot cover it is refused and nothing moves.
   */
  readonly spend: (amountMinor: number, note: string, at: WalletClock) => Earned;
  /**
   * Coins to a roommate in the flat, once per `key` (one key per Send form).
   * Any other handle is refused: no wallet outside the flat can receive yet.
   */
  /**
   * The wallet a till (the shop, a counter, a resale) debits or credits: the
   * Jar's own, caught up with the purse first. The till's sim call writes the
   * entry with the thing's name, and `landTill` keeps it, so a purchase reads
   * "Instant noodles" in the Trail rather than "Spent in the flat".
   */
  readonly tillWallet: (at: WalletClock) => Wallet;
  /**
   * Keep what a till's sim call returned. Refused (nothing moves) unless it
   * is this wallet plus exactly one entry worth `purseDelta`.
   */
  readonly landTill: (next: Wallet, purseDelta: number) => boolean;
  readonly send: (
    to: string,
    amountMinor: number,
    note: string,
    at: WalletClock,
    key: string,
  ) => Sent;
  readonly ask: (to: string, amountMinor: number, note: string, at: WalletClock) => Asked;
  readonly pay: (requestId: number, at: WalletClock) => Settled;
  readonly decline: (requestId: number) => void;
  /**
   * A new day in the flat: a roommate may ask for money (`roommateAskToday`,
   * seeded, at most once per day), and their asks left unanswered past
   * `ROOMMATE_ASKS.lapseDays` lapse.
   */
  readonly hearRoommates: (
    seed: string,
    cast: readonly string[],
    player: string,
    at: WalletClock,
  ) => void;
  readonly cancel: (requestId: number) => void;
  readonly putBy: (amountMinor: number, at: WalletClock) => Moved;
  readonly takeOut: (amountMinor: number, at: WalletClock) => Moved;
  readonly saveFor: (label: string, targetMinor: number, today: number) => Opened;
  /** Mark a goal reached. The coins stay in the Stash; this closes the goal. */
  readonly reachedGoal: (goalId: number, today: number) => void;
  /**
   * Apply for a paper at its office (`applyForPaper`): the fee leaves the
   * purse and the paper is issued in the same write, or neither happens.
   */
  readonly applyFor: (paperId: string, at: WalletClock) => Settled;
  readonly reset: () => void;
}

/** What a send gave back: the entry it wrote, or the reason it did not happen. */
export type Sent =
  { readonly ok: true; readonly txn: Txn } | { readonly ok: false; readonly reason: string };
/** What a wage gave back: the Trail entry it wrote, or why it did not. */
export type Earned =
  { readonly ok: true; readonly txn: Txn } | { readonly ok: false; readonly reason: string };
/** What a keyed earning gave back: the entry, null when already paid, or why not. */
export type EarnedOnce =
  { readonly ok: true; readonly txn: Txn | null } | { readonly ok: false; readonly reason: string };
export type Asked =
  | { readonly ok: true; readonly request: MoneyRequest }
  | { readonly ok: false; readonly reason: string };
export type Settled = { readonly ok: true } | { readonly ok: false; readonly reason: string };
export type Moved = { readonly ok: true } | { readonly ok: false; readonly reason: string };
export type Opened =
  { readonly ok: true; readonly goal: Goal } | { readonly ok: false; readonly reason: string };

/** Rebuild the wallet the simulation takes from what was stored. */
function walletFrom(jar: PersistedJar, username: string): Wallet {
  const last = jar.ledger.at(-1);
  return {
    username,
    balanceMinor: last?.balanceAfter ?? 0,
    ledger: jar.ledger,
  };
}

/** How many Stash movements are kept. A rate over a week needs no more. */
export const STASH_MOVES_KEPT = 60;

/** Add one movement, dropping the oldest once the list is full. */
function noteMove(moves: readonly StashMove[], day: number, amountMinor: number): StashMove[] {
  return [...moves, { day, amountMinor }].slice(-STASH_MOVES_KEPT);
}

/**
 * What goes into the Stash on an average day, over the last `days` days.
 *
 * Never below nought: a week where more came out than went in is a week
 * with no saving rate, not a negative one, and a goal cannot be further
 * away than never.
 */
export function savedPerDay(moves: readonly StashMove[], today: number, days: number): number {
  if (days <= 0) return 0;
  const recent = moves.filter((move) => today - move.day < days);
  const net = recent.reduce((sum, move) => sum + move.amountMinor, 0);
  return Math.max(0, Math.floor(net / days));
}

export const useJar = create<JarStore>((set, get) => {
  const stored = read();
  const username = ownHandle();

  /** Store the wallet a simulation call handed back, and mirror the purse. */
  const land = (wallet: Wallet, purseDelta: number): void => {
    set({ ledger: [...wallet.ledger], wallet });
    /*
     * The Jar (and any earning key) is on disk before the purse moves, so a
     * write lost between the two can never leave a paid key unrecorded.
     */
    write(snapshot(get()));
    if (purseDelta !== 0) useProfile.getState().addCoins(purseDelta);
  };

  return {
    ...stored,
    wallet: walletFrom(stored, username),
    savings: { username, potMinor: stored.potMinor },

    sync: (purseMinor, at) => {
      const wallet = get().wallet;
      const next = reconcile(wallet, purseMinor, at, takePurseNotes());
      if (next === wallet) return;
      set({ ledger: [...next.ledger], wallet: next });
      write(snapshot(get()));
    },

    earn: (amountMinor, note, at) => {
      const moved = credit(get().wallet, amountMinor, 'earn', note, at);
      if (!moved.ok) return { ok: false, reason: moved.reason };
      land(moved.wallet, amountMinor);
      useProfile.getState().addStats({ coinsEarnedMinor: amountMinor });
      return { ok: true, txn: moved.txn };
    },

    earnOnce: (key, amountMinor, note, at) => {
      const moved = creditOnce(get().wallet, get().settledKeys, key, amountMinor, note, at);
      if (!moved.ok) return { ok: false, reason: moved.reason };
      if (moved.txn === null) return { ok: true, txn: null };
      /* The key is stored in the same write as the coins. */
      set({ settledKeys: [...moved.keys] });
      land(moved.wallet, amountMinor);
      useProfile.getState().addStats({ coinsEarnedMinor: amountMinor });
      return { ok: true, txn: moved.txn };
    },

    spend: (amountMinor, note, at) => {
      const moved = debit(get().wallet, amountMinor, 'spend', note, at);
      if (!moved.ok) return { ok: false, reason: moved.reason };
      land(moved.wallet, -amountMinor);
      tellStory({ type: 'paid', payment: 'spend', amountMinor, note });
      return { ok: true, txn: moved.txn };
    },

    tillWallet: (at) => {
      get().sync(useProfile.getState().coinsMinor, at);
      return get().wallet;
    },

    landTill: (next, purseDelta) => {
      const wallet = get().wallet;
      const added = next.ledger.at(-1);
      const fits =
        next.username === wallet.username &&
        next.ledger.length === wallet.ledger.length + 1 &&
        added !== undefined &&
        next.balanceMinor === wallet.balanceMinor + purseDelta &&
        added.balanceAfter === next.balanceMinor;
      if (!fits) return false;
      land(next, purseDelta);
      if (purseDelta < 0) {
        tellStory({ type: 'paid', payment: 'spend', amountMinor: -purseDelta, note: added.note });
      }
      return true;
    },

    send: (to, amountMinor, note, at, key) => {
      const { wallet, settledKeys } = get();
      const review = reviewSend(
        wallet,
        to,
        amountMinor,
        note,
        at.day,
        [],
        housemateHandles(useProfile.getState().characterId),
      );
      if (!canSend(review)) {
        const stop = review.findings.find((finding) => finding.level === 'stop');
        return { ok: false, reason: stop?.reason ?? t('send.failed') };
      }
      const moved = transferOnce(
        wallet,
        settledKeys,
        key,
        normaliseUsername(to),
        amountMinor,
        note,
        at,
      );
      if (!moved.ok) return { ok: false, reason: moved.reason };
      if (moved.txn === null) return { ok: false, reason: t('send.already') };
      set({ settledKeys: [...moved.keys] });
      land(moved.wallet, -amountMinor);
      tellStory({ type: 'paid', payment: 'transfer', amountMinor, note });
      return { ok: true, txn: moved.txn };
    },

    ask: (to, amountMinor, note, at) => {
      const { nextRequestId, requests, wallet } = get();
      const made = askFor(nextRequestId, wallet.username, to, amountMinor, note, at);
      if (!made.ok) return { ok: false, reason: made.reason };
      set({ requests: [...requests, made.request], nextRequestId: nextRequestId + 1 });
      write(snapshot(get()));
      return { ok: true, request: made.request };
    },

    pay: (requestId, at) => {
      const { requests, wallet } = get();
      const request = requests.find((candidate) => candidate.id === requestId);
      if (request === undefined) return { ok: false, reason: t('send.failed') };
      /*
       * Settling a request is coins going to another player, so it answers to
       * the same guard a typed send does. It used to answer to none: the cap
       * lives in the Send screen, and `sentOnDay` counts every transfer out —
       * so paying a 5,000 request with one tap was never checked, and then
       * silently spent the whole day's allowance. The next 1-coin send died
       * with "That is more than you can send in one day", for a reason the
       * player was never shown and a payment nothing had warned them about.
       *
       * Only the refusals apply here. A lookalike or a stranger is a worry
       * about a name the player typed; this name came off a request they were
       * sent, and there is no second name to confuse it with.
       */
      const review = reviewSend(wallet, request.from, request.amountMinor, request.note, at.day);
      if (!canSend(review)) {
        const stop = review.findings.find((finding) => finding.level === 'stop');
        return { ok: false, reason: stop?.reason ?? t('send.failed') };
      }
      const settled = payRequest(request, wallet, openWallet(request.from), at);
      if (!settled.ok) return { ok: false, reason: settled.reason };
      set({
        requests: requests.map((candidate) =>
          candidate.id === requestId ? settled.request : candidate,
        ),
      });
      land(settled.payer, -request.amountMinor);
      replyFrom(request.from, request.id, true);
      return { ok: true };
    },

    hearRoommates: (seed, cast, player, at) => {
      const { requests, nextRequestId, settledKeys, wallet } = get();
      const lapsed = requests.map((request) =>
        request.status === 'pending' &&
        cast.includes(request.from) &&
        at.day - request.day > ROOMMATE_ASKS.lapseDays
          ? { ...request, status: 'expired' as const }
          : request,
      );
      const key = `ask:${String(at.day)}`;
      /* Nobody asks for Coin in a build where it cannot be sent. */
      const drawn =
        !canSendCoin() || settledKeys.includes(key)
          ? null
          : roommateAskToday(seed, at.day, cast, player, lapsed);
      const made =
        drawn === null
          ? null
          : askFor(nextRequestId, drawn.from, wallet.username, drawn.amountMinor, drawn.note, at);
      const changed = lapsed.some((request, i) => request !== requests[i]);
      if (made === null || !made.ok) {
        if (!changed) return;
        set({ requests: lapsed });
      } else {
        set({
          requests: [...lapsed, made.request],
          nextRequestId: nextRequestId + 1,
          settledKeys: [...settledKeys, key].slice(-EARNING_KEYS_KEPT),
        });
      }
      write(snapshot(get()));
    },

    decline: (requestId) => {
      const requests = get().requests;
      const request = requests.find((candidate) => candidate.id === requestId);
      if (request === undefined) return;
      const turned = declineRequest(request);
      if (!turned.ok) return;
      set({
        requests: requests.map((candidate) =>
          candidate.id === requestId ? turned.request : candidate,
        ),
      });
      write(snapshot(get()));
      replyFrom(request.from, request.id, false);
    },

    cancel: (requestId) => {
      const requests = get().requests;
      const request = requests.find((candidate) => candidate.id === requestId);
      if (request === undefined) return;
      const taken = cancelRequest(request);
      if (!taken.ok) return;
      set({
        requests: requests.map((candidate) =>
          candidate.id === requestId ? taken.request : candidate,
        ),
      });
      write(snapshot(get()));
    },

    putBy: (amountMinor, at) => {
      const { wallet, savings } = get();
      const moved = deposit(wallet, savings, amountMinor, at);
      if (!moved.ok) return { ok: false, reason: moved.reason };
      set({
        savings: moved.savings,
        potMinor: moved.savings.potMinor,
        stashMoves: noteMove(get().stashMoves, at.day, amountMinor),
      });
      land(moved.wallet, -amountMinor);
      return { ok: true };
    },

    takeOut: (amountMinor, at) => {
      const { wallet, savings } = get();
      const moved = withdraw(wallet, savings, amountMinor, at);
      if (!moved.ok) return { ok: false, reason: moved.reason };
      set({
        savings: moved.savings,
        potMinor: moved.savings.potMinor,
        stashMoves: noteMove(get().stashMoves, at.day, -amountMinor),
      });
      land(moved.wallet, amountMinor);
      return { ok: true };
    },

    saveFor: (label, targetMinor, today) => {
      const { goals, nextGoalId } = get();
      const made = openGoal(nextGoalId, label, targetMinor, today, goals);
      if (!made.ok) return { ok: false, reason: made.reason };
      set({ goals: [...goals, made.goal], nextGoalId: nextGoalId + 1 });
      write(snapshot(get()));
      return { ok: true, goal: made.goal };
    },

    /*
     * Nothing called `reachGoal`, so no goal was ever marked reached, and a
     * reached goal is what `unreached` filters on. So a finished goal stayed
     * on the Stash list and on the Jar card for ever, and once five were
     * open the Stash refused a sixth with "Finish one of these first" — an
     * instruction to do the one thing the game had no way of doing. The
     * coins are deliberately left in the pot: reaching a goal and spending
     * it are two different days in the Trail.
     */
    applyFor: (paperId, at) => {
      const done = applyForPaper(get().papers, paperId, at.day);
      if (!done.ok) return done;
      const name = documentById(paperId)?.name ?? paperId;
      const wallet = get().tillWallet(at);
      if (done.feeMinor === 0) {
        set({ papers: [...done.papers] });
        write(snapshot(get()));
        return { ok: true };
      }
      const moved = debit(wallet, done.feeMinor, 'bill', name, at);
      if (!moved.ok) return { ok: false, reason: moved.reason };
      set({ papers: [...done.papers] });
      land(moved.wallet, -done.feeMinor);
      tellStory({ type: 'paid', payment: 'bill', amountMinor: done.feeMinor, note: name });
      return { ok: true };
    },

    reachedGoal: (goalId, today) => {
      const { goals, potMinor } = get();
      const shares = potShares(goals, potMinor);
      const next = goals.map((goal) =>
        goal.id === goalId ? reachGoal(goal, shares.get(goal.id) ?? 0, today) : goal,
      );
      if (next.every((goal, i) => goal === goals[i])) return;
      set({ goals: next });
      write(snapshot(get()));
    },

    reset: () => {
      const fresh = ownHandle();
      set({
        ...DEFAULTS,
        wallet: walletFrom(DEFAULTS, fresh),
        savings: { username: fresh, potMinor: 0 },
      });
      write(DEFAULTS);
    },
  };
});

/**
 * Keep the wallet's handle in step with the one the player actually has.
 *
 * `useJar` is built once, when this module is evaluated, so the handle it
 * read then would otherwise be the handle for the rest of the session. That
 * broke every check that compares the two, and the self-send stop worst of
 * all: a player who named themselves after the store was built, or changed
 * their handle in the Den, could send coins to their own new name. The guard
 * compared it against the old one, saw a stranger, and let it through — and
 * because the client keeps only the sender's half of a transfer, the coins
 * left the purse with nothing crediting them back.
 *
 * So the handle is followed, not sampled. The guard stays the thing that
 * enforces the rule; this only makes sure it is told the truth.
 */
useProfile.subscribe((state) => {
  const username = handleFor(state.handle, state.name);
  const { wallet, savings } = useJar.getState();
  if (wallet.username === username) return;
  useJar.setState({
    wallet: { ...wallet, username },
    savings: { ...savings, username },
  });
});

/**
 * Apply what a till's sim call did to the wallet `tillWallet` handed it.
 *
 * The Trail line reads `label` (where the money went: "At the bar"), or,
 * with `keepItemName`, the sim's own note (what it was: "Instant noodles").
 * If the Jar will not take the wallet back (it moved in between), the purse
 * still moves with the label as its note: a thing is never handed over for
 * nothing.
 */
export function settleTill(
  next: Wallet,
  purseDelta: number,
  label: string,
  keepItemName = false,
): void {
  const last = next.ledger.at(-1);
  const named =
    keepItemName && last !== undefined && last.note !== ''
      ? next
      : {
          ...next,
          ledger:
            last === undefined
              ? next.ledger
              : [...next.ledger.slice(0, -1), { ...last, note: label }],
        };
  if (!useJar.getState().landTill(named, purseDelta)) {
    useProfile.getState().addCoins(purseDelta, label);
  }
}

/** The wallet a till takes, already caught up with the purse. */
export function tillWallet(at: WalletClock): Wallet {
  return useJar.getState().tillWallet(at);
}

/**
 * A roommate answers back when their ask is paid or turned down: one line,
 * from their own book in `ROOMMATE_ASKS`, into the phone's notices. Anyone
 * with no book (a player's handle) says nothing.
 */
function replyFrom(from: string, requestId: number, paid: boolean): void {
  const line = askReply(from, requestId, paid);
  if (line === null) return;
  const name = CHARACTERS.find((character) => character.id === from)?.name ?? from;
  useNotices.getState().add('message', `${name}: ${line}`, Date.now());
}

function snapshot(store: JarStore): PersistedJar {
  return {
    ledger: store.ledger,
    potMinor: store.potMinor,
    goals: store.goals,
    nextGoalId: store.nextGoalId,
    requests: store.requests,
    nextRequestId: store.nextRequestId,
    stashMoves: store.stashMoves,
    papers: store.papers,
    settledKeys: store.settledKeys,
  };
}

/**
 * The sim day and minute the Jar writes on an entry.
 *
 * Three things know what day it is and the latest of them wins. The live
 * clock is only running inside the flat. The recaps say which days have
 * already finished, so the day after the last of them is the one being
 * lived. And the ledger itself is evidence: a jar holding an entry written
 * on day four cannot be on day three, however quiet the other two are.
 */
export function useJarClock(): WalletClock {
  const history = useDayRecap((s) => s.history);
  const clock = useGameStore((s) => s.clock);
  const ledger = useJar((s) => s.ledger);
  const lastFinished = history.reduce((top, day) => Math.max(top, day.day), 0);
  const lastWritten = ledger.reduce((top, txn) => Math.max(top, txn.day), 0);
  /*
   * Outside the flat the live clock has not started, and every line bought
   * from a menu was stamped 00:00. The flat's saved clock is the time the
   * player left it at, and a fresh flat starts at the sim's own first minute,
   * so a line says the hour the player would see on walking back in.
   */
  const stopped = clock.day === 1 && clock.minuteOfDay === 0;
  const resting = useMemo(
    () => (stopped ? (readFlatSave()?.clock ?? dayOneClock()) : null),
    [stopped],
  );
  const now = resting ?? clock;
  return {
    day: Math.max(1, now.day, lastFinished + 1, lastWritten),
    minuteOfDay: now.minuteOfDay,
  };
}

/**
 * Keep the ledger in step with the purse while a money screen is open.
 *
 * Run as an effect, not during the render: the shop and the flat move the
 * purse while the Jar is not looking, and the catch-up entry has to be
 * written once, after the screen has painted, rather than in the middle of
 * rendering it.
 */
export function useJarInStep(): void {
  const purseMinor = useProfile((s) => s.coinsMinor);
  const at = useJarClock();
  const sync = useJar((s) => s.sync);
  const day = at.day;
  const minuteOfDay = at.minuteOfDay;
  useEffect(() => {
    sync(purseMinor, { day, minuteOfDay });
  }, [sync, purseMinor, day, minuteOfDay]);
}

/**
 * The player's own purse: what the HUD's coin chip shows, what a desk
 * charges, and what the Jar calls "yours" once it is in step. The Jar
 * mirrors every move it makes into it (`land`), and `sync` writes anything
 * that moved it elsewhere into the Trail, so the two never disagree.
 */
export function yoursMinor(profile: { readonly coinsMinor: number }): number {
  return profile.coinsMinor;
}

/** What a fresh player starts with, so a first run reads as a real jar. */
export const OPENING_BALANCE = PURSE.start;
