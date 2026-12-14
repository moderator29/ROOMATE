import { describe, expect, it } from 'vitest';
import {
  ACTIVITIES,
  ACTIVITY,
  ACTIVITY_COPY,
  ACTIVITY_VENUES,
  PARACHUTE,
  activityMinutes,
  activityVenue,
} from './index.js';

function words(line: string): number {
  return line.trim().split(/\s+/).length;
}

describe('activities as data', () => {
  it('has unique ids, every one at a venue that exists', () => {
    const ids = ACTIVITIES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ACTIVITY_VENUES.map((v) => v.id)).size).toBe(ACTIVITY_VENUES.length);
    for (const activity of ACTIVITIES) {
      expect(activityVenue(activity.venue), activity.id).toBeDefined();
    }
  });

  it('prices every activity in whole minor units, never below zero', () => {
    for (const activity of ACTIVITIES) {
      expect(Number.isInteger(activity.priceMinor), activity.id).toBe(true);
      expect(activity.priceMinor).toBeGreaterThanOrEqual(0);
      if (activity.prize !== null) {
        expect(Number.isInteger(activity.prize.minor)).toBe(true);
        /* A prize never pays more than the door took: no money machine. */
        expect(activity.prize.minor).toBeLessThan(activity.priceMinor);
      }
    }
  });

  it('makes every activity a run of beats, each at a named prop with a clip', () => {
    for (const activity of ACTIVITIES) {
      expect(activity.beats.length, activity.id).toBeGreaterThanOrEqual(3);
      expect(new Set(activity.beats.map((b) => b.id)).size).toBe(activity.beats.length);
      for (const beat of activity.beats) {
        expect(beat.minutes, `${activity.id}/${beat.id}`).toBeGreaterThan(0);
        expect(beat.prop).toMatch(/^[a-z][a-z-]+$/);
        expect(beat.clip).toMatch(/^[a-z][a-z-]+$/);
      }
      expect(activityMinutes(activity)).toBeGreaterThanOrEqual(15);
    }
  });

  it('fits a whole session inside the venue hours, from the first slot to the last', () => {
    for (const activity of ACTIVITIES) {
      const hours = activityVenue(activity.venue)?.hours ?? null;
      if (hours === null || activity.slot.kind === 'walk-up') continue;
      expect(activity.slot.from, activity.id).toBeGreaterThanOrEqual(hours.opens);
      expect(activity.slot.until + activityMinutes(activity), activity.id).toBeLessThanOrEqual(
        hours.closes,
      );
    }
  });

  it('gives every skilled activity practice, and none to the rest', () => {
    for (const activity of ACTIVITIES) {
      if (activity.skill === null) expect(activity.practice, activity.id).toBe(0);
      else expect(activity.practice, activity.id).toBeGreaterThan(0);
    }
  });

  it('lets one tandem open the solo jump', () => {
    const tandem = ACTIVITIES.find((a) => a.id === 'parachute-tandem');
    const solo = ACTIVITIES.find((a) => a.id === 'parachute-solo');
    expect(solo?.requires?.skill).toBe('sky');
    const needed = ACTIVITY.skillLevels[solo?.requires?.level ?? 0] ?? Infinity;
    expect(tandem?.practice ?? 0).toBeGreaterThanOrEqual(needed);
  });

  it('keeps every line to twelve words', () => {
    const lines = [
      ...ACTIVITIES.flatMap((a) => [a.line, ...a.jokes]),
      ...ACTIVITY_VENUES.map((v) => v.line),
      ...Object.values(ACTIVITY_COPY.refusal),
      ...Object.values(ACTIVITY_COPY.grade),
      ...Object.values(ACTIVITY_COPY.jump),
      ACTIVITY_COPY.booked,
      ACTIVITY_COPY.leftEarly,
      ACTIVITY_COPY.prize,
    ];
    for (const line of lines) expect(words(line), line).toBeLessThanOrEqual(12);
  });

  it('never puts an amount of money inside a line', () => {
    const lines = ACTIVITIES.flatMap((a) => [a.line, ...a.jokes]);
    for (const line of lines) expect(line, line).not.toMatch(/\d/);
  });

  it('keeps the jump physically sensible', () => {
    expect(PARACHUTE.tandemDeployAltitude).toBeLessThan(PARACHUTE.exitAltitude);
    expect(PARACHUTE.autoDeployAltitude).toBeLessThan(PARACHUTE.tandemDeployAltitude);
    expect(PARACHUTE.flareWindow.to).toBeLessThan(PARACHUTE.flareWindow.from);
    expect(PARACHUTE.flareSink).toBeLessThanOrEqual(PARACHUTE.softLanding);
    expect(PARACHUTE.canopySink).toBeGreaterThan(PARACHUTE.softLanding);
    expect(PARACHUTE.canopyForward).toBeGreaterThan(PARACHUTE.wind.max);
  });
});
