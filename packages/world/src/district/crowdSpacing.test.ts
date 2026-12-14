/**
 * Market Row at its three busy hours: room between people, no knots, and a
 * tick that costs what the population table says it costs.
 *
 * Measured here rather than on a fixture, because the jam the founder saw
 * was a property of the real district — its stalls side by side, its doors,
 * its parked cars — and of six hundred routines landing on the same few
 * stations. Before posts and the grid (14 December): the closest two people
 * stood 0.25 m apart, two people standing still stood half a metre apart,
 * 127 people at eight in the morning had four or more others within three
 * metres, and a tick cost 16 to 26 ms on this (loaded) machine.
 */

import { describe, expect, it } from 'vitest';
import { CROWD, MARKET_ROW, MARKET_ROW_MARKET } from '@roomate/content';
import {
  createClock,
  createCrowd,
  stepCrowd,
  tickClock,
  type CrowdPerson,
  type CrowdSnapshot,
} from '@roomate/sim';
import { generateDistrict } from './generate.js';
import { crowdGroundFor } from './crowdGround.js';

const layout = generateDistrict(MARKET_ROW);
const ground = crowdGroundFor(layout, MARKET_ROW_MARKET);
const VIEWER = { x: 0, z: 0 };
const DT = 1 / 30;
const TICKS = 450;
const SAMPLE_EVERY = 15;
/** Floating-point slack on a gap: a millimetre is not a person in a person. */
const SLACK = 0.005;

function fixed(person: CrowdPerson): boolean {
  return person.id.startsWith('keeper-') || person.activity === 'sitting';
}

function still(person: CrowdPerson): boolean {
  return !fixed(person) && person.speed < CROWD.spacing.stillSpeedMps;
}

interface Measure {
  /** The worst shortfall below the pair's own gap, in metres, over every sample. */
  readonly worstShortfall: number;
  /** The most people standing still with four or more others standing still within 3 m. */
  readonly standingKnots: number;
  /** The most people, of any activity, with four or more others within 3 m. */
  readonly clumps: number;
  readonly drawn: number;
  readonly msPerTick: number;
}

function measure(snapshot: CrowdSnapshot): Omit<Measure, 'msPerTick' | 'drawn'> {
  const people = snapshot.people;
  let worstShortfall = 0;
  let standingKnots = 0;
  let clumps = 0;
  for (let i = 0; i < people.length; i += 1) {
    const a = people[i];
    if (a === undefined) continue;
    let near = 0;
    let nearStill = 0;
    for (let j = 0; j < people.length; j += 1) {
      const b = people[j];
      if (b === undefined || j === i) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < 3) {
        near += 1;
        if (still(b)) nearStill += 1;
      }
      if (j < i || (fixed(a) && fixed(b))) continue;
      const gap =
        still(a) && still(b) && a.activity !== 'queuing' && b.activity !== 'queuing'
          ? CROWD.spacing.minGapMetres
          : CROWD.spacing.passingGapMetres;
      worstShortfall = Math.max(worstShortfall, gap - d);
    }
    if (near >= 4) clumps += 1;
    if (still(a) && a.activity !== 'queuing' && nearStill >= 4) standingKnots += 1;
  }
  return { worstShortfall, standingKnots, clumps };
}

function runAt(hour: number): Measure {
  let clock = createClock(3, hour);
  let state = createCrowd(MARKET_ROW.seed, ground, clock);
  let worstShortfall = 0;
  let standingKnots = 0;
  let clumps = 0;
  let drawn = 0;
  let ms = 0;
  for (let tick = 0; tick < TICKS; tick += 1) {
    const previousClock = clock;
    clock = tickClock(clock, DT);
    // eslint-disable-next-line no-restricted-globals -- a cost test measures wall time; the sim under test never reads it
    const began = performance.now();
    const stepped = stepCrowd(state, { clock, previousClock, viewer: VIEWER, dtSeconds: DT });
    // eslint-disable-next-line no-restricted-globals -- as above
    ms += performance.now() - began;
    state = stepped.state;
    if (tick % SAMPLE_EVERY !== SAMPLE_EVERY - 1) continue;
    const m = measure(stepped.snapshot);
    worstShortfall = Math.max(worstShortfall, m.worstShortfall);
    standingKnots = Math.max(standingKnots, m.standingKnots);
    clumps = Math.max(clumps, m.clumps);
    drawn = Math.max(drawn, stepped.snapshot.people.length);
  }
  return { worstShortfall, standingKnots, clumps, drawn, msPerTick: ms / TICKS };
}

/*
 * Bounds, measured 14 December on this seed (before → after):
 * standing knots 111/26/31 → 0/6/1; clumps 127/82/75 → 17/61/55. A knot of
 * standing people is the jam; a clump also counts walkers passing on a busy
 * pavement, which is a street at one in the afternoon and not a fault. Both
 * bounds fail the old spacing at every hour.
 */
const STANDING_KNOT_BOUND = 6;
const CLUMP_BOUND = 65;

const HOURS = [8, 13, 18] as const;
const RUNS = new Map(HOURS.map((hour) => [hour, runAt(hour)]));

describe('Market Row, at the hours it is busiest', () => {
  it.each(HOURS)('keeps every pair its own gap at %i:00', (hour) => {
    expect(RUNS.get(hour)?.worstShortfall).toBeLessThanOrEqual(SLACK);
  });

  it.each(HOURS)('leaves at most a few people in a standing knot at %i:00', (hour) => {
    expect(RUNS.get(hour)?.standingKnots).toBeLessThanOrEqual(STANDING_KNOT_BOUND);
  });

  it.each(HOURS)('keeps clumps to a few at %i:00', (hour) => {
    expect(RUNS.get(hour)?.clumps).toBeLessThanOrEqual(CLUMP_BOUND);
  });

  it.each(HOURS)('still has a street full of people at %i:00', (hour) => {
    expect(RUNS.get(hour)?.drawn).toBeGreaterThan(80);
  });

  /*
   * A ceiling, not a target, set with room for a loaded machine: the old
   * all-pairs spacing cost 16 to 27 ms here and fails it by half again.
   */
  it('steps the whole district in a few milliseconds a tick', () => {
    for (const hour of HOURS) expect(RUNS.get(hour)?.msPerTick).toBeLessThan(12);
  });
});
