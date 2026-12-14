/**
 * Who is at work, where, and in what: the rota read against the sim clock.
 *
 * Day 1 is move-in day and a Friday, so in these tests day 4 is a Monday,
 * day 6 a Wednesday and day 7 a Thursday.
 */

import { describe, expect, it } from 'vitest';
import { ROOMMATES, WORKERS, WORK_WEEK, workerById, type WorkerDef } from '@roomate/content';
import { bandAt } from '../ai/schedule.js';
import {
  rotaMinute,
  atWorkState,
  clockAtRotaMinute,
  dressForShift,
  nextShiftAfter,
  onPostAt,
  outfitAtMinute,
  spanMinutes,
  staffAt,
  weekdayOf,
} from './rota.js';
import type { SimClock } from '../clock/clock.js';

const MONDAY = 4;
const WEDNESDAY = 6;
const THURSDAY = 7;
const FRIDAY = 8;
const SUNDAY = 3;

function at(day: number, hour: number, minute = 0): SimClock {
  return { day, minuteOfDay: hour * 60 + minute };
}

function need(id: string): WorkerDef {
  const worker = workerById(id);
  if (worker === undefined) throw new Error(`the rota lost ${id}`);
  return worker;
}

describe('the week', () => {
  it('starts on a Friday, as the nightlife programme says', () => {
    expect(WORK_WEEK.firstWeekday).toBe(4);
    expect(weekdayOf(1)).toBe(4);
    expect(weekdayOf(MONDAY)).toBe(0);
    expect(weekdayOf(THURSDAY)).toBe(3);
    expect(weekdayOf(0)).toBe(3);
  });

  it('measures spans that wrap midnight', () => {
    expect(spanMinutes(19, 7)).toBe(720);
    expect(spanMinutes(0, 24)).toBe(1440);
    expect(spanMinutes(9, 9)).toBe(0);
    expect(spanMinutes(10, 10 + 20 / 60)).toBe(20);
  });

  it('turns a clock into one number and back', () => {
    const clock = at(FRIDAY, 3, 15);
    expect(clockAtRotaMinute(rotaMinute(clock))).toEqual(clock);
  });
});

describe('a night shift belongs to the day it starts', () => {
  const nightNurse = need('nurse');

  it('puts the Night Nurse on the desk on Thursday evening, in her shift kit', () => {
    expect(atWorkState(nightNurse, at(THURSDAY, 19))).toMatchObject({
      kind: 'on-post',
      workplaceId: 'the-mend',
      postId: 'front-desk',
      costume: 'mend-night',
    });
  });

  it('keeps her there at three on Friday morning', () => {
    expect(atWorkState(nightNurse, at(FRIDAY, 3))).toMatchObject({ kind: 'on-post' });
  });

  it('and gives Friday night to Rue', () => {
    expect(atWorkState(nightNurse, at(FRIDAY, 20)).kind).toBe('off');
    expect(onPostAt('the-mend', 'front-desk', at(FRIDAY, 20)).map((w) => w.id)).toEqual([
      'mend-rue',
    ]);
  });

  it('has her on the way in for the half hour before', () => {
    expect(atWorkState(nightNurse, at(THURSDAY, 18, 40))).toEqual({
      kind: 'commute',
      workplaceId: 'the-mend',
      postId: 'front-desk',
      startsIn: 20,
    });
  });
});

describe('breaks', () => {
  const crypto = need('cryptodegen');

  it('send the Crypto Degen to the site cabin for tea, hat still on', () => {
    expect(atWorkState(crypto, at(MONDAY, 10, 5))).toMatchObject({
      kind: 'on-break',
      workplaceId: 'plot-seven',
      postId: 'cabin',
      costume: 'site-crew',
    });
  });

  it('and back to the barrows at twenty past', () => {
    expect(atWorkState(crypto, at(MONDAY, 10, 25))).toMatchObject({
      kind: 'on-post',
      postId: 'barrow-run',
      side: true,
    });
  });

  it('leave him at his own desk on a Tuesday morning', () => {
    expect(atWorkState(crypto, at(MONDAY + 1, 7))).toMatchObject({
      kind: 'on-post',
      workplaceId: 'crypto-desk',
      costume: null,
    });
  });
});

describe('costumes', () => {
  it('go over the character’s own look, slot by slot', () => {
    const own = { head: 'flat-cap', feet: 'house-slippers', face: 'dark-shades' };
    expect(dressForShift(own, 'site-crew')).toEqual({
      head: 'kit-hard-hat',
      body: 'kit-hi-vis',
      legs: 'kit-tool-belt',
      feet: 'kit-safety-boots',
      face: 'dark-shades',
    });
    expect(dressForShift(own, null)).toBe(own);
  });

  it('are on for the shift and off after it', () => {
    const crypto = need('cryptodegen');
    const own = { neck: 'gold-chain' };
    const onSite = outfitAtMinute(crypto, own, rotaMinute(at(MONDAY, 7, 30)));
    expect(onSite.head).toBe('kit-hard-hat');
    expect(outfitAtMinute(crypto, own, rotaMinute(at(MONDAY, 16)))).toBe(own);
  });
});

describe('the Mend never shuts', () => {
  it('has a desk nurse and a ward nurse at three in the morning, every day of the week', () => {
    for (let day = 1; day <= 7; day += 1) {
      const clock = at(day, 3);
      expect(onPostAt('the-mend', 'front-desk', clock)).toHaveLength(1);
      expect(onPostAt('the-mend', 'ward-nurse', clock)).toHaveLength(1);
    }
  });

  it('has its doctor on the ward by day and nobody on the doctor’s round at night', () => {
    expect(onPostAt('the-mend', 'ward-doctor', at(WEDNESDAY, 11))).toHaveLength(1);
    expect(onPostAt('the-mend', 'ward-doctor', at(WEDNESDAY, 23))).toHaveLength(0);
  });
});

describe('keepers', () => {
  it('work the venue’s own hours and are gone when it shuts', () => {
    const mirek = need('keeper-mirek');
    expect(atWorkState(mirek, at(SUNDAY, 12)).kind).toBe('on-post');
    expect(atWorkState(mirek, at(SUNDAY, 23, 30)).kind).toBe('off');
  });

  it('stand at every stall in the market while it trades', () => {
    expect(staffAt('market-hall', at(SUNDAY, 11)).length).toBeGreaterThanOrEqual(4);
    expect(staffAt('market-hall', at(SUNDAY, 20))).toHaveLength(0);
  });
});

describe('the next shift', () => {
  it('is found across a weekend', () => {
    const boss = need('boss');
    const next = nextShiftAfter(boss, rotaMinute(at(SUNDAY, 9)));
    expect(next?.day).toBe(MONDAY);
    expect(next?.shift.workplaceId).toBe('developer-office');
  });
});

describe('the flatmates', () => {
  it('are never on shift in the hours their household schedule keeps for sleep', () => {
    const SLEEPY = 1.5;
    for (const roommate of ROOMMATES) {
      const worker = WORKERS.find((entry) => entry.castId === roommate.id);
      expect(worker, roommate.id).toBeDefined();
      if (worker === undefined) continue;
      for (let minute = 0; minute < 7 * 1440; minute += 5) {
        const clock = clockAtRotaMinute(minute);
        const state = atWorkState(worker, clock);
        if (state.kind !== 'on-post' && state.kind !== 'on-break') continue;
        const sleep = bandAt(roommate, clock)?.bias.sleep ?? 1;
        expect(
          sleep,
          `${roommate.id} at day ${clock.day} minute ${clock.minuteOfDay}`,
        ).toBeLessThan(SLEEPY);
      }
    }
  });
});

describe('every building works', () => {
  it('keeps Ledger House’s lobby gates manned round the clock, every day', () => {
    for (let day = 1; day <= 7; day += 1) {
      for (const hour of [3, 12, 21]) {
        expect(
          onPostAt('ledger-house', 'gates', at(day, hour)),
          `day ${day} ${hour}:00`,
        ).toHaveLength(1);
      }
    }
  });

  it('fills the office floors by day and empties them at night', () => {
    expect(onPostAt('ledger-house', 'desk', at(MONDAY, 11)).length).toBeGreaterThanOrEqual(6);
    expect(onPostAt('ledger-house', 'desk', at(MONDAY, 22))).toHaveLength(0);
    expect(onPostAt('ledger-house', 'desk', at(SUNDAY, 11))).toHaveLength(0);
  });

  it('walks two security and two cleaners round the mall while it trades', () => {
    for (let day = 1; day <= 7; day += 1) {
      for (const hour of [10, 15, 21]) {
        expect(onPostAt('the-mall', 'security-round', at(day, hour))).toHaveLength(2);
        expect(onPostAt('the-mall', 'cleaning-round', at(day, hour))).toHaveLength(2);
        expect(onPostAt('the-mall', 'info-desk', at(day, hour))).toHaveLength(1);
      }
    }
  });
});
