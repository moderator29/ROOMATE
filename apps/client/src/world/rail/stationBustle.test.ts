/**
 * Riverside Central, busy, proved: the commuters move with the trains, stand
 * only on floors, never pop in or out where anybody can see, and follow the
 * hour.
 */

import { describe, expect, it } from 'vitest';
import {
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  RIVERSIDE_CENTRAL,
  STATION_BUSTLE,
  tailwayLine,
} from '@roomate/content';
import { tailwayPlatformShow, type CrowdPerson } from '@roomate/sim';
import { TRACKS } from './Platforms.tsx';
import { FLOOR } from './Train.tsx';
import { createStationBustle } from './stationBustle.ts';

const P = RIVERSIDE_CENTRAL.platforms;
const H = RIVERSIDE_CENTRAL.hall;
const Q = RIVERSIDE_CENTRAL.concourse;
const T = RIVERSIDE_CENTRAL.train;
const DAY = 1440;
const STEP_S = 1 / 30;
const STEP_MIN = STEP_S / RAIL_REAL_SECONDS_PER_SIM_MINUTE;

interface Frame {
  readonly minute: number;
  readonly people: ReadonlyMap<string, { x: number; y: number; z: number; speed: number }>;
}

/** The station stepped a frame at a time for `seconds`, from `hour` on day one. */
function run(hour: number, seconds: number): Frame[] {
  const bustle = createStationBustle([]);
  const frames: Frame[] = [];
  let minute = DAY + hour * 60;
  for (let t = 0; t < seconds; t += STEP_S) {
    bustle.step(minute, hour);
    frames.push({
      minute,
      people: new Map(
        bustle.people.map((p: CrowdPerson) => [
          p.id,
          { x: p.x, y: p.floorY ?? 0, z: p.z, speed: p.speed },
        ]),
      ),
    });
    minute += STEP_MIN;
  }
  return frames;
}

const RUSH = run(8, 90);

/** Where a person may stand: a floor that is really there. */
function onAFloor(at: { x: number; y: number; z: number }): boolean {
  /* Below the floor, on a flight or under it, out of sight. */
  if (at.y < -0.05) return true;
  /* The forecourt and its pavement, and the hall. */
  if (at.z > -H.depth && at.z < 26 && Math.abs(at.x) < 48) return true;
  /* A platform island. */
  if (P.islands.some((z) => Math.abs(at.z - z) <= P.width / 2)) return true;
  /* Inside a car on a track, or stepping over the gap through its door, at its floor. */
  return (
    at.y >= 0 &&
    at.y <= FLOOR + 1e-6 &&
    P.tracks.some((z) => Math.abs(at.z - z) <= T.carWidth / 2 + 0.2)
  );
}

/**
 * What this protects is what the commuters do, not how fast it is worked out,
 * so the limit is only there to end a run that hangs: a busy machine has
 * taken over 30 s.
 */
const HANGS_MS = 120_000;

/** One fault. Everybody in every frame is looked at, and what is wrong is asserted once. */
const where = (id: string, at: { x: number; y: number; z: number }, minute: number): string =>
  `${id} at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}, ${at.z.toFixed(2)}, minute ${minute.toFixed(3)}`;

describe('Riverside Central at the morning rush', { timeout: HANGS_MS }, () => {
  it('is busy: dozens of people moving through it at once', () => {
    const most = Math.max(
      ...RUSH.map((f) => [...f.people.values()].filter((p) => p.speed > 0).length),
    );
    expect(most).toBeGreaterThan(30);
    expect(Math.max(...RUSH.map((f) => f.people.size))).toBeLessThanOrEqual(
      STATION_BUSTLE.capacity,
    );
  });

  it('puts everybody on a floor: never on the track, never in the air', () => {
    const faults: string[] = [];
    for (const frame of RUSH) {
      for (const [id, at] of frame.people)
        if (!onAFloor(at)) faults.push(where(id, at, frame.minute));
    }
    expect(faults).toEqual([]);
  });

  it('never walks anybody through the gate cabinets', () => {
    const first = -((Q.gates - 1) * Q.gateSpacing) / 2 - Q.gateSpacing / 2;
    const cabinets = Array.from({ length: Q.gates + 1 }, (_, i) => first + i * Q.gateSpacing);
    const faults: string[] = [];
    for (const frame of RUSH) {
      for (const [id, at] of frame.people) {
        if (Math.abs(at.z - Q.gateLineZ) > 0.85 || at.y < 0) continue;
        if (!cabinets.every((x) => Math.abs(at.x - x) > 0.12))
          faults.push(where(id, at, frame.minute));
      }
    }
    expect(faults).toEqual([]);
  });

  it('never pops anybody in or out where they can be seen', () => {
    const faults: string[] = [];
    for (let i = 1; i < RUSH.length; i += 1) {
      const before = RUSH[i - 1]?.people;
      const now = RUSH[i]?.people;
      const minute = RUSH[i]?.minute ?? 0;
      if (before === undefined || now === undefined) continue;
      for (const [id, at] of now) {
        const was = before.get(id);
        if (was === undefined) {
          /* Somebody new is coming up a flight, or standing in a train coming in. */
          const inTrain =
            Math.abs(at.y - FLOOR) < 1e-6 &&
            P.tracks.some((z) => Math.abs(at.z - z) < T.carWidth / 2);
          if (!(at.y < -1.5 || inTrain)) faults.push(`in: ${where(id, at, minute)}`);
          continue;
        }
        /* A train moves its riders fast; nobody else moves more than a stride a frame. */
        const moved = Math.hypot(at.x - was.x, at.z - was.z);
        const riding = Math.abs(at.y - FLOOR) < 1e-6 && at.speed === 0;
        if (!riding && !(moved < 0.1))
          faults.push(`moved ${moved.toFixed(2)} m: ${where(id, at, minute)}`);
      }
      for (const [id, was] of before) {
        if (now.has(id)) continue;
        const inTrain =
          Math.abs(was.y - FLOOR) < 1e-6 &&
          P.tracks.some((z) => Math.abs(was.z - z) < T.carWidth / 2);
        if (!(was.y < -1.5 || inTrain)) faults.push(`out: ${where(id, was, minute)}`);
      }
    }
    expect(faults).toEqual([]);
  });

  it('has nobody inside a train unless a train is there', () => {
    for (const frame of RUSH.filter((_, i) => i % 10 === 0)) {
      for (const [id, at] of frame.people) {
        if (Math.abs(at.y - FLOOR) > 1e-6) continue;
        const platform = id.split('-')[1];
        const track = TRACKS.find((t) => t.platform === platform);
        const line = track === undefined ? undefined : tailwayLine(track.line);
        if (track === undefined || line === undefined) continue;
        const show = tailwayPlatformShow(line, 'central', track.direction, frame.minute);
        expect(show.phase).not.toBe('empty');
      }
    }
  });
});

describe('the hour', { timeout: HANGS_MS }, () => {
  it('is quieter at three in the morning, and never empty', () => {
    const night = run(3, 20);
    const rush = Math.max(...RUSH.map((f) => f.people.size));
    const small = Math.max(...night.map((f) => f.people.size));
    expect(small).toBeGreaterThan(0);
    expect(small).toBeLessThan(rush / 2);
  });
});
