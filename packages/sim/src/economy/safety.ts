/**
 * The checks that run before coins leave a player's wallet.
 *
 * A game where strangers can send each other money is a game where strangers
 * will try to take it. The reference wallets all carry a safety notice for
 * exactly this reason, and a notice nobody reads is worth less than a screen
 * that refuses to be quiet at the right moment.
 *
 * So the send flow asks this file first, and it answers with a list of
 * findings in plain words:
 *
 * - **`stop`** means the send cannot go through at all.
 * - **`care`** means it can, but the player confirms a second time and the
 *   reason is on the button they press.
 * - Nothing at all means send it.
 *
 * The one that earns its keep is `lookalike`: the oldest trick in any wallet
 * is a username one character away from someone the player trusts. The check
 * is cheap and it is the difference between a funny story and a quit.
 *
 * There is no way to buy coins with real money anywhere in this game, so
 * there is no top-up here and never will be: every coin in the world was
 * earned in it.
 */

import { contacts, isKnownContact, sentOnDay, type Contact } from './history.js';
import { SEND_GUARD } from '@roomate/content';
import { isUsername, normaliseUsername, type Wallet } from './wallet.js';

/** How loudly the screen should object. */
export type SafetyLevel = 'ok' | 'care' | 'stop';

/** What was found. The code is for the interface; the reason is for the player. */
export type SafetyCode =
  | 'bad-name'
  | 'bad-amount'
  | 'self'
  | 'unknown'
  | 'lookalike'
  | 'blocked'
  | 'most-of-it'
  | 'day-cap'
  | 'short'
  | 'no-note'
  | 'not-housemate';

export interface SafetyFinding {
  readonly code: SafetyCode;
  readonly level: SafetyLevel;
  /** One line, in the game's voice, for the sheet above the button. */
  readonly reason: string;
  /** Who or what it is about, when that helps: a lookalike's real name. */
  readonly about?: string;
}

/**
 * What each finding says, in one table.
 *
 * The numbers these thresholds use are tuning and live in
 * `packages/content/src/economy.ts` as `SEND_GUARD`; only the words and the
 * rules are here.
 */
export const SAFETY_COPY = {
  notWhole: 'That is not an amount of money.',
  notPositive: 'Enter an amount above zero.',
  badName: 'That is not a username.',
  toSelf: 'You cannot send coins to yourself.',
  blocked: 'You blocked this player. Unblock them first.',
  short: 'Not enough coins in the jar.',
  dayCap: 'That is more than you can send in one day. Try tomorrow.',
  lookalike: 'This name is almost one you know. Check every letter.',
  stranger: 'You have never sent to this player. Coins sent do not come back.',
  mostOfIt: 'This is most of what you have. Rent still comes.',
  noNote: 'Say what it is for, so you both remember later.',
  notHousemate: 'For now, coins go only to your roommates.',
} as const;

/**
 * How close two usernames are, as a count of single-character edits.
 *
 * Bounded at two, because that is all the question needs: `tinroof` against
 * `tinr0of` is a trap, and `tinroof` against `ada` is just another player.
 */
/** Anything this many edits apart or more is reported, not measured. */
export const CAP = 3;

export function editsApart(a: string, b: string): number {
  if (a === b) return 0;
  // Code points throughout, not UTF-16 units: a handle can hold a character
  // that takes two units, and mixing the two counts crashed the Send sheet
  // for everybody who had ever dealt with that player.
  const left = [...a];
  const right = [...b];
  if (Math.abs(left.length - right.length) > 2) return CAP;

  let previous = right.map((_, j) => j);
  for (let i = 1; i <= left.length; i += 1) {
    const row = [i, ...right.map(() => 0)];
    for (let j = 1; j <= right.length; j += 1) {
      const same = left[i - 1] === right[j - 1] ? 0 : 1;
      row[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + same,
      );
    }
    previous = row;
  }
  return Math.min(previous[right.length] ?? CAP, CAP);
}

/**
 * A contact whose name is one or two characters from the one being typed.
 *
 * Returns the trusted name, so the sheet can say which player the typed name
 * is pretending to be rather than only that something is wrong.
 */
export function lookalikeContact(known: readonly Contact[], typed: string): Contact | undefined {
  const name = normaliseUsername(typed);
  // The exact match is checked across the whole list first. Checking it
  // inside the loop meant a busier near-miss earlier in the list accused a
  // player's actual roommate every time they paid them.
  if (known.some((contact) => contact.username === name)) return undefined;
  for (const contact of known) {
    const apart = editsApart(contact.username, name);
    if (apart > 0 && apart < CAP) return contact;
  }
  return undefined;
}

export interface SendReview {
  /** The worst level found. `ok` when the list is empty. */
  readonly level: SafetyLevel;
  readonly findings: readonly SafetyFinding[];
}

const WORST: Readonly<Record<SafetyLevel, number>> = { ok: 0, care: 1, stop: 2 };

/**
 * Look over a send before it happens.
 *
 * `blocked` is passed in rather than read off the wallet: who a player has
 * blocked is a social fact that belongs with the friends list, and a ledger
 * should not be the place that remembers it.
 */
export function reviewSend(
  wallet: Wallet,
  to: string,
  amountMinor: number,
  note: string,
  today: number,
  blocked: readonly string[] = [],
  housemates: readonly string[] | null = null,
): SendReview {
  const findings: SafetyFinding[] = [];
  const name = normaliseUsername(to);

  if (!isUsername(name)) {
    findings.push({ code: 'bad-name', level: 'stop', reason: SAFETY_COPY.badName });
  } else if (name === wallet.username) {
    findings.push({ code: 'self', level: 'stop', reason: SAFETY_COPY.toSelf });
  } else if (blocked.map(normaliseUsername).includes(name)) {
    findings.push({
      code: 'blocked',
      level: 'stop',
      reason: SAFETY_COPY.blocked,
      about: name,
    });
  } else if (housemates !== null && !housemates.map(normaliseUsername).includes(name)) {
    /*
     * Until a server-backed transfer to a known player exists, the only
     * wallets a send can reach are the flat's own. Coins typed out to any
     * other handle would leave the purse and arrive nowhere.
     */
    findings.push({ code: 'not-housemate', level: 'stop', reason: SAFETY_COPY.notHousemate });
  }

  // An amount that is not money stops here. The guard is the gate before
  // coins leave, so it may not wave a negative or a fraction through and
  // leave the refusal to whoever writes the debit.
  if (!Number.isFinite(amountMinor) || !Number.isInteger(amountMinor)) {
    findings.push({ code: 'bad-amount', level: 'stop', reason: SAFETY_COPY.notWhole });
  } else if (amountMinor <= 0) {
    findings.push({ code: 'bad-amount', level: 'stop', reason: SAFETY_COPY.notPositive });
  } else if (amountMinor > wallet.balanceMinor) {
    findings.push({ code: 'short', level: 'stop', reason: SAFETY_COPY.short });
  }

  // Only what has been *sent* today counts against the cap. Counting rent
  // and the week's shopping meant a five-coin send was refused on rent day
  // with a message about sending too much.
  const alreadyOut = sentOnDay(wallet.ledger, today);
  if (alreadyOut + amountMinor > SEND_GUARD.sendCapMinor) {
    findings.push({
      code: 'day-cap',
      level: 'stop',
      reason: SAFETY_COPY.dayCap,
    });
  }

  const known = contacts(wallet.ledger);
  const lookalike = lookalikeContact(known, name);
  if (lookalike !== undefined) {
    findings.push({
      code: 'lookalike',
      level: 'care',
      reason: SAFETY_COPY.lookalike,
      about: lookalike.username,
    });
  } else if (!isKnownContact(wallet.ledger, name) && amountMinor >= SEND_GUARD.strangerCareMinor) {
    findings.push({
      code: 'unknown',
      level: 'care',
      reason: SAFETY_COPY.stranger,
      about: name,
    });
  }

  if (
    wallet.balanceMinor > 0 &&
    amountMinor >= wallet.balanceMinor * SEND_GUARD.mostOfItShare &&
    amountMinor <= wallet.balanceMinor
  ) {
    findings.push({
      code: 'most-of-it',
      level: 'care',
      reason: SAFETY_COPY.mostOfIt,
    });
  }

  if (note.trim() === '' && amountMinor >= SEND_GUARD.noteWantedMinor) {
    findings.push({
      code: 'no-note',
      level: 'care',
      reason: SAFETY_COPY.noNote,
    });
  }

  let level: SafetyLevel = 'ok';
  for (const finding of findings) {
    if (WORST[finding.level] > WORST[level]) level = finding.level;
  }
  return { level, findings };
}

/** Whether a reviewed send may go at all. */
export function canSend(review: SendReview): boolean {
  return review.level !== 'stop';
}
