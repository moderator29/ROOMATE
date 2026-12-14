import { describe, expect, it } from 'vitest';
import {
  ACTIVITIES,
  ACTIVITY,
  ACTIVITY_COPY,
  ACTIVITY_VENUES,
  PARACHUTE,
  activityMinutes,
  activityVenue,
  stationFor,
  STATIONS,
  venueAnchors,
} from './index.js';
import { CLOCK } from '../clock.js';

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

  it('attaches every venue to a place by id, and lists the anchors it needs there', () => {
    const refs = ACTIVITY_VENUES.map((v) => v.placeRef);
    expect(new Set(refs).size).toBe(refs.length);
    for (const venue of ACTIVITY_VENUES) {
      expect(venue.placeRef).toMatch(/^[a-z][a-z0-9/-]+$/);
      const anchors = venueAnchors(venue.id);
      expect(anchors.length, venue.id).toBeGreaterThan(0);
      expect(new Set(anchors).size).toBe(anchors.length);
    }
  });

  it('makes every piece of gym equipment a station, each with a real loop', () => {
    const gym = ACTIVITIES.find((a) => a.id === 'gym-workout');
    for (const piece of ['treadmill', 'exercise-bike', 'weight-bench', 'squat-rack', 'gym-mat']) {
      expect(STATIONS[piece], piece).toBeDefined();
      expect(
        gym?.beats.some((b) => b.anchor === piece),
        piece,
      ).toBe(true);
    }
    const secondsPerMinute = CLOCK.secondsPerSimHour / 60;
    for (const activity of ACTIVITIES) {
      for (const beat of activity.beats) {
        const station = stationFor(beat.anchor);
        const overhead = station.startSeconds + station.stopSeconds + station.restSeconds;
        /* At least half of a beat is the exercise itself, not getting on and off. */
        expect(beat.minutes * secondsPerMinute, `${activity.id}/${beat.id}`).toBeGreaterThanOrEqual(
          overhead * 2,
        );
      }
    }
  });

  it('reaches every tower venue by the lift, at a real floor', () => {
    const lifted = ACTIVITY_VENUES.filter((v) => v.access.kind === 'lift');
    expect(lifted.map((v) => v.id)).toEqual(expect.arrayContaining(['sky-club', 'quay-roofs']));
    for (const venue of lifted) {
      if (venue.access.kind !== 'lift') continue;
      expect(venue.access.floor, venue.id).toBeGreaterThan(0);
      expect(venue.access.stopLabel.length).toBeGreaterThan(0);
      /* The lift is the arrival, never a paid beat. */
      for (const a of ACTIVITIES.filter((x) => x.venue === venue.id)) {
        expect(
          a.beats.some((b) => b.anchor.includes('lift')),
          a.id,
        ).toBe(false);
      }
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
        expect(beat.anchor).toMatch(/^[a-z][a-z-]+$/);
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
      ...Object.values(ACTIVITY_COPY.card),
      ...Object.values(ACTIVITY_COPY.skills),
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
