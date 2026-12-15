/**
 * Can the opening quest actually be finished, in the real flat?
 *
 * The unit tests put raccoons at fixed coordinates. This runs the real
 * household AI around the real apartment, because the question that decides
 * whether a new player finishes the first thing the game asks of him is not
 * whether the maths is right — it is whether walking about the flat ever puts
 * somebody on the action button.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, type CharacterId } from '@roomate/content';
import { createAgents, stepAgents } from './agents.js';
import { greetablesInRange } from './greet.js';
import { createRng } from '../core/rng.js';
import { createClock, tickClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import { buildObstacles } from '../world/obstacles.js';

const OBSTACLES = buildObstacles(FLAT_3B);
const STEP_SECONDS = 60;

/**
 * A stretch of a day in the flat, with a player who walks to whoever he has
 * not met and says hello when the game offers it — which is exactly what the
 * action button lets him do.
 *
 * `press` false is the control: he walks the same route and never presses.
 * Nobody may be met, however close he gets, because meeting somebody is a
 * choice and not a proximity.
 */
function visit(press: boolean, minutes = 60 * 14): { met: Set<CharacterId>; cast: number } {
  let state = createAgents(FLAT_3B, createRng(7), 'boss');
  let household = createHousehold();
  let clock = createClock(1, 8);
  const spawn = FLAT_3B.spawnPoints[0] ?? { x: 1.4, z: 2.7 };
  let player = { x: spawn.x, z: spawn.z };
  const met = new Set<CharacterId>();

  for (let i = 0; i < minutes; i += 1) {
    const previous = clock;
    clock = tickClock(clock, STEP_SECONDS);
    const out = stepAgents(state, {
      clock,
      previousClock: previous,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: { id: 'local', x: player.x, z: player.z },
      dtSeconds: STEP_SECONDS,
      dtMinutes: 1,
    });
    state = out.state;
    household = out.household;

    // Straight at the nearest stranger, a walking pace per sim minute. Walls
    // are not consulted: this measures the rule, not the pathfinding.
    const target = state.agents.find((a) => !met.has(a.id));
    if (target) {
      const dx = target.mover.x - player.x;
      const dz = target.mover.z - player.z;
      const length = Math.hypot(dx, dz) || 1;
      const stride = Math.min(1.2, length);
      player = { x: player.x + (dx / length) * stride, z: player.z + (dz / length) * stride };
    }

    const offered = greetablesInRange(state.agents, player, met);
    if (press) {
      const first = offered[0];
      if (first !== undefined) met.add(first);
    }
  }
  return { met, cast: state.agents.length };
}

describe('meeting the roommates in the real flat', () => {
  it('can be finished by walking up to each one and saying hello', () => {
    // Over a day, not over a morning: the Freeloader is asleep at eight and
    // a sleeping raccoon is not greetable, so the quest waits for him to get
    // up. That is the rule working, and it is why this runs to the evening.
    const { met, cast } = visit(true);
    expect(cast).toBe(3);
    expect([...met].sort()).toEqual(['billpayer', 'bosslady', 'freeloader']);
  });

  it('never offers anybody who is asleep, at any hour of the day', () => {
    // The invariant, not the timetable. An earlier version of this test
    // asserted that only the Bill-Payer is greetable at half past nine,
    // which was really an assertion about the Freeloader's schedule — and
    // it broke the moment somebody improved that schedule, which is not
    // what a test is for. This walks the whole day and checks the one thing
    // the rule actually promises.
    let state = createAgents(FLAT_3B, createRng(7), 'boss');
    let household = createHousehold();
    let clock = createClock(1, 8);
    const spawn = FLAT_3B.spawnPoints[0] ?? { x: 1.4, z: 2.7 };
    let offers = 0;

    for (let i = 0; i < 60 * 20; i += 1) {
      const previous = clock;
      clock = tickClock(clock, STEP_SECONDS);
      const out = stepAgents(state, {
        clock,
        previousClock: previous,
        household,
        obstacles: OBSTACLES,
        apartment: FLAT_3B,
        player: { id: 'local', x: spawn.x, z: spawn.z },
        dtSeconds: STEP_SECONDS,
        dtMinutes: 1,
      });
      state = out.state;
      household = out.household;

      for (const id of greetablesInRange(state.agents, spawn, new Set())) {
        offers += 1;
        expect(state.agents.find((a) => a.id === id)?.goal).not.toBe('sleep');
      }
    }
    // And the walk has to have offered somebody, or the assertion above is
    // checking nothing at all.
    expect(offers).toBeGreaterThan(0);
  });

  it('never offers a roommate who has already been met', () => {
    // The control that matters. An earlier version of this test asserted
    // that a player who never presses the button meets nobody — which was
    // true of the test harness, not of the rule: `met.add` sat inside the
    // `if (press)`. Deleting the whole radius check would have left it
    // passing. This one asks the rule itself a question it can fail.
    const state = createAgents(FLAT_3B, createRng(7), 'boss');
    const spawn = FLAT_3B.spawnPoints[0] ?? { x: 1.4, z: 2.7 };
    const offered = greetablesInRange(state.agents, spawn, new Set());
    expect(offered.length).toBeGreaterThan(0);

    const first = offered[0];
    if (first === undefined) throw new Error('nobody offered at spawn');
    const after = greetablesInRange(state.agents, spawn, new Set([first]));
    expect(after).not.toContain(first);
    expect(after.length).toBe(offered.length - 1);

    const all = greetablesInRange(state.agents, spawn, new Set(offered));
    expect(all).toEqual([]);
  });

  it('will not wake a sleeping roommate to be introduced', () => {
    const asleep = [{ id: 'freeloader' as const, mover: { x: 0, z: 0 }, goal: 'sleep' }];
    const awake = [{ id: 'freeloader' as const, mover: { x: 0, z: 0 }, goal: 'tidy' }];
    expect(greetablesInRange(asleep, { x: 0, z: 0 }, new Set())).toEqual([]);
    expect(greetablesInRange(awake, { x: 0, z: 0 }, new Set())).toEqual(['freeloader']);
  });

  it('offers somebody at spawn, so the first quest is not a hunt', () => {
    // A new player should not have to cross the flat before the button has
    // anything to say. The spawn corner puts a roommate in reach at once.
    const state = createAgents(FLAT_3B, createRng(7), 'boss');
    const spawn = FLAT_3B.spawnPoints[0] ?? { x: 1.4, z: 2.7 };
    expect(greetablesInRange(state.agents, spawn, new Set()).length).toBeGreaterThan(0);
  });
});
