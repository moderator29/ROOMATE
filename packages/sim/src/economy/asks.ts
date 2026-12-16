/**
 * Roommates asking the player for money.
 *
 * At most one ask a day, drawn from the house seed and the day, so a reload
 * or a second device draws the same one. Who asks, how often and for what
 * is tuning in `ROOMMATE_ASKS` (content): the Freeloader asks most and for
 * the least defensible things. The ask itself is an ordinary request
 * (`askFor` in `banking.ts`), so paying it is the same guarded move as any
 * other, and nothing moves until the player taps Pay.
 */

import { ROOMMATE_ASKS, type RoommateAsk } from '@roomate/content';
import { createRng, nextInt, nextRandom, seedFromString } from '../core/rng.js';
import type { MoneyRequest } from './banking.js';

export interface DrawnAsk extends RoommateAsk {
  /** The roommate asking, by character id. */
  readonly from: string;
}

interface AskBook {
  readonly chancePerDay: number;
  readonly asks: readonly RoommateAsk[];
}

/** The tuning, read by any id: a roommate with no book never asks. */
const BOOKS: Readonly<Partial<Record<string, AskBook>>> = ROOMMATE_ASKS.byRoommate;

/**
 * Today's ask from the flat, or null.
 *
 * `cast` is the flat's roommates by id; the player's own raccoon never asks
 * itself. Nothing is drawn while `ROOMMATE_ASKS.openMax` asks to the player
 * are still pending, so the list never piles up.
 */
export function roommateAskToday(
  seed: string,
  day: number,
  cast: readonly string[],
  player: string,
  requests: readonly MoneyRequest[],
): DrawnAsk | null {
  const open = requests.filter(
    (request) => request.status === 'pending' && cast.includes(request.from),
  ).length;
  if (open >= ROOMMATE_ASKS.openMax) return null;
  let rng = createRng(seedFromString(`${seed}:asks:${String(day)}`));
  /* Each roommate rolls in cast order; the first to hit asks. */
  for (const id of cast) {
    if (id === player) continue;
    const book = BOOKS[id];
    if (book === undefined) continue;
    const roll = nextRandom(rng);
    rng = roll.state;
    if (roll.value >= book.chancePerDay) continue;
    const which = nextInt(rng, book.asks.length);
    rng = which.state;
    const ask = book.asks[which.value];
    if (ask === undefined) continue;
    return { from: id, note: ask.note, amountMinor: ask.amountMinor };
  }
  return null;
}
