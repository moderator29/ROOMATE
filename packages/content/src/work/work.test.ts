// guard: this file names forbidden words in order to forbid them.
import { describe, expect, it } from 'vitest';
import { COIN_MINOR } from '../money.js';
import { SEED_PLACES } from '../city/places.js';
import { DOCUMENTS } from '../profile/documents.js';
import {
  BEATS,
  BEATS_PER_SHIFT,
  BEAT_POINTS,
  ODD_JOBS,
  ROSTERS,
  SHIFTS,
  WORK,
  WORK_COPY,
  oddJobById,
  rosterById,
  shiftById,
  shiftsAt,
  tw,
} from './index.js';

/** Every line a player reads, from every table in this folder. */
function playerLines(): readonly string[] {
  return [
    ...Object.values(WORK_COPY),
    ...SHIFTS.flatMap((shift) => [shift.name, shift.line, shift.placeName]),
    ...ODD_JOBS.flatMap((job) => [job.name, job.line, job.placeName]),
    ...ROSTERS.flatMap((roster) => [roster.name, roster.line, roster.placeName]),
    ...Object.values(BEATS).flatMap((beats) =>
      beats.flatMap((beat) => [beat.prompt, ...beat.options.flatMap((o) => [o.label, o.reply])]),
    ),
  ];
}

describe('the work tables', () => {
  it('gives every job its own id', () => {
    const ids = [
      ...SHIFTS.map((shift) => shift.id),
      ...ODD_JOBS.map((job) => job.id),
      ...ROSTERS.map((roster) => roster.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pays whole Coins, never a fraction of one', () => {
    const amounts = [
      ...SHIFTS.map((shift) => shift.payMinor),
      ...ODD_JOBS.map((job) => job.payMinor),
      ...ROSTERS.map((roster) => roster.dailyMinor),
      WORK.missDockMinor,
    ];
    for (const amount of amounts) {
      expect(Number.isInteger(amount)).toBe(true);
      expect(amount).toBeGreaterThan(0);
      expect(amount % COIN_MINOR).toBe(0);
    }
  });

  it('opens before it closes, and inside one day', () => {
    for (const shift of SHIFTS) {
      expect(shift.opensHour).toBeGreaterThanOrEqual(0);
      expect(shift.closesHour).toBeGreaterThan(shift.opensHour);
      expect(shift.closesHour).toBeLessThanOrEqual(24);
    }
  });

  it('keeps every shift inside a phone session', () => {
    for (const shift of SHIFTS) {
      expect(shift.minutes).toBeGreaterThan(0);
      expect(shift.minutes).toBeLessThanOrEqual(120);
    }
    for (const job of ODD_JOBS) expect(job.minutes).toBeLessThanOrEqual(30);
  });

  it('happens at a place that exists in the world', () => {
    const addresses = new Set(SEED_PLACES.map((place) => place.id));
    for (const shift of SHIFTS) expect(addresses.has(shift.placeId), shift.id).toBe(true);
    for (const job of ODD_JOBS) expect(addresses.has(job.placeId), job.id).toBe(true);
    for (const roster of ROSTERS) expect(addresses.has(roster.placeId), roster.id).toBe(true);
  });

  it('asks only for papers that are actually issued somewhere', () => {
    const granted = new Set(DOCUMENTS.flatMap((doc) => doc.unlocks));
    for (const shift of SHIFTS) {
      if (shift.needs !== undefined) expect(granted.has(shift.needs), shift.id).toBe(true);
    }
    for (const roster of ROSTERS) {
      if (roster.needs !== undefined) expect(granted.has(roster.needs), roster.id).toBe(true);
    }
  });

  it('asks no paperwork for an odd job, because that is the floor', () => {
    // There is always a way to earn. `OddJobDef` has no `needs` field at all,
    // which is the strongest form this rule can take: the floor cannot be
    // gated by adding a line to a table.
    expect(ODD_JOBS.length).toBeGreaterThan(0);
    for (const job of ODD_JOBS) expect(Object.keys(job)).not.toContain('needs');
  });

  it('ties every Roster to a real shift at its own address', () => {
    for (const roster of ROSTERS) {
      const shift = shiftById(roster.expectsShiftId);
      expect(shift, roster.id).toBeDefined();
      expect(shift?.placeId).toBe(roster.placeId);
    }
  });

  it('gives every trade three beats, each with one of every answer', () => {
    for (const [kind, beats] of Object.entries(BEATS)) {
      expect(beats.length, kind).toBe(BEATS_PER_SHIFT);
      for (const beat of beats) {
        const grades = beat.options.map((option) => option.grade).sort();
        expect(grades, beat.id).toEqual(['fine', 'good', 'poor']);
        expect(new Set(beat.options.map((o) => o.id)).size).toBe(beat.options.length);
      }
    }
  });

  it('has beats for every trade a shift names', () => {
    for (const shift of SHIFTS) expect(BEATS[shift.kind], shift.id).toBeDefined();
  });

  it('scores a perfect run above a bad one', () => {
    expect(BEAT_POINTS.good).toBeGreaterThan(BEAT_POINTS.fine);
    expect(BEAT_POINTS.fine).toBeGreaterThan(BEAT_POINTS.poor);
  });

  it('pays a good shift more than a bad one, and a late one less', () => {
    expect(WORK.qualityCeilingPct).toBeGreaterThan(WORK.qualityFloorPct);
    expect(WORK.latePayPct).toBeLessThan(100);
    expect(WORK.rosterBonusPct).toBeGreaterThan(100);
    expect(WORK.lateCutoffMinutes).toBeGreaterThan(WORK.lateGraceMinutes);
  });

  it('finds a job by its id, and nothing by a made-up one', () => {
    expect(shiftById('hall-porter')?.name).toBe('Hall porter');
    expect(oddJobById('shift-the-bins')?.payMinor).toBeGreaterThan(0);
    expect(rosterById('hall-books')?.expectsShiftId).toBe('hall-porter');
    expect(shiftById('no-such-job')).toBeUndefined();
    expect(shiftsAt('nowhere')).toEqual([]);
  });

  it('lists the shifts standing at one address', () => {
    const shift = SHIFTS[0];
    expect(shift).toBeDefined();
    if (shift === undefined) return;
    expect(shiftsAt(shift.placeId).map((s) => s.id)).toContain(shift.id);
  });
});

describe('the words work uses', () => {
  it('shows no currency symbol and no emoji', () => {
    for (const line of playerLines()) {
      expect(/[$£€¥₦₹]/u.test(line), line).toBe(false);
      expect(/\p{Extended_Pictographic}/u.test(line), line).toBe(false);
    }
  });

  it('says it in twelve words or fewer', () => {
    for (const line of playerLines()) {
      expect(line.split(/\s+/).filter(Boolean).length, line).toBeLessThanOrEqual(12);
    }
  });

  it('never ships filler', () => {
    for (const line of playerLines()) {
      expect(/coming soon|lorem|tbd|todo|placeholder/i.test(line), line).toBe(false);
    }
  });

  it('fills a placeholder, and leaves an unfilled one visible', () => {
    expect(tw('work.at', { place: 'Market hall' })).toBe('At Market hall');
    expect(tw('work.at')).toBe('At {place}');
    expect(tw('work.at', { somethingElse: 'x' })).toBe('At {place}');
  });
});
