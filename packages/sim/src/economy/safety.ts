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

import { contacts, isKnownContact, spentOnDay, type Contact } from './history.js';
import { isUsername, normaliseUsername, type Wallet } from './wallet.js';

/** How loudly the screen should object. */
export type SafetyLevel = 'ok' | 'care' | 'stop';

/** What was found. The code is for the interface; the reason is for the player. */
export type SafetyCode =
  | 'bad-name'
  | 'self'
  | 'unknown'
  | 'lookalike'
  | 'blocked'
  | 'most-of-it'
  | 'day-cap'
  | 'short'
  | 'no-note';

export interface SafetyFinding {
  readonly code: SafetyCode;
  readonly level: SafetyLevel;
  /** One line, in the game's voice, for the sheet above the button. */
  readonly reason: string;
  /** Who or what it is about, when that helps: a lookalike's real name. */
  readonly about?: string;
}

/** The numbers the checks use. They live here, not in the screen. */
export const SAFETY = {
  /** Sending more than this share of the balance asks twice. */
  mostOfItShare: 0.75,
  /** The most that may leave a wallet in one sim day. */
  dayCapMinor: 500_000,
  /** Above this, a send to a stranger is worth a second look. */
  strangerCareMinor: 5_000,
  /** Above this, an unexplained send asks for a note. */
  noteWantedMinor: 20_000,
} as const;

/**
 * How close two usernames are, as a count of single-character edits.
 *
 * Bounded at two, because that is all the question needs: `tinroof` against
 * `tinr0of` is a trap, and `tinroof` against `ada` is just another player.
 */
export function editsApart(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const rows = [...a].map(() => new Array<number>(b.length + 1).fill(0));
  const grid = [new Array<number>(b.length + 1).fill(0), ...rows];
  for (let i = 0; i <= a.length; i += 1) grid[i]![0] = i;
  for (let j = 0; j <= b.length; j += 1) grid[0]![j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      grid[i]![j] = Math.min(
        grid[i - 1]![j]! + 1,
        grid[i]![j - 1]! + 1,
        grid[i - 1]![j - 1]! + same,
      );
    }
  }
  return Math.min(grid[a.length]![b.length]!, 3);
}

/**
 * A contact whose name is one or two characters from the one being typed.
 *
 * Returns the trusted name, so the sheet can say which player the typed name
 * is pretending to be rather than only that something is wrong.
 */
export function lookalikeContact(
  known: readonly Contact[],
  typed: string,
): Contact | undefined {
  const name = normaliseUsername(typed);
  for (const contact of known) {
    if (contact.username === name) return undefined;
    const apart = editsApart(contact.username, name);
    if (apart > 0 && apart <= 2) return contact;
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
): SendReview {
  const findings: SafetyFinding[] = [];
  const name = normaliseUsername(to);

  if (!isUsername(name)) {
    findings.push({ code: 'bad-name', level: 'stop', reason: 'That is not a username.' });
  } else if (name === wallet.username) {
    findings.push({ code: 'self', level: 'stop', reason: 'You cannot send coins to yourself.' });
  } else if (blocked.map(normaliseUsername).includes(name)) {
    findings.push({
      code: 'blocked',
      level: 'stop',
      reason: 'You blocked this player. Unblock them first.',
      about: name,
    });
  }

  if (amountMinor > wallet.balanceMinor) {
    findings.push({ code: 'short', level: 'stop', reason: 'Not enough coins in the jar.' });
  }

  const alreadyOut = spentOnDay(wallet.ledger, today);
  if (alreadyOut + amountMinor > SAFETY.dayCapMinor) {
    findings.push({
      code: 'day-cap',
      level: 'stop',
      reason: 'That is more than you can send in one day. Try tomorrow.',
    });
  }

  const known = contacts(wallet.ledger);
  const lookalike = lookalikeContact(known, name);
  if (lookalike !== undefined) {
    findings.push({
      code: 'lookalike',
      level: 'care',
      reason: 'This name is almost one you know. Check every letter.',
      about: lookalike.username,
    });
  } else if (!isKnownContact(wallet.ledger, name) && amountMinor >= SAFETY.strangerCareMinor) {
    findings.push({
      code: 'unknown',
      level: 'care',
      reason: 'You have never sent to this player. Coins sent do not come back.',
      about: name,
    });
  }

  if (
    wallet.balanceMinor > 0 &&
    amountMinor >= wallet.balanceMinor * SAFETY.mostOfItShare &&
    amountMinor <= wallet.balanceMinor
  ) {
    findings.push({
      code: 'most-of-it',
      level: 'care',
      reason: 'This is most of what you have. Rent still comes.',
    });
  }

  if (note.trim() === '' && amountMinor >= SAFETY.noteWantedMinor) {
    findings.push({
      code: 'no-note',
      level: 'care',
      reason: 'Say what it is for, so you both remember later.',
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
