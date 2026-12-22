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
  /** People within `VIEW_METRES` of a pavement spot, averaged over spots and samples. */
  readonly meanInView: number;
  /** The most people within `VIEW_METRES` of any pavement spot, at any sample. */
  readonly mostInView: number;
  readonly msPerTick: number;
}

/**
 * About what the street camera frames: twenty-odd metres of pavement. The
 * spots are every door and stall on the Row, where a player stands.
 */
const VIEW_METRES = 12;
const SPOTS = ground.stations.filter((station) => station.kind !== 'green');

function inView(snapshot: CrowdSnapshot): { mean: number; most: number } {
  let total = 0;
  let most = 0;
  for (const spot of SPOTS) {
    let count = 0;
    for (const person of snapshot.people) {
      if (person.id.startsWith('keeper-')) continue;
      if (Math.hypot(person.x - spot.x, person.z - spot.z) < VIEW_METRES) count += 1;
    }
    total += count;
    most = Math.max(most, count);
  }
  return { mean: total / Math.max(1, SPOTS.length), most };
}

function measure(
  snapshot: CrowdSnapshot,
): Pick<Measure, 'worstShortfall' | 'standingKnots' | 'clumps'> {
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
      /* Two residents in a conversation stand as close as one is had (`CONVERSATION.ringM`). */
      if (a.resident !== undefined && a.talk !== undefined && a.talk.id === b.talk?.id) continue;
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

/**
 * What a piece of work costs this thread's processor, in milliseconds.
 *
 * Not the clock on the wall: three times a busy machine kept this thread
 * waiting for a core and the crowd was blamed for it. And this thread alone,
 * not `process.cpuUsage`, which adds in whatever else the process is doing
 * (the compiler, the collector, another test file in a pool of threads).
 */
function costed<T>(work: () => T): { readonly made: T; readonly cpuMs: number } {
  const before = process.threadCpuUsage();
  const made = work();
  const spent = process.threadCpuUsage(before);
  return { made, cpuMs: (spent.user + spent.system) / 1000 };
}

/** The most the middle tick may cost the processor, in milliseconds. */
const TICK_CEILING_MS = 12;
/** How many times over the slowed crowd does its tick. */
const SLOWED = 40;

/**
 * The middle tick, not the mean: under a loaded four-core machine (the full
 * suite, a film render beside it) a handful of ticks land on a busy core and
 * stretch to tens of milliseconds, which moved the mean past the ceiling
 * while the sim itself had not changed. The median is what a frame costs.
 */
function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function runAt(hour: number): Measure {
  let clock = createClock(3, hour);
  let state = createCrowd(MARKET_ROW.seed, ground, clock);
  let worstShortfall = 0;
  let standingKnots = 0;
  let clumps = 0;
  let drawn = 0;
  let viewTotal = 0;
  let viewSamples = 0;
  let mostInView = 0;
  const ticks: number[] = [];
  for (let tick = 0; tick < TICKS; tick += 1) {
    const previousClock = clock;
    clock = tickClock(clock, DT);
    const input = { clock, previousClock, viewer: VIEWER, dtSeconds: DT };
    const now = state;
    const { made: stepped, cpuMs } = costed(() => stepCrowd(now, input));
    ticks.push(cpuMs);
    state = stepped.state;
    if (tick % SAMPLE_EVERY !== SAMPLE_EVERY - 1) continue;
    const m = measure(stepped.snapshot);
    worstShortfall = Math.max(worstShortfall, m.worstShortfall);
    standingKnots = Math.max(standingKnots, m.standingKnots);
    clumps = Math.max(clumps, m.clumps);
    drawn = Math.max(drawn, stepped.snapshot.people.length);
    const view = inView(stepped.snapshot);
    viewTotal += view.mean;
    viewSamples += 1;
    mostInView = Math.max(mostInView, view.most);
  }
  return {
    worstShortfall,
    standingKnots,
    clumps,
    drawn,
    meanInView: viewTotal / Math.max(1, viewSamples),
    mostInView,
    msPerTick: median(ticks),
  };
}

/*
 * Bounds, measured 14 December on this seed. Old spacing → grid and posts →
 * the neat street (the founder: "don't make it crowded… make it organized
 * neat street"): standing knots 111/26/31 → 0/6/1 → 0/0/0; clumps
 * 127/82/75 → 17/61/55 → 1/14/5; people in a street view on average
 * 1.8/4.1/4.5 → 0.9/1.4/1.7, at the busiest spot 17/30/30 → 11/13/14.
 *
 * Then the busy city (the founder, 16 December: "city vibes busy people
 * around… streets road"), with 450 people and the commuter and evening
 * roles: standing knots still 0/0/0, clumps 17/22/23 (pairs and threes
 * talking, and people passing them), people in a view on average
 * 1.2/2.6/3.2, at the busiest spot 15/20/25. Busy, and still neat: nobody
 * inside anybody and nobody stood in a knot. Every bound fails the old
 * spacing at every hour, and the lunch and evening bound fails the quiet
 * street of 14 December.
 */
const STANDING_KNOT_BOUND = 1;
const CLUMP_BOUND = 32;
/** Several passers-by in a view on average, and never a solid crowd at the busiest spot. */
const MEAN_IN_VIEW = { least: 0.8, most: 5 } as const;
/** Lunch and the evening: a busy street, at least twice the quiet one. */
const BUSY_MEAN_IN_VIEW = 2.2;
const MOST_IN_VIEW = 30;

const HOURS = [8, 13, 18] as const;
const RUNS = new Map(HOURS.map((hour) => [hour, runAt(hour)]));
/** The small hours: quiet, never empty. */
const NIGHT = runAt(3);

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

  it.each(HOURS)('shows people in every street view at %i:00, never a solid crowd', (hour) => {
    const run = RUNS.get(hour);
    expect(run?.meanInView).toBeGreaterThan(MEAN_IN_VIEW.least);
    expect(run?.meanInView).toBeLessThan(MEAN_IN_VIEW.most);
    expect(run?.mostInView).toBeLessThanOrEqual(MOST_IN_VIEW);
  });

  it.each([13, 18] as const)('feels like a busy city at %i:00', (hour) => {
    expect(RUNS.get(hour)?.meanInView).toBeGreaterThan(BUSY_MEAN_IN_VIEW);
  });

  it('is quieter at three in the morning, and never empty', () => {
    expect(NIGHT.drawn).toBeGreaterThanOrEqual(3);
    expect(NIGHT.meanInView).toBeLessThan(MEAN_IN_VIEW.least);
    expect(NIGHT.worstShortfall).toBeLessThanOrEqual(SLACK);
  });

  /*
   * A ceiling, not a target, set with room for a loaded machine: the old
   * all-pairs spacing cost 16 to 27 ms here and fails it by half again.
   * Measured as the median tick (16 December), so a loaded CI core's
   * spikes do not fail a sim that is as fast as it was.
   */
  it('steps the whole district in a few milliseconds a tick', () => {
    for (const hour of HOURS) expect(RUNS.get(hour)?.msPerTick).toBeLessThan(TICK_CEILING_MS);
  });

  it('charges a tick for work and not for waiting its turn', () => {
    const waited = costed(() =>
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, TICK_CEILING_MS * 3),
    );
    expect(waited.cpuMs).toBeLessThan(TICK_CEILING_MS / 2);

    /* The same tick done over and over is a crowd that many times slower, and goes over. */
    const clock = createClock(3, 13);
    const crowd = createCrowd(MARKET_ROW.seed, ground, clock);
    const input = {
      clock: tickClock(clock, DT),
      previousClock: clock,
      viewer: VIEWER,
      dtSeconds: DT,
    };
    const slowed = costed(() => {
      for (let again = 0; again < SLOWED; again += 1) stepCrowd(crowd, input);
    });
    expect(slowed.cpuMs).toBeGreaterThan(TICK_CEILING_MS);
  });
});
