/**
 * The Tailway's acceptance tests (`docs/design/TRAIN.md` §13), in the sim.
 *
 * Minutes are absolute sim minutes: day × 1440 + minute of day. Day 1 is
 * used throughout so the previous service day (day 0) exists for trips that
 * run past midnight.
 */

import {
  LOOP_ROUTE,
  PLATFORM_SHOW,
  TAILWAY_DISTRICTS,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  TAILWAY_LINES,
  TAILWAY_STOPS,
  tailwayLine,
  tailwayStop,
} from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { departuresFrom } from '../timetable.js';
import { tailwayDeparturesAt } from './board.js';
import { tailwayCallsAt } from './calls.js';
import { tailwayCrossingAt, tailwayCrossingWindows, tailwayTrackDistanceAt } from './crossing.js';
import { tailwayNetworkProblems } from './problems.js';
import { tailwayNearestOnTrack, tailwayTrack } from './geometry.js';
import { tailwayPlatformShow } from './show.js';
import {
  tailwayCalls,
  tailwayDirections,
  tailwayServiceMinutes,
  tailwayTripsCalling,
} from './timetable.js';
import { tailwayVehiclesOn } from './vehicles.js';

const DAY = 1440;
const at = (hour: number, minute = 0): number => DAY + hour * 60 + minute;

function line(id: string) {
  const found = tailwayLine(id);
  if (found === undefined) throw new Error(`no line ${id}`);
  return found;
}

describe('the track', () => {
  it('passes within 2 m of every stop on every line, in order', () => {
    for (const each of TAILWAY_LINES) {
      const track = tailwayTrack(each);
      each.stops.forEach((stopId, index) => {
        const stop = tailwayStop(stopId);
        expect(stop, stopId).toBeDefined();
        if (stop === undefined) return;
        const near = tailwayNearestOnTrack(track.points, track.cumulative, stop.at);
        expect(near.offset, `${each.id}: ${stopId}`).toBeLessThanOrEqual(2);
        const here = track.stopDistances[index] ?? -1;
        const before = track.stopDistances[index - 1] ?? -1;
        expect(here, `${each.id}: ${stopId}`).toBeGreaterThan(before);
      });
    }
  });
});

describe('the timetable', () => {
  it('runs on whole minutes, each call after the one before', () => {
    for (const each of TAILWAY_LINES) {
      for (const direction of tailwayDirections(each)) {
        const calls = tailwayCalls(each, direction);
        calls.forEach((call, index) => {
          expect(Number.isInteger(call.arrive) && Number.isInteger(call.depart)).toBe(true);
          expect(call.depart).toBeGreaterThanOrEqual(call.arrive);
          const previous = calls[index - 1];
          if (previous !== undefined) expect(call.arrive).toBeGreaterThan(previous.depart);
        });
      }
    }
  });

  it('leaves every headway from first to last, and not after', () => {
    const copper = line('copper');
    const minutes = tailwayServiceMinutes(copper);
    expect(minutes[0]).toBe(copper.service.first);
    expect(minutes.at(-1)).toBeLessThanOrEqual(copper.service.last);
    for (let i = 1; i < minutes.length; i += 1) {
      expect((minutes[i] ?? 0) - (minutes[i - 1] ?? 0)).toBe(copper.headwayMinutes);
    }
  });

  it('finds the trips after midnight from the previous service day', () => {
    const glide = line('glide');
    const quarterPast = at(24, 15);
    const trips = tailwayTripsCalling(glide, 0, 0, quarterPast, quarterPast + 60);
    expect(trips.length).toBeGreaterThan(0);
    expect(trips.every((trip) => trip.serviceDay === 1)).toBe(true);
  });

  it('agrees with the Loop on its own screen, kerb by kerb', () => {
    LOOP_ROUTE.stops.forEach((kerb, index) => {
      const legacy = departuresFrom(LOOP_ROUTE, index, 10 * 60 + 1, 3).map((d) => d.minuteOfDay);
      const board = tailwayDeparturesAt(kerb.id, at(10, 1), 6)
        .rows.filter((row) => row.lineId === 'loop' && row.status !== 'departed')
        .slice(0, 3)
        .map((row) => row.departs - DAY);
      expect(board, kerb.id).toEqual(legacy);
    });
  });
});

describe('vehicles', () => {
  it('are the same at the same minute on every run', () => {
    for (const each of TAILWAY_LINES) {
      expect(tailwayVehiclesOn(each, at(8, 7))).toEqual(tailwayVehiclesOn(each, at(8, 7)));
    }
  });

  it('open their doors only while standing at a stop', () => {
    for (const each of TAILWAY_LINES) {
      for (let minute = at(5); minute < at(26); minute += 3) {
        for (const vehicle of tailwayVehiclesOn(each, minute)) {
          expect(vehicle.doorsOpen).toBe(vehicle.atStop !== null);
        }
      }
    }
  });

  it('are none on a line out of its hours', () => {
    expect(tailwayVehiclesOn(line('copper'), at(3))).toEqual([]);
    expect(tailwayVehiclesOn(line('bus-n'), at(12))).toEqual([]);
  });

  it('move between stops along the track, easing in and out', () => {
    const copper = line('copper');
    const moving = tailwayVehiclesOn(copper, at(8, 12)).find((v) => v.atStop === null);
    expect(moving).toBeDefined();
    if (moving === undefined) return;
    expect(moving.distance).toBeGreaterThan(0);
    expect(moving.distance).toBeLessThan(tailwayTrack(copper).length);
    expect(Number.isFinite(moving.heading)).toBe(true);
  });
});

describe('the platform show', () => {
  it('fits inside the headway on every platform, held doors included', () => {
    for (const each of TAILWAY_LINES) {
      const show = PLATFORM_SHOW[each.mode];
      const cycle =
        show.approachSeconds +
        show.doorsOpenSeconds +
        show.boardSeconds +
        show.doorsCloseSeconds +
        show.departSeconds +
        show.holdDoorsSeconds;
      const minutes = tailwayServiceMinutes(each);
      let gap = Number.POSITIVE_INFINITY;
      for (let i = 1; i < minutes.length; i += 1) {
        gap = Math.min(gap, (minutes[i] ?? 0) - (minutes[i - 1] ?? 0));
      }
      expect(cycle, each.id).toBeLessThanOrEqual(gap * RAIL_REAL_SECONDS_PER_SIM_MINUTE);
    }
  });

  it('closes the doors exactly at the departure minute', () => {
    const glide = line('glide');
    const departs = tailwayDeparturesAt('central', at(8), 8).rows.find(
      (row) => row.lineId === 'glide' && row.direction === 0 && row.status !== 'departed',
    );
    expect(departs).toBeDefined();
    if (departs === undefined) return;
    const justBefore = tailwayPlatformShow(glide, 'central', 0, departs.departs - 0.1);
    expect(justBefore.phase).toBe('closing');
    const justAfter = tailwayPlatformShow(glide, 'central', 0, departs.departs + 0.1);
    expect(justAfter.phase).toBe('depart');
    expect(justAfter.doors).toBe(0);
  });

  it('marks Boarding on the board exactly when the doors are open on the platform', () => {
    const glide = line('glide');
    for (let minute = at(8); minute < at(9); minute += 0.25) {
      const show = tailwayPlatformShow(glide, 'central', 0, minute);
      const boarding = tailwayDeparturesAt('central', minute, 20).rows.find(
        (row) => row.lineId === 'glide' && row.direction === 0 && row.status === 'boarding',
      );
      const open = show.phase === 'opening' || show.phase === 'board' || show.phase === 'closing';
      expect(boarding !== undefined, `minute ${minute}`).toBe(open);
      if (boarding !== undefined) expect(boarding.trip).toBe(show.trip?.number);
    }
  });

  it('shows a train standing whenever the timetable has one at the stop with its doors open', () => {
    for (const each of TAILWAY_LINES) {
      for (let minute = at(7); minute < at(10); minute += 1) {
        for (const vehicle of tailwayVehiclesOn(each, minute)) {
          if (vehicle.atStop === null || vehicle.nextStop === null) continue;
          const board = tailwayDeparturesAt(vehicle.atStop, minute, 50).rows.find(
            (row) =>
              row.lineId === each.id &&
              row.direction === vehicle.direction &&
              row.trip === vehicle.trip.number &&
              row.serviceDay === vehicle.trip.serviceDay,
          );
          expect(board?.status, `${each.id} at ${vehicle.atStop}`).toBe('boarding');
        }
      }
    }
  });
});

describe("film 2's evening shot", () => {
  it('has a Moss Line train eastbound boarding on platform 3 at 19:12', () => {
    const minute = at(19, 12);
    const row = tailwayDeparturesAt('central', minute, 30).rows.find(
      (r) => r.lineId === 'moss' && r.direction === 0 && r.status === 'boarding',
    );
    expect(row?.platform).toBe('3');
    const show = tailwayPlatformShow(line('moss'), 'central', 0, minute);
    expect(['opening', 'board']).toContain(show.phase);
  });
});

describe('the board', () => {
  it('lists departures soonest first, with platforms at a station', () => {
    const board = tailwayDeparturesAt('central', at(8), 8);
    expect(board.rows.length).toBe(8);
    for (let i = 1; i < board.rows.length; i += 1) {
      expect(board.rows[i]?.departs ?? 0).toBeGreaterThanOrEqual(board.rows[i - 1]?.departs ?? 0);
    }
    const glide = board.rows.find((row) => row.lineId === 'glide' && row.direction === 0);
    expect(glide?.platform).toBe('5');
    expect(glide?.destination).toBe('Airport Terminal');
    expect(glide?.callingAt).toEqual(['Tower Quay', 'Airport Parkway', 'Airport Terminal']);
    expect(glide?.clock).toMatch(/^\d\d:\d\d$/);
  });

  it('after the last train lists nothing for the line and says when it resumes', () => {
    const copper = line('copper');
    const lastFromCentral = tailwayServiceMinutes(copper).at(-1) ?? 0;
    const late = DAY + lastFromCentral + 5;
    const board = tailwayDeparturesAt('central', late, 20);
    expect(board.rows.some((row) => row.lineId === 'copper')).toBe(false);
    const resumes = board.resumes.find((r) => r.lineId === 'copper');
    expect(resumes?.clock).toBe('05:30');
  });

  it('flags the final departure of the day as the last', () => {
    const copper = line('copper');
    const lastStart = DAY + (tailwayServiceMinutes(copper).at(-1) ?? 0);
    const board = tailwayDeparturesAt('central', lastStart - 2, 20);
    const last = board.rows.find((row) => row.lineId === 'copper' && row.direction === 1);
    expect(last?.last).toBe(true);
  });

  it('is the same at the same minute on every run', () => {
    for (const stop of TAILWAY_STOPS) {
      expect(tailwayDeparturesAt(stop.id, at(17, 33))).toEqual(
        tailwayDeparturesAt(stop.id, at(17, 33)),
      );
    }
  });
});

describe('the interfaces a new station uses (Lane 37)', () => {
  it('finds nothing wrong with the network as it ships, and says what is wrong when it is', () => {
    expect(tailwayNetworkProblems(TAILWAY_STOPS, TAILWAY_LINES, TAILWAY_DISTRICTS)).toEqual([]);
    const stray = {
      ...TAILWAY_STOPS[0],
      id: 'nowhere-halt',
      at: { x: 9000, z: 9000 },
    } as (typeof TAILWAY_STOPS)[number];
    const problems = tailwayNetworkProblems(
      [...TAILWAY_STOPS, stray],
      TAILWAY_LINES,
      TAILWAY_DISTRICTS,
    );
    expect(problems.some((p) => p.includes('nowhere-halt'))).toBe(true);
  });

  it('lists every call at a stop, arrivals and departures, in time order', () => {
    const calls = tailwayCallsAt('tower-quay', at(8), at(9));
    expect(calls.length).toBeGreaterThan(6);
    expect(calls.some((c) => c.lineId === 'moss') && calls.some((c) => c.lineId === 'glide')).toBe(
      true,
    );
    for (let i = 1; i < calls.length; i += 1) {
      expect(calls[i]?.arrives ?? 0).toBeGreaterThanOrEqual(calls[i - 1]?.arrives ?? 0);
    }
    const terminus = tailwayCallsAt('airport-terminal', at(8), at(9));
    expect(terminus.some((c) => c.terminus) && terminus.some((c) => c.origin)).toBe(true);
  });

  it('brings a crossing barrier down before every train and lifts it after', () => {
    const express = line('express');
    const crossing = tailwayTrackDistanceAt(express, { x: 2000, z: 160 });
    const windows = tailwayCrossingWindows(express, crossing.distance, at(6), at(12));
    expect(windows.length).toBeGreaterThan(0);
    for (const window of windows) {
      expect(window.up).toBeGreaterThan(window.down);
      expect(window.trips.length).toBeGreaterThan(0);
    }
    const first = windows[0];
    if (first === undefined) return;
    expect(tailwayCrossingAt(express, crossing.distance, (first.down + first.up) / 2).down).toBe(
      true,
    );
    expect(tailwayCrossingAt(express, crossing.distance, first.down - 0.5)).toEqual({
      down: false,
      changesAt: first.down,
    });
    /* A train is on the crossing at the middle of its window. */
    const mid = (first.down + first.up) / 2;
    const onIt = tailwayVehiclesOn(express, mid).some(
      (v) => Math.abs(v.distance - crossing.distance) < 200,
    );
    expect(onIt).toBe(true);
  });
});
