/**
 * Asking for money, saving money, and paying the same thing every week.
 *
 * `wallet.ts` holds a balance, a ledger and transfers. This is the rest of
 * what a wallet screen offers: **Request**, **Bank** and standing orders.
 *
 * The invariants here are the ones that cost a player real progress if they
 * are wrong, so each has a test:
 *
 * - **A request can be paid once.** Settling marks it paid and returns a new
 *   request; settling a request that is not pending moves no money at all.
 *   Without that, a tap that double-fires pays twice.
 * - **Money is conserved**, by both settling and saving. A deposit moves coins
 *   from the wallet to the pot; the two always sum to what they did before.
 * - **Nothing is random or wall-clock dependent.** Ids are a sequence, times
 *   come from the sim clock.
 *
 * There is no way to buy coins with real money anywhere in this file, and
 * there must never be one. `shop.ts` states the same rule for the shop.
 */

import {
  credit,
  debit,
  normaliseUsername,
  transfer,
  type Wallet,
  type WalletClock,
  type WalletRefusal,
} from './wallet.js';

/** Where a request has got to. */
export type RequestStatus = 'pending' | 'paid' | 'declined' | 'cancelled' | 'expired';

/** One player asking another for coins. */
export interface MoneyRequest {
  readonly id: number;
  /** Who is asking. They receive the coins if it is paid. */
  readonly from: string;
  /** Who is being asked. They pay. */
  readonly to: string;
  readonly amountMinor: number;
  /** What it is for, in a few words: `Rent share`, `The pizza`. */
  readonly note: string;
  readonly day: number;
  readonly minuteOfDay: number;
  readonly status: RequestStatus;
}

/** Refusals, in words a player reads. */
export const BANK_REFUSAL = {
  notPositive: 'Enter an amount above zero.',
  notWhole: 'That is not an amount of money.',
  toSelf: 'You cannot ask yourself for coins.',
  notPending: 'This request has already been dealt with.',
  short: 'Not enough coins in the jar.',
  potShort: 'Not that much put by.',
  notYours: 'That request is not yours to answer.',
} as const;

function badAmount(amountMinor: number): WalletRefusal | null {
  if (!Number.isFinite(amountMinor) || !Number.isInteger(amountMinor)) {
    return { ok: false, reason: BANK_REFUSAL.notWhole };
  }
  if (amountMinor <= 0) return { ok: false, reason: BANK_REFUSAL.notPositive };
  return null;
}

export interface RequestMade {
  readonly ok: true;
  readonly request: MoneyRequest;
}

export type RequestResult = RequestMade | WalletRefusal;

/**
 * Ask someone for coins.
 *
 * `nextId` is passed in rather than generated, because `packages/sim` may not
 * invent identity: whoever owns the list of requests owns their numbering,
 * and that keeps the whole thing replayable.
 */
export function askFor(
  nextId: number,
  from: string,
  to: string,
  amountMinor: number,
  note = '',
  at?: WalletClock,
): RequestResult {
  const bad = badAmount(amountMinor);
  if (bad) return bad;
  const asker = normaliseUsername(from);
  const payer = normaliseUsername(to);
  if (asker === payer) return { ok: false, reason: BANK_REFUSAL.toSelf };
  return {
    ok: true,
    request: {
      id: nextId,
      from: asker,
      to: payer,
      amountMinor,
      note,
      day: at?.day ?? 0,
      minuteOfDay: at?.minuteOfDay ?? 0,
      status: 'pending',
    },
  };
}

export interface RequestSettled {
  readonly ok: true;
  readonly request: MoneyRequest;
  /** The payer's wallet, lighter. */
  readonly payer: Wallet;
  /** The asker's wallet, heavier. */
  readonly asker: Wallet;
}

export type SettleResult = RequestSettled | WalletRefusal;

/**
 * Pay a request.
 *
 * Refuses unless the request is pending, which is what stops a double tap
 * paying twice: the second call sees `paid` and moves nothing.
 */
export function payRequest(
  request: MoneyRequest,
  payer: Wallet,
  asker: Wallet,
  at?: WalletClock,
): SettleResult {
  if (request.status !== 'pending') {
    return { ok: false, reason: BANK_REFUSAL.notPending };
  }
  if (payer.username !== request.to || asker.username !== request.from) {
    return { ok: false, reason: BANK_REFUSAL.notYours };
  }
  const moved = transfer(payer, asker, request.amountMinor, request.note, at);
  if (!moved.ok) return moved;
  return {
    ok: true,
    request: { ...request, status: 'paid' },
    payer: moved.from,
    asker: moved.to,
  };
}

/** Turn a request down. Moves no money, and cannot be undone. */
export function declineRequest(request: MoneyRequest): RequestResult {
  if (request.status !== 'pending') return { ok: false, reason: BANK_REFUSAL.notPending };
  return { ok: true, request: { ...request, status: 'declined' } };
}

/** Take back a request you made. */
export function cancelRequest(request: MoneyRequest): RequestResult {
  if (request.status !== 'pending') return { ok: false, reason: BANK_REFUSAL.notPending };
  return { ok: true, request: { ...request, status: 'cancelled' } };
}

/** How long a request stands before it lapses, in sim days. */
export const REQUEST_LIFETIME_DAYS = 7;

/** Lapse a request that has stood too long. Nothing moves. */
export function expireRequest(request: MoneyRequest, today: number): MoneyRequest {
  if (request.status !== 'pending') return request;
  if (today - request.day < REQUEST_LIFETIME_DAYS) return request;
  return { ...request, status: 'expired' };
}

/** The requests waiting on this player to pay. */
export function requestsToPay(
  requests: readonly MoneyRequest[],
  username: string,
): readonly MoneyRequest[] {
  const who = normaliseUsername(username);
  return requests.filter((r) => r.status === 'pending' && r.to === who);
}

/** The requests this player is waiting on. */
export function requestsAwaiting(
  requests: readonly MoneyRequest[],
  username: string,
): readonly MoneyRequest[] {
  const who = normaliseUsername(username);
  return requests.filter((r) => r.status === 'pending' && r.from === who);
}

/* ---------------------------------------------------------------- savings */

/**
 * Money put by.
 *
 * A pot you have to walk to the bank to open is more interesting than a
 * second number on the HUD: it is money you cannot spend on impulse, which
 * is the only reason saving is a mechanic at all.
 */
export interface Savings {
  readonly username: string;
  readonly potMinor: number;
}

export function openSavings(username: string): Savings {
  return { username: normaliseUsername(username), potMinor: 0 };
}

export interface SavingsMoved {
  readonly ok: true;
  readonly wallet: Wallet;
  readonly savings: Savings;
}

export type SavingsResult = SavingsMoved | WalletRefusal;

/** Put coins by. They leave the wallet, so they cannot be spent by accident. */
export function deposit(
  wallet: Wallet,
  savings: Savings,
  amountMinor: number,
  at?: WalletClock,
): SavingsResult {
  const bad = badAmount(amountMinor);
  if (bad) return bad;
  const out = debit(wallet, amountMinor, 'save', 'Into savings', at);
  if (!out.ok) return out;
  return {
    ok: true,
    wallet: out.wallet,
    savings: { ...savings, potMinor: savings.potMinor + amountMinor },
  };
}

/** Take coins back out. */
export function withdraw(
  wallet: Wallet,
  savings: Savings,
  amountMinor: number,
  at?: WalletClock,
): SavingsResult {
  const bad = badAmount(amountMinor);
  if (bad) return bad;
  if (savings.potMinor < amountMinor) {
    return { ok: false, reason: BANK_REFUSAL.potShort };
  }
  const back = credit(wallet, amountMinor, 'unsave', 'Out of savings', at);
  if (!back.ok) return back;
  return {
    ok: true,
    wallet: back.wallet,
    savings: { ...savings, potMinor: savings.potMinor - amountMinor },
  };
}

/** Wallet and pot together: what the player is actually worth. */
export function netWorth(wallet: Wallet, savings: Savings): number {
  return wallet.balanceMinor + savings.potMinor;
}

/* --------------------------------------------------------- standing orders */

/** A payment that repeats: rent, a subscription, money sent home. */
export interface StandingOrder {
  readonly id: number;
  readonly label: string;
  readonly amountMinor: number;
  /** How often, in sim days. Weekly rent is 7. */
  readonly everyDays: number;
  /** The day it last went out. */
  readonly lastPaidDay: number;
  /** Where it goes, when it is a transfer. Empty for a bill. */
  readonly toUsername: string;
  readonly active: boolean;
}

/** Whether an order is due on this day. */
export function orderDue(order: StandingOrder, today: number): boolean {
  if (!order.active) return false;
  return today - order.lastPaidDay >= order.everyDays;
}

/** Every order due today, so the day's tick can pay them in one pass. */
export function ordersDue(
  orders: readonly StandingOrder[],
  today: number,
): readonly StandingOrder[] {
  return orders.filter((order) => orderDue(order, today));
}

export interface OrderPaid {
  readonly ok: true;
  readonly wallet: Wallet;
  readonly order: StandingOrder;
}

export type OrderResult = OrderPaid | WalletRefusal;

/**
 * Pay one standing order out of the wallet.
 *
 * Refused rather than allowed to overdraw, and the order is only marked paid
 * when the money actually left — a missed rent payment has to stay missed, or
 * the late fee in `economy.ts` can never fire.
 */
export function payOrder(
  wallet: Wallet,
  order: StandingOrder,
  today: number,
  at?: WalletClock,
): OrderResult {
  const out = debit(wallet, order.amountMinor, 'rent', order.label, at, order.toUsername);
  if (!out.ok) return out;
  return { ok: true, wallet: out.wallet, order: { ...order, lastPaidDay: today } };
}
