/**
 * The room's household book: the sim's own jar, rent and dirt, stepped by a
 * clock that is passed in.
 */

import { describe, expect, it } from 'vitest';
import { CHORES, ECONOMY } from '@roomate/content';
import { choreIntoBook, openBook, stepBook } from './household.js';

const MORNING = { day: 1, minuteOfDay: 7 * 60 };
const dishes = CHORES.find((chore) => chore.id === 'dishes');

describe('time passing', () => {
  it('opens with the economy’s jar and a respectable flat', () => {
    const book = openBook(MORNING);
    expect(book.household.balance).toBe(ECONOMY.startBalance);
    expect(book.household.cleanliness).toBe(ECONOMY.startCleanliness);
  });

  it('dirties the flat by the hour and by how many live in it', () => {
    const one = stepBook(openBook(MORNING), { day: 1, minuteOfDay: 9 * 60 }, 1).book;
    const four = stepBook(openBook(MORNING), { day: 1, minuteOfDay: 9 * 60 }, 4).book;
    const drop = ECONOMY.cleanlinessDropPerOccupantHour * 2;
    expect(one.household.cleanliness).toBeCloseTo(ECONOMY.startCleanliness - drop);
    expect(four.household.cleanliness).toBeCloseTo(ECONOMY.startCleanliness - drop * 4);
  });

  it('leaves an empty flat as it was', () => {
    const later = stepBook(openBook(MORNING), { day: 3, minuteOfDay: 0 }, 0).book;
    expect(later.household.cleanliness).toBe(ECONOMY.startCleanliness);
  });

  it('does nothing when the clock has not moved on, or has gone back', () => {
    const book = stepBook(openBook(MORNING), { day: 1, minuteOfDay: 600 }, 2).book;
    expect(stepBook(book, { day: 1, minuteOfDay: 600 }, 2).book).toBe(book);
    expect(stepBook(book, MORNING, 2)).toEqual({ book, events: [], ended: [] });
  });

  it('gives the same flat whether the day is stepped a minute at a time or in one go', () => {
    let slow = openBook(MORNING);
    for (let minute = 7 * 60 + 1; minute <= 20 * 60; minute += 1) {
      slow = stepBook(slow, { day: 1, minuteOfDay: minute }, 3).book;
    }
    const fast = stepBook(openBook(MORNING), { day: 1, minuteOfDay: 20 * 60 }, 3).book;
    expect(slow.household.cleanliness).toBeCloseTo(fast.household.cleanliness, 6);
  });
});

describe('a day ending', () => {
  it('ends clean when the flat is not grimy at midnight', () => {
    const step = stepBook(openBook(MORNING), { day: 2, minuteOfDay: 5 }, 1);
    expect(step.ended).toEqual([{ day: 1, clean: true }]);
    expect(step.book.clock).toEqual({ day: 2, minuteOfDay: 5 });
  });

  it('ends dirty when four raccoons have had it to themselves for days', () => {
    const step = stepBook(openBook(MORNING), { day: 4, minuteOfDay: 0 }, 4);
    expect(step.ended.map((ended) => ended.day)).toEqual([1, 2, 3]);
    expect(step.ended[0]?.clean).toBe(true);
    expect(step.ended[2]?.clean).toBe(false);
    expect(step.book.household.cleanliness).toBeLessThan(ECONOMY.grimyBelow);
  });

  it('judges each midnight on its own when several pass at once', () => {
    const step = stepBook(openBook(MORNING), { day: 3, minuteOfDay: 0 }, 1);
    expect(step.ended).toEqual([
      { day: 1, clean: true },
      { day: 2, clean: true },
    ]);
  });
});

describe('rent day', () => {
  it('is missed once, with the fee on the notice, when the jar cannot cover it', () => {
    const rentDay = ECONOMY.rentEveryDays;
    const step = stepBook(openBook(MORNING), { day: rentDay, minuteOfDay: 30 }, 0);
    expect(step.events.filter((event) => event.kind === 'rent-missed')).toHaveLength(1);
    expect(step.book.household.balance).toBe(ECONOMY.startBalance);
    expect(step.book.household.lateFeesMinor).toBe(ECONOMY.lateFee);
    expect(step.book.household.rentPaidThroughDay).toBe(0);
  });

  it('is not owed for rent days from before the household opened', () => {
    const late = openBook({ day: ECONOMY.rentEveryDays * 3 + 1, minuteOfDay: 600 });
    const step = stepBook(late, { day: ECONOMY.rentEveryDays * 3 + 2, minuteOfDay: 0 }, 0);
    expect(step.events).toEqual([]);
    expect(step.book.household.lateFeesMinor).toBe(0);
  });

  it('is paid from the jar, once, when the chores have filled it', () => {
    if (dishes === undefined) throw new Error('no dishes chore');
    let book = openBook(MORNING);
    const needed = Math.ceil((ECONOMY.rentAmount - ECONOMY.startBalance) / dishes.reward);
    for (let i = 0; i < needed; i += 1) {
      book = choreIntoBook(book, { interactionId: 'sink-wash-up', objectId: 'sink', by: 'a' });
    }
    const before = book.household.balance;
    const step = stepBook(book, { day: ECONOMY.rentEveryDays, minuteOfDay: 1 }, 0);
    expect(step.events.filter((event) => event.kind === 'rent-paid')).toHaveLength(1);
    expect(step.book.household.balance).toBe(before - ECONOMY.rentAmount);
    const again = stepBook(step.book, { day: ECONOMY.rentEveryDays, minuteOfDay: 600 }, 0);
    expect(again.book.household.balance).toBe(before - ECONOMY.rentAmount);
  });
});

describe('a chore the room watched', () => {
  it('pays the chore’s reward into the jar, cleans the flat and counts on the rota', () => {
    if (dishes === undefined) throw new Error('no dishes chore');
    const book = openBook(MORNING);
    const after = choreIntoBook(book, { interactionId: 'sink-wash-up', objectId: 'sink', by: 'a' });
    expect(after.household.balance).toBe(ECONOMY.startBalance + dishes.reward);
    expect(after.household.cleanliness).toBeGreaterThan(book.household.cleanliness);
    expect(after.household.choresDone).toBe(1);
  });

  it('never lifts the flat past spotless', () => {
    let book = openBook(MORNING);
    for (let i = 0; i < 10; i += 1) {
      book = choreIntoBook(book, { interactionId: 'bins-out', objectId: 'bin-bag', by: 'a' });
    }
    expect(book.household.cleanliness).toBe(ECONOMY.cleanlinessMax);
  });

  it('changes nothing for an interaction that is no chore, or is unknown', () => {
    const book = openBook(MORNING);
    expect(
      choreIntoBook(book, { interactionId: 'make-coffee', objectId: 'counter', by: 'a' }),
    ).toBe(book);
    expect(choreIntoBook(book, { interactionId: 'no-such-thing', objectId: 'x', by: 'a' })).toBe(
      book,
    );
  });
});
