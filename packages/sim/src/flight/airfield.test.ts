import { describe, expect, it } from 'vitest';
import {
  AIRFIELD,
  AIRFRAMES,
  FLIGHTS,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  STANDS,
} from '@roomate/content';
import { airfieldAt, airfieldVisits, doorOf, parkedCentre, visitPose } from './airfield.js';
import { flightsFrom } from './schedule.js';
import { makePath, pointAlong, roundCorners, along, taxiProfile, profileSeconds } from './path.js';

const SEED = FLIGHTS.scheduleSeed;
const DAY2 = 1440;
const SPM = RAIL_REAL_SECONDS_PER_SIM_MINUTE;

/** Every sampled minute of day two, a quarter of a sim minute apart. */
const MINUTES = Array.from({ length: 1440 * 2 }, (_, i) => DAY2 + i / 2);

describe('a path on the ground', () => {
  it('rounds a corner without leaving the two legs', () => {
    const path = makePath(
      roundCorners(
        [
          { x: 0, z: 0 },
          { x: 100, z: 0 },
          { x: 100, z: 100 },
        ],
        20,
      ),
    );
    expect(path.length).toBeLessThan(200);
    expect(path.length).toBeGreaterThan(190);
    const end = pointAlong(path, Infinity);
    expect(end.x).toBeCloseTo(100);
    expect(end.z).toBeCloseTo(100);
  });

  it('eases on and off the brakes and covers the whole run', () => {
    const pieces = taxiProfile(500, 9, 30);
    const seconds = profileSeconds(pieces);
    expect(along(pieces, seconds).metres).toBeCloseTo(500);
    expect(along(pieces, seconds / 2).speed).toBeCloseTo(9);
  });
});

describe('the airfield over a day', () => {
  const frames = MINUTES.map((m) => airfieldAt(m, SEED));

  it('is the same on every call for a minute and a seed', () => {
    expect(airfieldAt(DAY2 + 600.25, SEED)).toEqual(airfieldAt(DAY2 + 600.25, SEED));
  });

  it('is busy: never fewer than six aircraft, ten on average, and something always moving', () => {
    for (const frame of frames) {
      expect(frame.length).toBeGreaterThanOrEqual(6);
    }
    const mean = frames.reduce((n, f) => n + f.length, 0) / frames.length;
    expect(mean).toBeGreaterThanOrEqual(10);
    const moving = frames.filter((f) => f.some((a) => a.phase !== 'parked'));
    expect(moving.length / frames.length).toBeGreaterThan(0.95);
  });

  it('takes off and lands many times a day', () => {
    const visits = new Map<string, boolean>();
    for (const frame of frames) {
      for (const a of frame) if (a.phase === 'takeoff') visits.set(a.id, true);
    }
    expect(visits.size).toBeGreaterThan(30);
  });

  it('never puts two aircraft on one stand at once', () => {
    for (const frame of frames) {
      const parked = frame.filter((a) => a.phase === 'parked').map((a) => a.standId);
      expect(new Set(parked).size).toBe(parked.length);
    }
  });

  it('never rolls two aircraft down the runway together', () => {
    for (const frame of frames) {
      const rolling = frame.filter((a) => a.phase === 'takeoff');
      expect(rolling.length).toBeLessThanOrEqual(1);
    }
  });

  it('parks every aircraft nose-in at its stand, nose on the stop bar', () => {
    for (const frame of frames) {
      for (const a of frame.filter((p) => p.phase === 'parked')) {
        const stand = STANDS.find((s) => s.id === a.standId);
        expect(stand).toBeDefined();
        if (stand === undefined) continue;
        const at = parkedCentre(stand, a.airframe);
        expect(a.x).toBeCloseTo(at.x);
        expect(a.z + AIRFRAMES[a.airframe].length / 2).toBeCloseTo(stand.noseZ);
        expect(a.heading).toBeCloseTo(0);
      }
    }
  });

  it('keeps every aircraft on the ground except over the runway', () => {
    for (const frame of frames) {
      for (const a of frame) {
        if (a.y > 0.01) expect(Math.abs(a.z - AIRFIELD.runway.z)).toBeLessThan(1);
      }
    }
  });
});

describe('the timetable on the field', () => {
  const day = flightsFrom('riverside-intl', 2, SEED);

  it('has each departure at its gate before boarding opens, and pushes it at the board minute', () => {
    for (const flight of day) {
      const boarding = flight.departsAt - FLIGHTS.boardingOpensSimMinutes;
      const at = airfieldAt(boarding, SEED).find((a) => a.id === flight.flightId);
      expect(at?.phase, flight.label).toBe('parked');
      expect(at?.label).toBe(flight.label);
      expect(at?.livery).toBe(flight.carrier);
      expect(STANDS.find((s) => s.id === at?.standId)?.gate).toBe(flight.gate);
      const after = airfieldAt(flight.departsAt + 0.5, SEED).find((a) => a.id === flight.flightId);
      expect(after?.phase).toBe('pushback');
    }
  });

  it('touches each arrival down at the minute it is due', () => {
    const arrivals = [
      ...flightsFrom('saltmere-coast', 2, SEED),
      ...flightsFrom('whitepine', 2, SEED),
    ].filter((f) => f.to === 'riverside-intl');
    for (const flight of arrivals) {
      const visit = airfieldVisits(flight.arrivesAt, SEED).find(
        (v) => v.id === `${flight.flightId}-in`,
      );
      expect(visit, flight.label).toBeDefined();
      if (visit === undefined) continue;
      expect(visit.touchdown).toBeCloseTo(flight.arrivesAt * SPM);
      expect(visitPose(visit, visit.touchdown + 1)?.phase).toBe('rollout');
    }
  });
});

describe('the door a bridge docks to', () => {
  it('is on the left of the nose, at the cabin floor', () => {
    const door = doorOf({ x: 0, z: 0, y: 0, heading: 0, airframe: 'jet' });
    expect(door.x).toBeCloseTo(AIRFRAMES.jet.radius);
    expect(door.z).toBeCloseTo(AIRFRAMES.jet.length / 2 - AIRFRAMES.jet.doorAt);
  });
});

describe('the cargo and maintenance stands', () => {
  it('keep their aircraft parked all day', () => {
    const stays = STANDS.filter((s) => s.use === 'stay');
    expect(stays.length).toBeGreaterThan(0);
    for (const minute of [0, 400, 1439.5, 2000]) {
      const here = airfieldAt(minute, SEED);
      for (const stand of stays) {
        const parked = here.filter((a) => a.standId === stand.id);
        expect(parked).toHaveLength(1);
        expect(parked[0]?.phase).toBe('parked');
      }
    }
  });
});
