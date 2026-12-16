import { describe, expect, it } from 'vitest';
import { newDailyStreak } from '@roomate/sim';
import type { FlatSave } from '../state/flatSave.ts';
import { frontGlance } from './glance.ts';

function save(day: number, minute: number, paidThrough: number): FlatSave {
  return {
    clock: { day, minuteOfDay: minute },
    household: {
      balance: 34_000,
      cleanliness: 72,
      rentPaidThroughDay: paidThrough,
      choresDone: 0,
      lateFeesMinor: 0,
      rentMinor: 120_000,
    },
    needs: { hunger: 80, energy: 80, hygiene: 80, social: 80, sanity: 80 },
  };
}

const NONE = newDailyStreak();

describe('the front door glance', () => {
  it('offers a new player a start and says nobody has moved in', () => {
    const glance = frontGlance({ name: 'Scrapper', created: false, save: null, streak: NONE });
    expect(glance.primary).toBe('start');
    expect(glance.line).toBe('Move into Flat 3B tonight.');
    expect(glance.flat).toEqual(['Keys on the mat. Nobody has moved in.']);
    expect(glance.nights).toEqual(['Your first night starts on Play.']);
  });

  it('greets a returning player with his day and hour', () => {
    const glance = frontGlance({
      name: 'Scrapper',
      created: true,
      save: save(3, 19 * 60, 0),
      streak: NONE,
    });
    expect(glance.primary).toBe('continue');
    expect(glance.line).toBe('Day 3, evening. Scrapper is home.');
    expect(glance.flat[0]).toBe('Rent in 4 days');
    expect(glance.rentWarning).toBe(false);
    expect(glance.nights[1]).toBe('Rent in 4 days');
  });

  it('says rent is due on the day, and late after it', () => {
    const due = frontGlance({ name: 'A', created: true, save: save(7, 600, 0), streak: NONE });
    expect(due.flat[0]).toBe('Rent due today');
    expect(due.rentWarning).toBe(true);
    const late = frontGlance({ name: 'A', created: true, save: save(9, 600, 0), streak: NONE });
    expect(late.flat[0]).toBe('Rent is late');
    const paid = frontGlance({ name: 'A', created: true, save: save(9, 600, 7), streak: NONE });
    expect(paid.flat[0]).toBe('Rent paid to day 7');
    expect(paid.rentWarning).toBe(false);
  });

  it('counts nights in a row and the best', () => {
    const glance = frontGlance({
      name: 'A',
      created: true,
      save: save(3, 600, 0),
      streak: { current: 4, best: 6, lastDay: 10, restWeek: -1 },
    });
    expect(glance.nights).toEqual(['4 in a row', 'Best 6']);
  });
});
