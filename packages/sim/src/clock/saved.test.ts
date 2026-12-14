import { describe, expect, it } from 'vitest';
import { CLOCK, CLOCK_SAVE } from '@roomate/content';
import { advanceMinutes, createClock, formatClock } from './clock.js';
import {
  wholeMinute,
  clockAtMinute,
  holdNights,
  holdStanding,
  isSaneSavedClock,
  keepHold,
  offlineMinutes,
  restoreClock,
  saveClock,
  shouldSaveClock,
} from './saved.js';

const NOW = 1_800_000_000_000;
const REAL_MS_PER_SIM_MINUTE = (CLOCK.secondsPerSimHour / 60) * 1000;

describe('the saved sim clock', () => {
  it('A SAVE AND A RELOAD KEEP THE MINUTE', () => {
    const clock = advanceMinutes(createClock(3, 19), 42);
    const saved = JSON.parse(JSON.stringify(saveClock(clock, NOW))) as ReturnType<typeof saveClock>;
    const back = restoreClock(saved, NOW);
    expect(back.clock).toEqual(clock);
    expect(formatClock(back.clock)).toBe('19:42');
    expect(back.appliedMinutes).toBe(0);
    expect(back.daysTurned).toBe(0);
  });

  it('runs time away at the live rate', () => {
    const saved = saveClock(createClock(2, 10), NOW);
    const back = restoreClock(saved, NOW + 30 * REAL_MS_PER_SIM_MINUTE);
    expect(back.appliedMinutes).toBeCloseTo(30, 6);
    expect(formatClock(back.clock)).toBe('10:30');
  });

  it('caps time away, however long the game was shut', () => {
    const saved = saveClock(createClock(2, 20), NOW);
    const aWeek = 7 * 24 * 60 * 60 * 1000;
    const back = restoreClock(saved, NOW + aWeek);
    expect(back.appliedMinutes).toBe(CLOCK_SAVE.offlineCapMinutes);
    expect(back.awayMinutes).toBeGreaterThan(CLOCK_SAVE.offlineCapMinutes);
    expect(back.clock.day).toBe(3);
    expect(formatClock(back.clock)).toBe('04:00');
    expect(back.daysTurned).toBe(1);
  });

  it('never rewinds when the device clock went backwards', () => {
    const clock = createClock(5, 8);
    const back = restoreClock(saveClock(clock, NOW), NOW - 60_000);
    expect(back.clock).toEqual(clock);
    expect(offlineMinutes(Number.NaN)).toBe(0);
  });

  it('refuses a reading no clock could have written', () => {
    expect(isSaneSavedClock({ day: 2, minuteOfDay: 61.5, savedAtMs: NOW })).toBe(true);
    expect(isSaneSavedClock({ day: 0, minuteOfDay: 10, savedAtMs: NOW })).toBe(false);
    expect(isSaneSavedClock({ day: 2, minuteOfDay: 1440, savedAtMs: NOW })).toBe(false);
    expect(isSaneSavedClock({ day: 2.5, minuteOfDay: 10, savedAtMs: NOW })).toBe(false);
    expect(isSaneSavedClock({ day: CLOCK_SAVE.maxDay + 1, minuteOfDay: 1, savedAtMs: NOW })).toBe(
      false,
    );
  });

  it('gives every moment one absolute minute, and back', () => {
    const clock = advanceMinutes(createClock(4, 23), 75);
    expect(clockAtMinute(wholeMinute(clock))).toEqual({ day: 5, minuteOfDay: 15 });
    expect(wholeMinute(createClock(1, 0))).toBe(CLOCK.minutesPerDay);
  });

  it('writes once a minute, and at once when the clock goes back', () => {
    const at = createClock(2, 9);
    expect(shouldSaveClock(null, at)).toBe(true);
    expect(shouldSaveClock(at, advanceMinutes(at, 0.4))).toBe(false);
    expect(shouldSaveClock(at, advanceMinutes(at, 1))).toBe(true);
    expect(shouldSaveClock(at, createClock(1, 14))).toBe(true);
  });
});

describe('a booking on the clock', () => {
  const evening = createClock(3, 19);
  const night = holdNights('room-12', 'hotel-night', evening, 1, 15, 11);

  it('holds from check-in to the morning after', () => {
    expect(night).not.toBeNull();
    if (night === null) return;
    expect(clockAtMinute(night.fromMinute)).toEqual({ day: 3, minuteOfDay: 19 * 60 });
    expect(clockAtMinute(night.untilMinute)).toEqual({ day: 4, minuteOfDay: 11 * 60 });
    expect(holdStanding(night, evening)).toBe('active');
  });

  it('A BOOKED NIGHT IS STILL BOOKED AFTER A RELOAD', () => {
    if (night === null) throw new Error('no night was booked');
    const saved = saveClock(advanceMinutes(evening, 20), NOW);
    const back = restoreClock(saved, NOW + 5 * 60 * 1000);
    expect(holdStanding(night, back.clock)).toBe('active');
  });

  it('is still booked after the longest spell away, and lapses at check-out', () => {
    if (night === null) throw new Error('no night was booked');
    const back = restoreClock(saveClock(evening, NOW), NOW + 30 * 24 * 60 * 60 * 1000);
    expect(holdStanding(night, back.clock)).toBe('active');
    expect(holdStanding(night, createClock(4, 11))).toBe('lapsed');
  });

  it('waits for check-in when booked in the morning', () => {
    const early = holdNights('room-3', 'hotel-night', createClock(3, 9), 2, 15, 11);
    expect(early).not.toBeNull();
    if (early === null) return;
    expect(holdStanding(early, createClock(3, 9))).toBe('upcoming');
    expect(holdStanding(early, createClock(4, 23))).toBe('active');
    expect(holdStanding(early, createClock(5, 12))).toBe('lapsed');
  });

  it('books nothing for no nights', () => {
    expect(holdNights('x', 'hotel-night', evening, 0, 15, 11)).toBeNull();
    expect(holdNights('x', 'hotel-night', evening, 1.5, 15, 11)).toBeNull();
  });

  it('keeps one hold per id and drops the lapsed', () => {
    if (night === null) throw new Error('no night was booked');
    const old = { id: 'gone', kind: 'court-slot', fromMinute: 1440, untilMinute: 1500 };
    const kept = keepHold([old, night], { ...night, untilMinute: night.untilMinute + 60 }, evening);
    expect(kept.map((h) => h.id)).toEqual(['room-12']);
    expect(kept[0]?.untilMinute).toBe(night.untilMinute + 60);
  });
});
