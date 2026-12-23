import { describe, expect, it } from 'vitest';
import { FIRST_LOOK, FLAT_3B } from '@roomate/content';
import { createClock, hoursBetween, tickClock } from '../clock/clock.js';
import { createRng } from '../core/rng.js';
import { isBlocked } from './blocked.js';
import { createAgents, stepAgents, type AgentsState } from './agents.js';
import {
  clearTheView,
  firstLens,
  inTheWayOfTheLens,
  jobsOffTheLine,
  keepTheView,
} from './clearView.js';
import { createHousehold } from '../economy/household.js';
import { buildObstacles } from '../world/obstacles.js';
import type { Agent } from './types.js';

const SPOTS = FLAT_3B.spawnPoints;
const [PLAYER = { x: 0, z: 0 }] = SPOTS;
const LENS = firstLens(PLAYER);
const ARM = Math.hypot(LENS.x - PLAYER.x, LENS.z - PLAYER.z);
/** A point between the player and the lens. */
const between = (metres: number) => ({
  x: PLAYER.x + ((LENS.x - PLAYER.x) * metres) / ARM,
  z: PLAYER.z + ((LENS.z - PLAYER.z) * metres) / ARM,
});

const onHisFeet = (): null => null;
/** Drawn in a seat on the line, whatever side of it he came to it from. */
const inTheSeat = ({ activity }: Agent) => (activity === 'using' ? between(2) : null);

function household(change: (agent: Agent, index: number) => Partial<Agent>): AgentsState {
  const made = createAgents(FLAT_3B, createRng(1), 'boss');
  return {
    ...made,
    reservations: { 'sofa#0': 'freeloader' },
    agents: made.agents.map((agent, i) => ({ ...agent, ...change(agent, i) })),
  };
}

const at = (agent: Agent, metres: number): Partial<Agent> => ({
  mover: { ...agent.mover, ...between(metres) },
  activity: 'walking',
  targetObjectId: 'sofa',
  path: [{ x: 1, z: 1 }],
});

describe('the first look at a room', () => {
  it('knows who is in front of the lens, and who is only near it', () => {
    expect(inTheWayOfTheLens(PLAYER, between(1.5), LENS)).toBe(true);
    expect(inTheWayOfTheLens(PLAYER, between(-1.5), LENS)).toBe(false);
    expect(inTheWayOfTheLens(PLAYER, between(7), LENS)).toBe(false);
    for (const spot of SPOTS.slice(1)) expect(inTheWayOfTheLens(PLAYER, spot, LENS)).toBe(false);
  });

  it('puts every one of them somewhere else, apart, with nothing still booked', () => {
    const crowded = household((agent, i) => at(agent, 1 + i * 0.7));
    const cleared = clearTheView(crowded, PLAYER, LENS, SPOTS, onHisFeet);
    for (const agent of cleared.agents) {
      expect(inTheWayOfTheLens(PLAYER, agent.mover, LENS), agent.id).toBe(false);
      expect(agent).toMatchObject({ activity: 'idle', targetObjectId: null, path: [] });
    }
    const places = cleared.agents.map(({ mover }) => `${String(mover.x)},${String(mover.z)}`);
    expect(new Set(places).size).toBe(places.length);
    expect(cleared.reservations).toEqual({});
  });

  const calm = household(() => ({}));
  const seated = household((_, i) => (i === 0 ? { activity: 'using', remainingMinutes: 9 } : {}));

  it('leaves alone whoever is not in the way', () => {
    expect(clearTheView(calm, PLAYER, LENS, SPOTS, onHisFeet)).toBe(calm);
    expect(clearTheView(seated, PLAYER, LENS, SPOTS, onHisFeet)).toBe(seated);
  });

  it('gets up whoever is drawn in a seat there, wherever he walked to it from', () => {
    const [up] = clearTheView(seated, PLAYER, LENS, SPOTS, inTheSeat).agents;
    expect(up).toMatchObject({ activity: 'idle', remainingMinutes: 0 });
  });

  it('lets nobody walk into it or sit down in it, and lets him out of it', () => {
    const walked = household((agent, i) => (i === 0 ? at(agent, 1) : {}));
    for (const next of [seated, walked]) {
      expect(keepTheView(calm, next, 0, 0.1, PLAYER, LENS, inTheSeat, FLAT_3B).agents).toEqual(
        calm.agents,
      );
      expect(keepTheView(next, calm, 0, 0.1, PLAYER, LENS, inTheSeat, FLAT_3B).agents).toEqual(
        calm.agents,
      );
    }
  });

  it('gives a job on the far side of it up for a while, not the rest of the morning at its edge', () => {
    const [first] = calm.agents;
    if (first === undefined) throw new Error('nobody home');
    const off = (index: number, change: Partial<Agent>) => (index === 0 ? change : {});
    const going = { activity: 'walking', targetObjectId: 'sofa', verb: 'sit' } as const;
    const before = household((_, i) => off(i, going));
    const after = household((agent, i) => off(i, { ...at(agent, 1), ...going }));
    const noWayIn = { ...FLAT_3B, objects: [] };
    const held = { ...after, reservations: { 'sofa#0': first.id } };
    const kept = keepTheView(before, held, 100, 0.1, PLAYER, LENS, onHisFeet, noWayIn);
    expect(kept.agents[0]).toMatchObject({ activity: 'idle', targetObjectId: null });
    expect(kept.agents[0]?.mover).toMatchObject({ x: first.mover.x, z: first.mover.z });
    expect(isBlocked(kept.agents[0]?.blocked ?? [], 'sofa', 101)).toBe(true);
    expect(kept.agents[0]?.nextDecisionMinute).toBeGreaterThan(100);
    expect(kept.reservations).toEqual({});
  });

  it('lets him cross it out of sight, but not sit down on it', () => {
    const crossing = household((agent, i) => (i === 0 ? at(agent, 1) : {}));
    expect(jobsOffTheLine(crossing, 100, PLAYER, LENS, inTheSeat)).toEqual(crossing);
    const sat = household((_, i) => (i === 0 ? { activity: 'using', targetObjectId: 'sofa' } : {}));
    const [up] = jobsOffTheLine(sat, 100, PLAYER, LENS, inTheSeat).agents;
    expect(up).toMatchObject({ activity: 'idle', targetObjectId: null, nextDecisionMinute: 100 });
    expect(isBlocked(up?.blocked ?? [], 'sofa', 101)).toBe(true);
  });

  it('goes round to a job on the far side, and never over the line', () => {
    const walking = {
      activity: 'walking',
      targetObjectId: 'laptop-table',
      seatOn: 'chair-4',
    } as const;
    const from = { x: 2.92, z: 2.03 };
    const before = household((agent, i) =>
      i === 0 ? { ...walking, mover: { ...agent.mover, ...from } } : {},
    );
    const lens = { x: PLAYER.x - ARM, z: PLAYER.z };
    const onIt = { x: 3.5, z: PLAYER.z };
    const after = household((agent, i) =>
      i === 0 ? { ...walking, mover: { ...agent.mover, ...onIt } } : {},
    );
    const kept = keepTheView(before, after, 100, 0.1, PLAYER, lens, onHisFeet, FLAT_3B);
    const [him] = kept.agents;
    expect(him).toMatchObject({ activity: 'walking', targetObjectId: 'laptop-table' });
    expect(him?.path.length).toBeGreaterThan(1);
    for (const point of him?.path ?? []) expect(inTheWayOfTheLens(PLAYER, point, lens)).toBe(false);
  });

  it('has him round it from his first step, turned to his way at a pace that reads as turning', () => {
    const lens = { x: PLAYER.x - ARM, z: PLAYER.z };
    let clock = createClock();
    let state = createAgents(FLAT_3B, createRng(1), 'boss');
    const obstacles = buildObstacles(FLAT_3B);
    const household = createHousehold();
    const dtSeconds = 1 / 30;
    let walked = 0;
    for (let i = 0; i < 180; i += 1) {
      const previousClock = clock;
      clock = tickClock(clock, dtSeconds);
      const step = stepAgents(state, {
        clock,
        previousClock,
        household,
        obstacles,
        apartment: FLAT_3B,
        player: { id: 'local', ...PLAYER },
        dtSeconds,
        dtMinutes: hoursBetween(previousClock, clock) * 60,
      });
      const minute = clock.day * 1440 + clock.minuteOfDay;
      const next = keepTheView(
        state,
        step.state,
        minute,
        dtSeconds,
        PLAYER,
        lens,
        onHisFeet,
        FLAT_3B,
      );
      next.agents.forEach(({ id, mover }, index) => {
        const was = state.agents[index]?.mover ?? mover;
        const turn = Math.atan2(
          Math.sin(mover.facing - was.facing),
          Math.cos(mover.facing - was.facing),
        );
        const degrees = (Math.abs(turn) * 180) / Math.PI;
        /* On the spot: the last of it, once he walks, is the gait's own. */
        if (was.speed === 0 && mover.speed === 0)
          expect(degrees, id).toBeLessThanOrEqual(FIRST_LOOK.turnDegPerSec * dtSeconds + 1e-6);
        expect(inTheWayOfTheLens(PLAYER, mover, lens), id).toBe(false);
        walked += Math.hypot(mover.x - was.x, mover.z - was.z);
      });
      /* Nobody who has set off is brought to a stand and turned about. */
      const [first] = next.agents;
      const [before] = state.agents;
      if (first?.activity === 'walking' && (before?.mover.speed ?? 0) > 0)
        expect(first.mover.speed).toBeGreaterThan(0);
      state = next;
    }
    expect(walked).toBeGreaterThan(5);
  });
});
