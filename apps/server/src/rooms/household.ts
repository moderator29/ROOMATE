/**
 * The household a flat's room keeps: one rent jar, one rent day, and a flat
 * that gets dirtier the more it is lived in.
 *
 * Every rule here is `packages/sim`'s own (`stepHousehold`,
 * `applyInteractionToHousehold`): the same functions each device runs for
 * itself today. What this file adds is only the bookkeeping a room needs to
 * call them: where the clock had got to, and which days have ended.
 *
 * Pure: the room passes the sim clock in, and nothing here reads the time.
 */

import { CHORES, ECONOMY, INTERACTIONS } from '@roomate/content';
import {
  applyInteractionToHousehold,
  chargeRentThrough,
  createHousehold,
  isRentDay,
  payIntoRent,
  stepHousehold,
  type HouseholdEvent,
  type HouseholdState,
  type SimClock,
} from '@roomate/sim';

export interface FlatBook {
  readonly household: HouseholdState;
  /** The sim time the household has been stepped to. */
  readonly clock: SimClock;
}

/** A sim day that has ended, and whether the flat ended it fit to be paid for. */
export interface DayEnded {
  readonly day: number;
  /** True when the flat was not grimy as the day ended. */
  readonly clean: boolean;
}

export interface BookStep {
  readonly book: FlatBook;
  readonly events: readonly HouseholdEvent[];
  readonly ended: readonly DayEnded[];
}

/**
 * A household opened at `clock`. It owes nothing for rent days before it
 * existed: a book opened on day 20 is not in arrears for days 7 and 14.
 */
export function openBook(clock: SimClock): FlatBook {
  const household = createHousehold();
  return { household: { ...household, rentPaidThroughDay: Math.max(0, clock.day - 1) }, clock };
}

function minutesOf(clock: SimClock): number {
  return clock.day * 1440 + clock.minuteOfDay;
}

/**
 * Bring the household up to `now` with `occupants` raccoons at home.
 *
 * Time is stepped a day at a time, so each midnight is judged on its own:
 * a day is clean when the flat is not grimy at the moment it ends, which is
 * the test the day's recap makes on the device. A clock that has not moved
 * on, or has gone backwards, changes nothing.
 *
 * `holdRent` leaves rent day alone: the days still end, but nothing is
 * taken from the jar here. The room does that itself with `settleRent`,
 * after it has asked the flatmates' purses for what the jar is short of.
 */
export function stepBook(
  book: FlatBook,
  now: SimClock,
  occupants: number,
  holdRent = false,
): BookStep {
  let { household, clock } = book;
  const events: HouseholdEvent[] = [];
  const ended: DayEnded[] = [];
  if (minutesOf(now) <= minutesOf(clock)) return { book, events, ended };

  while (clock.day < now.day) {
    const midnight: SimClock = { day: clock.day + 1, minuteOfDay: 0 };
    const hours = (minutesOf(midnight) - minutesOf(clock)) / 60;
    // The day is judged before the new one's rent is taken.
    const dirtied = stepHousehold(household, hours, occupants, clock, clock.day);
    ended.push({ day: clock.day, clean: dirtied.household.cleanliness >= ECONOMY.grimyBelow });
    events.push(...dirtied.events);
    household = dirtied.household;
    if (!holdRent) {
      const dawned = stepHousehold(household, 0, occupants, midnight, clock.day);
      events.push(...dawned.events);
      household = dawned.household;
    }
    clock = midnight;
  }
  const hours = (minutesOf(now) - minutesOf(clock)) / 60;
  const stepped = stepHousehold(household, hours, occupants, now, clock.day);
  events.push(...stepped.events);
  return { book: { household: stepped.household, clock: now }, events, ended };
}

/**
 * A chore the room watched through, applied to the flat: the chore's reward
 * into the jar, the flat that much cleaner, one more on the rota. Unknown
 * interactions and ones that are not chores change nothing.
 */
export function choreIntoBook(
  book: FlatBook,
  done: { readonly interactionId: string; readonly objectId: string; readonly by: string },
): FlatBook {
  const def = INTERACTIONS.find((candidate) => candidate.id === done.interactionId);
  if (def === undefined || def.chore !== true) return book;
  if (!CHORES.some((chore) => chore.interactionIds.includes(def.id))) return book;
  const household = applyInteractionToHousehold(
    book.household,
    {
      interactionId: def.id,
      actorId: done.by,
      objectId: done.objectId,
      verb: def.verb,
      durationMinutes: def.durationMinutes,
      // Needs are still each device's own: the room holds none to move.
      needDeltas: {},
      moneyDelta: Math.max(0, def.moneyDelta),
      pocketDelta: 0,
      cleanlinessDelta: def.cleanlinessDelta,
      anim: def.anim,
      isChore: true,
    },
    book.clock.day,
  );
  return { ...book, household };
}

/** The earliest rent day that has come and is not settled, or null when the rent is up to date. */
export function rentOwing(book: FlatBook): number | null {
  for (let day = book.household.rentPaidThroughDay + 1; day <= book.clock.day; day += 1) {
    if (isRentDay(day)) return day;
  }
  return null;
}

/** Coin counted into the jar. Anything that is not a whole amount above nothing changes nothing. */
export function payIntoBook(book: FlatBook, amountMinor: number): FlatBook {
  const household = payIntoRent(book.household, amountMinor);
  return household === null ? book : { ...book, household };
}

/**
 * Take every rent that is due out of the jar, by the sim's own rule: paid
 * in full or not at all, and a day that cannot be paid puts its fee on the
 * notice and stays owing.
 */
export function settleRent(book: FlatBook): { book: FlatBook; events: readonly HouseholdEvent[] } {
  const settled = chargeRentThrough(book.household, book.clock.day);
  return { book: { ...book, household: settled.household }, events: settled.events };
}

/**
 * Take the late fees standing on the notice out of the jar, all of them or
 * none: only once the rent is up to date, and only when the jar holds them.
 * Answers what was taken.
 */
export function payFees(book: FlatBook): { book: FlatBook; paidMinor: number } {
  const fees = book.household.lateFeesMinor;
  if (fees <= 0 || rentOwing(book) !== null || book.household.balance < fees) {
    return { book, paidMinor: 0 };
  }
  return {
    book: {
      ...book,
      household: { ...book.household, balance: book.household.balance - fees, lateFeesMinor: 0 },
    },
    paidMinor: fees,
  };
}
