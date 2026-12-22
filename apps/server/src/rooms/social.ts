/**
 * Players dealing with players: the rules, kept out of the room.
 *
 * `docs/FEEL.md` section 12 asks for three things — that you can talk to the
 * raccoon in front of you, that you can send them money, and that there is a
 * floor under both. The floor is this file, and it is on the server because
 * a floor a client can lift is not a floor.
 *
 * **The money rule, in one sentence.** No amount of money ever arrives from
 * a client. A gift intent carries two things: who it is for, and which gift
 * it is. `priceOf` reads the amount out of the server's own copy of `GIFTS`,
 * and `transfer` from `packages/sim` is what moves it between two wallets
 * this server holds. A rewritten client can choose a different gift; it
 * cannot choose a different number, and it cannot credit itself.
 *
 * Nothing here reads `Date.now()`: the room passes the clock in, so a test
 * can run a day of gifts in a millisecond. Nothing here draws anything and
 * nothing here writes a player-facing sentence — a refusal is a code, and
 * the client owns the words.
 */

import { GIFTS, GIFT_GUARD, giftById, type GiftDef } from '@roomate/content';
import { canSend, normaliseUsername, reviewSend, transfer, type Wallet } from '@roomate/sim';
import type { GiftId, Reach, SocialRefusal } from '@roomate/shared';

/** A whole day, for the per-day caps. */
export const DAY_MS = 86_400_000;

/** Which day a moment falls in. Any fixed epoch will do; the caps only compare. */
export function dayOf(now: number): number {
  return Math.floor(now / DAY_MS);
}

/** How close two raccoons must be standing to deal with each other, in metres. */
export const DEAL_REACH_M = GIFT_GUARD.dealReachMetres;

/** What one player has given away, within one day. */
export interface GivenToday {
  readonly day: number;
  readonly totalMinor: number;
  /** Per recipient wallet name, so one player cannot be singled out. */
  readonly perPlayer: Readonly<Record<string, number>>;
}

/** One player's social standing in this room. The room owns the map. */
export interface SocialState {
  /** Who they will hear from. Pushed up from their own settings. */
  readonly openTo: Reach;
  /** Sessions this player has muted. Nothing crosses either way. */
  readonly muted: readonly string[];
  readonly given: GivenToday;
  readonly lastGiftAt: number | undefined;
  readonly lastSayAt: number | undefined;
  readonly lastReportAt: number | undefined;
  readonly reportsFiled: number;
}

export function freshSocial(now: number): SocialState {
  return {
    openTo: 'anyone',
    muted: [],
    given: { day: dayOf(now), totalMinor: 0, perPlayer: {} },
    lastGiftAt: undefined,
    lastSayAt: undefined,
    lastReportAt: undefined,
    reportsFiled: 0,
  };
}

/** The day's tally, rolled over when the day has turned. */
function tallyFor(state: SocialState, now: number): GivenToday {
  const day = dayOf(now);
  if (state.given.day === day) return state.given;
  return { day, totalMinor: 0, perPlayer: {} };
}

/**
 * What a gift costs, from the server's own table.
 *
 * The one function in the codebase that turns a gift id into money, and it
 * takes no client input but the id.
 */
export function priceOf(giftId: GiftId): GiftDef | undefined {
  return giftById(giftId);
}

/** Has one of these two muted the other. */
export function eitherMuted(a: SocialState, aId: string, b: SocialState, bId: string): boolean {
  return a.muted.includes(bId) || b.muted.includes(aId);
}

/** A cooldown that has never been stamped has always passed. */
function elapsed(last: number | undefined, now: number, gap: number): boolean {
  if (last === undefined) return true;
  return now - last >= gap;
}

export type Refused = { readonly ok: false; readonly code: SocialRefusal };

/** What a reviewed gift is worth, once the server has agreed to carry it. */
export type GiftVerdict = { readonly ok: true; readonly gift: GiftDef } | Refused;

export interface GiftRequest {
  readonly giftId: GiftId;
  readonly fromId: string;
  readonly toId: string;
  readonly from: SocialState;
  /** Undefined when the player named is not in the room any more. */
  readonly to: SocialState | undefined;
  /** The giver's wallet, as this server holds it. */
  readonly wallet: Wallet;
  /** How far apart the two raccoons are standing, in metres. */
  readonly apartMetres: number;
  readonly now: number;
}

/**
 * The name a session goes by in the wallet's own checks.
 *
 * Those checks want a username, which starts with a letter or a digit. A
 * session id is random and about one in thirty starts with `-` or `_`:
 * used raw, every gift to that player was refused as a bad name (found when
 * a test's random id happened to start with one). A fixed letter in front
 * makes every session id a name, and keeps two different ids different.
 */
function handleOf(sessionId: string): string {
  return normaliseUsername(`p${sessionId}`);
}

/**
 * Decide one gift, in the order a player would feel the refusals.
 *
 * The last check is `reviewSend` from `packages/sim` — the same review the
 * Jar's own Send screen runs, with the same refusals, run here against the
 * wallet the server holds. There is deliberately not a second copy of those
 * rules: `docs/FEEL.md` section 12 and the Jar already settled them.
 */
export function reviewGift(request: GiftRequest): GiftVerdict {
  if (request.fromId === request.toId) return { ok: false, code: 'self' };
  if (request.to === undefined) return { ok: false, code: 'gone' };
  if (eitherMuted(request.from, request.fromId, request.to, request.toId)) {
    return { ok: false, code: 'blocked' };
  }

  const gift = priceOf(request.giftId);
  if (gift === undefined) return { ok: false, code: 'no-gift' };

  if (!(request.apartMetres <= DEAL_REACH_M)) return { ok: false, code: 'not-near' };
  if (!elapsed(request.from.lastGiftAt, request.now, GIFT_GUARD.cooldownMs)) {
    return { ok: false, code: 'too-soon' };
  }

  /*
   * `friends` reads as closed here, and that is honest rather than lazy:
   * this server has no friend list, so there is nobody it could truthfully
   * call a friend. A player who picks `friends` is choosing to take coins
   * from nobody until there is one, and the refusal the client shows says
   * strangers, which is exactly what everyone in the flat is today.
   */
  if (request.to.openTo !== 'anyone') return { ok: false, code: 'closed' };

  const tally = tallyFor(request.from, request.now);
  if (tally.totalMinor + gift.amountMinor > GIFT_GUARD.dayCapMinor) {
    return { ok: false, code: 'day-cap' };
  }
  const toName = handleOf(request.toId);
  const already = tally.perPlayer[toName] ?? 0;
  if (already + gift.amountMinor > GIFT_GUARD.perPlayerDayCapMinor) {
    return { ok: false, code: 'player-cap' };
  }

  const review = reviewSend(
    request.wallet,
    toName,
    gift.amountMinor,
    gift.note,
    dayOf(request.now),
    request.from.muted.map(handleOf),
  );
  if (!canSend(review)) {
    const stop = review.findings.find((finding) => finding.level === 'stop');
    return { ok: false, code: stop?.code === 'short' ? 'short' : 'failed' };
  }

  return { ok: true, gift };
}

/** What a carried gift left behind: two wallets, and the giver's new tally. */
export interface GiftDone {
  readonly ok: true;
  readonly from: Wallet;
  readonly to: Wallet;
  readonly amountMinor: number;
}

/**
 * Move the coins.
 *
 * Separate from the review so that nothing can move without one, and so the
 * conservation of coins stays `transfer`'s job. The amount comes from the
 * reviewed gift, never from the caller.
 */
export function carryGift(
  gift: GiftDef,
  from: Wallet,
  to: Wallet,
  now: number,
): GiftDone | Refused {
  const moved = transfer(from, to, gift.amountMinor, gift.note, {
    day: dayOf(now),
    minuteOfDay: Math.floor((now % DAY_MS) / 60_000),
  });
  if (!moved.ok) return { ok: false, code: 'failed' };
  return { ok: true, from: moved.from, to: moved.to, amountMinor: gift.amountMinor };
}

/** Write a carried gift into the giver's day. */
export function noteGift(
  state: SocialState,
  toId: string,
  amountMinor: number,
  now: number,
): SocialState {
  const tally = tallyFor(state, now);
  const toName = handleOf(toId);
  return {
    ...state,
    lastGiftAt: now,
    given: {
      day: tally.day,
      totalMinor: tally.totalMinor + amountMinor,
      perPlayer: { ...tally.perPlayer, [toName]: (tally.perPlayer[toName] ?? 0) + amountMinor },
    },
  };
}

/** What is left of today's allowance, for the screen that states it. */
export function allowanceLeft(state: SocialState, now: number): number {
  return Math.max(0, GIFT_GUARD.dayCapMinor - tallyFor(state, now).totalMinor);
}

/** The gifts a player could actually carry out right now, cheapest first. */
export function affordableGifts(balanceMinor: number, left: number): readonly GiftDef[] {
  return [...GIFTS]
    .sort((a, b) => a.amountMinor - b.amountMinor)
    .filter((gift) => gift.amountMinor <= balanceMinor && gift.amountMinor <= left);
}

/** Decide one spoken line. Says carry no money, so the floor is a cooldown. */
export function reviewSay(speaker: SocialState, now: number): { readonly ok: true } | Refused {
  if (!elapsed(speaker.lastSayAt, now, GIFT_GUARD.sayCooldownMs)) {
    return { ok: false, code: 'too-soon' };
  }
  return { ok: true };
}

export function noteSay(state: SocialState, now: number): SocialState {
  return { ...state, lastSayAt: now };
}

/** Decide one report. A mute is instant; the report is what is rate limited. */
export function reviewReport(
  reporter: SocialState,
  reporterId: string,
  aboutId: string,
  now: number,
): { readonly ok: true } | Refused {
  if (reporterId === aboutId) return { ok: false, code: 'self' };
  if (reporter.muted.includes(aboutId)) return { ok: false, code: 'blocked' };
  if (reporter.reportsFiled >= GIFT_GUARD.reportsPerSession) {
    return { ok: false, code: 'day-cap' };
  }
  if (!elapsed(reporter.lastReportAt, now, GIFT_GUARD.reportCooldownMs)) {
    return { ok: false, code: 'too-soon' };
  }
  return { ok: true };
}

/** Mute somebody and count the report. Nothing of theirs reaches the reporter. */
export function noteReport(state: SocialState, aboutId: string, now: number): SocialState {
  return {
    ...state,
    muted: state.muted.includes(aboutId) ? state.muted : [...state.muted, aboutId],
    lastReportAt: now,
    reportsFiled: state.reportsFiled + 1,
  };
}

/** Mute somebody without a report. Instant, and both ways. */
export function mute(state: SocialState, aboutId: string): SocialState {
  return state.muted.includes(aboutId) ? state : { ...state, muted: [...state.muted, aboutId] };
}

/** Lift a mute. The only way back, and it is the muter's own choice. */
export function unmute(state: SocialState, aboutId: string): SocialState {
  return { ...state, muted: state.muted.filter((id) => id !== aboutId) };
}

/** Set who this player hears from. */
export function setReach(state: SocialState, openTo: Reach): SocialState {
  return { ...state, openTo };
}
