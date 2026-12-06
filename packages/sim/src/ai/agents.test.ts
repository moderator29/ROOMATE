import { describe, expect, it } from 'vitest';
import { CLOCK, FLAT_3B } from '@roomate/content';
import { createClock, clockHour, tickClock, type SimClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import type { HouseholdState } from '../interact/interact.js';
import { createRng, seedFromString } from '../core/rng.js';
import { buildObstacles } from '../world/obstacles.js';
import { addMess, createAgents, stepAgents, type AgentsState } from './agents.js';
import type { AgentLine } from './types.js';

/** One sim minute a step, which is what a coarse server tick would do. */
const STEP_SECONDS = CLOCK.secondsPerSimHour / 60;
const OBSTACLES = buildObstacles(FLAT_3B);

interface Run {
  readonly state: AgentsState;
  readonly household: HouseholdState;
  readonly speech: readonly AgentLine[];
  readonly clock: SimClock;
  readonly arguments: number;
  /** Minutes each agent spent asleep, by hour of the day. */
  readonly asleepByHour: ReadonlyMap<string, readonly number[]>;
  readonly doubleBooked: number;
}

interface RunOptions {
  readonly seed?: number;
  readonly startHour?: number;
  readonly minutes?: number;
  readonly only?: readonly string[];
  readonly mess?: boolean;
  /** A second thing left out later, which is what turns a sigh into a row. */
  readonly secondMessAtMinute?: number;
  readonly household?: HouseholdState;
}

function live(options: RunOptions = {}): Run {
  const seed = options.seed ?? 7;
  let state = createAgents(FLAT_3B, createRng(seed));
  if (options.only) {
    state = { ...state, agents: state.agents.filter((a) => options.only?.includes(a.id)) };
  }
  if (options.mess) {
    state = addMess(state, { objectId: 'sink', byId: 'local', day: 1 });
  }


  let household = options.household ?? createHousehold();
  let clock = createClock(1, options.startHour ?? 6);
  const speech: AgentLine[] = [];
  const asleep = new Map<string, number[]>(
    state.agents.map((a) => [a.id, Array.from({ length: 24 }, () => 0)]),
  );
  let argued = 0;
  let doubleBooked = 0;

  for (let i = 0; i < (options.minutes ?? 60 * 24); i += 1) {
    if (options.secondMessAtMinute === i) {
      state = addMess(state, { objectId: 'coffee-table', byId: 'local', day: clock.day });
    }
    const previous = clock;
    clock = tickClock(clock, STEP_SECONDS);
    const out = stepAgents(state, {
      clock,
      previousClock: previous,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: { id: 'local', x: 6, z: 2 },
      dtSeconds: STEP_SECONDS,
      dtMinutes: 1,
    });
    state = out.state;
    household = out.household;
    speech.push(...out.speech);
    if (out.argument) argued += 1;

    const hour = clockHour(clock);
    const inUse = new Set<string>();
    for (const agent of state.agents) {
      if (agent.goal === 'sleep' && agent.activity === 'using') {
        const hours = asleep.get(agent.id);
        if (hours) hours[hour] = (hours[hour] ?? 0) + 1;
      }
      if (agent.activity === 'using' && agent.targetObjectId !== null) {
        if (inUse.has(agent.targetObjectId)) doubleBooked += 1;
        inUse.add(agent.targetObjectId);
      }
    }
  }

  return { state, household, speech, clock, arguments: argued, asleepByHour: asleep, doubleBooked };
}

function hashOf(run: Run): number {
  const shape = run.state.agents.map((agent) => ({
    id: agent.id,
    x: Math.round(agent.mover.x * 100),
    z: Math.round(agent.mover.z * 100),
    goal: agent.goal,
    activity: agent.activity,
    target: agent.targetObjectId,
    needs: Object.values(agent.needs).map((n) => Math.round(n * 100)),
    mood: Math.round(agent.mood.valence * 100),
    grievances: agent.grievances.length,
  }));
  return seedFromString(
    JSON.stringify({
      shape,
      household: run.household,
      messes: run.state.messes,
      speech: run.speech,
    }),
  );
}

describe('the flat runs without the player', () => {
  it('has all three roommates doing things, in different places', () => {
    const run = live();
    const spots = run.state.agents.map((a) => `${Math.round(a.mover.x)},${Math.round(a.mover.z)}`);
    expect(run.state.agents).toHaveLength(3);
    expect(new Set(spots).size).toBeGreaterThan(1);
    expect(run.speech.length).toBeGreaterThan(3);
    // They went somewhere: a raccoon standing on its spawn point all day is
    // a prop, not a roommate.
    const spawns = FLAT_3B.spawnPoints;
    expect(
      run.state.agents.every((a) =>
        spawns.every((p) => Math.hypot(p.x - a.mover.x, p.z - a.mover.z) > 0.2),
      ),
    ).toBe(true);
  });

  it('keeps the three on their own hours', () => {
    const run = live({ minutes: 60 * 48 });
    const boss = run.asleepByHour.get('boss') ?? [];
    const freeloader = run.asleepByHour.get('freeloader') ?? [];
    const morning = (hours: readonly number[]): number =>
      (hours[9] ?? 0) + (hours[10] ?? 0) + (hours[11] ?? 0);
    // The Freeloader is still in bed when the Boss has been up for hours.
    expect(morning(freeloader)).toBeGreaterThan(morning(boss));
  });

  it('never has two raccoons using one object', () => {
    expect(live({ minutes: 60 * 48 }).doubleBooked).toBe(0);
  });

  it('does not pay into the household purse or claim the player chores', () => {
    const run = live({ minutes: 60 * 48 });
    expect(run.household.balance).toBe(createHousehold().balance);
    expect(run.household.choresDone).toBe(0);
  });
});

describe('the dishes, which is the scene the founder asked for', () => {
  it('gets noticed, talked about and dealt with', () => {
    // Four seeds, because which roommate gets to it first is a roll of the
    // dice; that it gets dealt with is not.
    let cleared = 0;
    let spoken = 0;
    for (let seed = 1; seed <= 4; seed += 1) {
      const run = live({ mess: true, minutes: 60 * 12, seed });
      if (run.state.messes.length === 0) cleared += 1;
      if (/sink|washing up|plates|dishes|bowl/i.test(run.speech.map((l) => l.text).join(' | '))) {
        spoken += 1;
      }
    }
    expect(cleared).toBe(4);
    expect(spoken).toBeGreaterThan(0);
  });

  it('leaves the tidy one washing up more often than the messy one', () => {
    let tidyCleared = 0;
    let messyCleared = 0;
    for (let seed = 1; seed <= 8; seed += 1) {
      if (
        live({ mess: true, only: ['billpayer'], minutes: 60 * 6, seed }).state.messes.length === 0
      ) {
        tidyCleared += 1;
      }
      if (
        live({ mess: true, only: ['freeloader'], minutes: 60 * 6, seed }).state.messes.length === 0
      ) {
        messyCleared += 1;
      }
    }
    expect(tidyCleared).toBeGreaterThan(messyCleared);
  });

  it('turns a standing grievance into an argument rather than a shrug', () => {
    let arguments_ = 0;
    for (let seed = 1; seed <= 8; seed += 1) {
      // The first bowl is a sigh. The one left out six hours later is not.
      arguments_ += live({
        mess: true,
        secondMessAtMinute: 60 * 6,
        minutes: 60 * 24,
        seed,
      }).arguments;
    }
    expect(arguments_).toBeGreaterThan(0);
  });
});

describe('determinism', () => {
  it('replays the same day from the same seed', () => {
    expect(hashOf(live({ seed: 123, mess: true }))).toBe(hashOf(live({ seed: 123, mess: true })));
  });

  it('lives a different day from a different seed', () => {
    expect(hashOf(live({ seed: 123, mess: true }))).not.toBe(
      hashOf(live({ seed: 456, mess: true })),
    );
  });
});

describe('the slot the player has taken', () => {
  it('simulates the whole cast when nobody is playing one of them', () => {
    const state = createAgents(FLAT_3B, createRng(7));
    expect(state.agents.map((a) => a.id).sort()).toEqual(['billpayer', 'boss', 'freeloader']);
  });

  it('leaves out the roommate the player drives', () => {
    const state = createAgents(FLAT_3B, createRng(7), 'boss');
    expect(state.agents.map((a) => a.id)).not.toContain('boss');
    expect(state.agents).toHaveLength(2);
  });

  it('still stands everyone left on a spawn point of their own', () => {
    const state = createAgents(FLAT_3B, createRng(7), 'freeloader');
    const places = state.agents.map((a) => `${String(a.mover.x)},${String(a.mover.z)}`);
    expect(new Set(places).size).toBe(places.length);
  });
});
