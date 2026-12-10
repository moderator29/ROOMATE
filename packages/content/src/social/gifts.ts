/**
 * What one player may give another, and how much each thing is worth.
 *
 * The amount lives here and only here. A client that wants to give somebody
 * a brew sends the word `brew`; the server looks the price up in this table
 * and moves that many coins. No amount a client typed ever crosses the wire,
 * so there is no number for a hand-written client to inflate. See
 * `apps/server/src/rooms/social.ts`, which is the only thing that reads
 * `amountMinor`.
 *
 * Fixed amounts rather than a free figure, for the same reason the phrasebook
 * is fixed: a stranger who can name any number can talk somebody out of
 * everything they have. Four named gifts, the largest of them a fraction of
 * one rent, is a version that cannot be used to clean a player out.
 *
 * Nothing here costs real money, nothing here is random, and no coin in this
 * game was ever bought. Every one of them was earned in it.
 */

import { coins } from '../money.js';

export interface GiftDef {
  readonly id: string;
  /** What the giver presses. Three words at most. */
  readonly label: string;
  /** What it is for, in one line. Twelve words or fewer. */
  readonly note: string;
  /** What it costs the giver, in minor units. Resolved server-side. */
  readonly amountMinor: number;
}

export const GIFTS: readonly GiftDef[] = [
  {
    id: 'fare',
    label: 'Their fare',
    note: 'Enough to get across town and back.',
    amountMinor: coins(20),
  },
  {
    id: 'brew',
    label: 'A brew',
    note: 'The smallest kindness the game has.',
    amountMinor: coins(50),
  },
  {
    id: 'dinner',
    label: 'Something hot',
    note: 'A meal, so somebody does not go hungry.',
    amountMinor: coins(120),
  },
  {
    id: 'rent-hand',
    label: 'A hand with rent',
    note: 'A quarter of a week. Sizeable, and felt.',
    amountMinor: coins(300),
  },
];

/** One gift by id. Undefined for an id this build does not know. */
export function giftById(id: string): GiftDef | undefined {
  return GIFTS.find((gift) => gift.id === id);
}

/** The largest gift there is, for the screens that state the ceiling. */
export const LARGEST_GIFT_MINOR = GIFTS.reduce(
  (top, gift) => Math.max(top, gift.amountMinor),
  0,
);

/**
 * The floor under player-to-player dealing, in numbers.
 *
 * Tighter than `SEND_GUARD`, which governs a typed send to a username the
 * player already knows. These govern a tap on a stranger standing in front
 * of you, which is the easier thing to regret.
 */
export const GIFT_GUARD = {
  /**
   * How close two raccoons must be standing to deal with each other, in
   * metres. One number, read by the server that enforces it and by the card
   * that offers it, so the game can never offer what the server refuses.
   */
  dealReachMetres: 2.2,
  /** The most one player may give away in one day, across everybody. */
  dayCapMinor: coins(1_000),
  /** The most one player may give the same player in one day. */
  perPlayerDayCapMinor: coins(400),
  /** Gaps between gifts, so nobody can be buried in receipts. */
  cooldownMs: 4_000,
  /** Gaps between spoken lines, so the phrasebook cannot be used to flood. */
  sayCooldownMs: 1_500,
  /** Gaps between reports from one player. */
  reportCooldownMs: 30_000,
  /** How many reports one player may file in a session before they stop counting. */
  reportsPerSession: 12,
} as const;

/** Why a player is reporting somebody. The list is closed on purpose. */
export const REPORT_REASONS = [
  { id: 'begging', label: 'Would not stop asking for coins' },
  { id: 'pressure', label: 'Pressuring me to send coins' },
  { id: 'spam', label: 'Saying the same thing over and over' },
  { id: 'name', label: 'Their name is offensive' },
  { id: 'unkind', label: 'Said something unkind' },
  { id: 'other', label: 'Something else' },
] as const;

export type ReportReasonId = (typeof REPORT_REASONS)[number]['id'];
