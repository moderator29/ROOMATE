/**
 * Whole days in every place, and nobody in them ever sits on the floor.
 *
 * Everybody who is sitting or lying is within a few centimetres of a place on
 * a piece of the room's own furniture, at its height, and no place has two.
 * One of the seats is the player's all day, as `localGame` claims it.
 */

import { describe, expect, it } from 'vitest';
import { CLOCK, INTERIORS, type InteriorDef } from '@roomate/content';
import { createClock, tickClock } from '../clock/clock.js';
import { createRng } from '../core/rng.js';
import { createHousehold } from '../economy/household.js';
import { interactSpot } from '../interact/interact.js';
import { restAnchorsFor, restCapacity, restFrame, restPoseFor } from '../interact/rest.js';
import { poseOf } from '../interact/seating.js';
import { buildObstacles } from '../world/obstacles.js';
import { createAgents, stepAgents } from './agents.js';
import { reserveSeat } from './reservations.js';

const TICKS_AN_HOUR = 300;
const NEAR_M = 0.03;

interface Days {
  readonly wrong: readonly string[];
  /** What was done sitting or lying, and on what kind of thing. */
  readonly sat: ReadonlySet<string>;
}

function live(place: InteriorDef, seed: number, hours: number): Days {
  const obstacles = buildObstacles(place);
  const dtSeconds = CLOCK.secondsPerSimHour / TICKS_AN_HOUR;
  const wrong = new Set<string>();
  const sat = new Set<string>();
  let state = createAgents(place, createRng(seed));
  const his = place.objects.find(({ kind }) => kind === 'chair');
  const at = his === undefined ? { x: 1, z: 1 } : interactSpot(his);
  if (his !== undefined) {
    const { reservations } = state;
    state = { ...state, reservations: reserveSeat(reservations, his.id, 0, 'local', 1) };
  }
  let household = createHousehold();
  let clock = createClock(1, 6);
  for (let i = 0; i < hours * TICKS_AN_HOUR; i += 1) {
    const previousClock = clock;
    clock = tickClock(clock, dtSeconds);
    ({ state, household } = stepAgents(state, {
      clock,
      previousClock,
      household,
      obstacles,
      apartment: place,
      player: { id: 'local', ...at },
      dtSeconds,
      dtMinutes: 60 / TICKS_AN_HOUR,
    }));
    const taken = new Set<string>(his === undefined ? [] : [`${his.id} 0`]);
    for (const agent of state.agents) {
      const pose = agent.activity === 'using' ? poseOf(place, agent) : null;
      if (pose === null || restPoseFor(pose.anim) === undefined) continue;
      const who = `${agent.id} ${agent.targetObjectId ?? ''} ${agent.verb ?? ''}`;
      const { frame } = pose;
      const under = place.objects.find(({ id }) => id === agent.seatOn);
      if (frame === null || under === undefined) {
        wrong.add(`${who}: on nothing`);
        continue;
      }
      const near = restAnchorsFor(under, frame.pose).some((anchor) => {
        const { origin } = restFrame(anchor);
        const { x, y, z } = frame.origin;
        return Math.hypot(origin.x - x, origin.y - y, origin.z - z) < NEAR_M;
      });
      if (!near) wrong.add(`${who}: off ${under.id}`);
      const seats =
        restCapacity(under, pose.anim) === 1 && frame.pose === 'lie' ? [0, 1] : [agent.seat];
      for (const seat of seats) {
        const key = `${under.id} ${String(seat)}`;
        if (taken.has(key)) wrong.add(`${who}: ${key} has two`);
        taken.add(key);
      }
      const object = place.objects.find(({ id }) => id === agent.targetObjectId);
      sat.add(`${object?.kind ?? ''} ${agent.verb ?? ''} on ${under.kind}`);
    }
  }
  return { wrong: [...wrong], sat };
}

describe('whole days', () => {
  it.each(Object.entries(INTERIORS))(
    '%s: whoever sits or lies is on a seat or a bed, one to a place',
    (_, place) => {
      expect(live(place, 11, 24).wrong).toEqual([]);
    },
    60_000,
  );

  it('three days at home: they work at the table in its chairs, and use the sofa', () => {
    const home = Object.values(INTERIORS).find(({ name }) => name.includes('3B'));
    if (home === undefined) throw new Error('No flat.');
    const sat = new Set<string>();
    for (const seed of [1, 2, 3]) {
      const days = live(home, seed, 72);
      expect(days.wrong).toEqual([]);
      for (const one of days.sat) sat.add(one);
    }
    expect([...sat]).toContain('table work on chair');
    expect([...sat].some((one) => one.endsWith('on sofa'))).toBe(true);
  }, 120_000);
});
