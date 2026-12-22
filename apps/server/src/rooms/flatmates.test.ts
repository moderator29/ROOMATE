/**
 * The flatmates a room runs, with the clock passed in: who is in the cast,
 * what is sent and when, that a player's seat is left alone, that a staged
 * flatmate stands still, and what a step costs.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, ROOMMATES, type CharacterId } from '@roomate/content';
import { NET } from '@roomate/shared';
import { buildObstacles, flatCast, seatSlot, simMinutesFor, type SimClock } from '@roomate/sim';
import {
  FLATMATE_STEP_SECONDS,
  flatmateBodies,
  flatmateSeats,
  openCast,
  recast,
  roomCast,
  stepCast,
  warmFlatmates,
  type CastStepInput,
  type FlatCast,
} from './flatmates.js';

const MORNING: SimClock = { day: 1, minuteOfDay: 7 * 60 };
const OBSTACLES = buildObstacles(FLAT_3B);

function later(clock: SimClock): SimClock {
  const minute = clock.minuteOfDay + simMinutesFor(FLATMATE_STEP_SECONDS);
  return minute >= 1440
    ? { day: clock.day + 1, minuteOfDay: minute - 1440 }
    : { day: clock.day, minuteOfDay: minute };
}

function step(cast: FlatCast, extra: Partial<CastStepInput> = {}): ReturnType<typeof stepCast> {
  return stepCast(cast, {
    now: later(cast.clock),
    held: {},
    player: null,
    staged: [],
    household: null,
    obstacles: OBSTACLES,
    interior: FLAT_3B,
    ...extra,
  });
}

function run(cast: FlatCast, steps: number, extra: Partial<CastStepInput> = {}): FlatCast {
  let next = cast;
  for (let i = 0; i < steps; i += 1) next = step(next, extra).cast;
  return next;
}

/** Steps in one sim hour. */
const HOUR = Math.round(60 / simMinutesFor(FLATMATE_STEP_SECONDS));

describe('who the room simulates', () => {
  it('is the sim’s own cast for one player, whoever they play', () => {
    for (const seed of [1, 7, 99, 12345]) {
      for (const def of ROOMMATES) {
        expect(roomCast(FLAT_3B.sleeps, seed, [def.id], 1).map((mate) => mate.id)).toEqual(
          flatCast(FLAT_3B.sleeps, seed, def.id).map((mate) => mate.id),
        );
      }
      const outsider = 'gymbro' as CharacterId;
      if (!ROOMMATES.some((def) => def.id === outsider)) {
        expect(roomCast(FLAT_3B.sleeps, seed, [], 1).map((mate) => mate.id)).toEqual(
          flatCast(FLAT_3B.sleeps, seed, outsider).map((mate) => mate.id),
        );
      }
    }
  });

  it('never runs a flatmate a present player is playing', () => {
    const played = ROOMMATES.slice(0, 2).map((def) => def.id);
    const cast = roomCast(FLAT_3B.sleeps, 7, played, 2);
    expect(cast.some((def) => played.includes(def.id))).toBe(false);
    expect(cast.length).toBe(Math.min(ROOMMATES.length - 2, FLAT_3B.sleeps - 2));
  });

  it('makes way for players from outside, one bed each, and is the same list for the same seed', () => {
    for (let players = 0; players <= FLAT_3B.sleeps + 2; players += 1) {
      const cast = roomCast(FLAT_3B.sleeps, 7, [], players);
      expect(cast.length).toBe(Math.max(0, Math.min(ROOMMATES.length, FLAT_3B.sleeps - players)));
      expect(roomCast(FLAT_3B.sleeps, 7, [], players)).toEqual(cast);
    }
  });

  it('sends a flatmate out when a player arrives as them, and brings them back when the player goes', () => {
    const everyone = run(openCast(FLAT_3B, 7, MORNING), HOUR);
    const first = ROOMMATES[0];
    if (first === undefined) throw new Error('no flatmates');
    const without = recast(FLAT_3B, everyone, 7, [first.id], 1);
    expect(without.agents.agents.some((agent) => agent.id === first.id)).toBe(false);
    expect(Object.keys(without.views)).not.toContain(first.id);
    // Nothing they held is still held.
    expect(Object.values(without.agents.reservations)).not.toContain(first.id);
    // Everybody else is exactly as they were.
    for (const agent of without.agents.agents) {
      expect(agent).toBe(everyone.agents.agents.find((other) => other.id === agent.id));
    }
    const back = recast(FLAT_3B, without, 7, [], 0);
    expect(back.agents.agents.map((agent) => agent.id).sort()).toEqual(
      everyone.agents.agents.map((agent) => agent.id).sort(),
    );
    expect(recast(FLAT_3B, back, 7, [], 0)).toBe(back);
  });
});

describe('what is sent', () => {
  it('is the same for the same seed, step for step', () => {
    let a = openCast(FLAT_3B, 42, MORNING);
    let b = openCast(FLAT_3B, 42, MORNING);
    for (let i = 0; i < HOUR * 3; i += 1) {
      a = step(a).cast;
      b = step(b).cast;
      expect(a.views).toEqual(b.views);
    }
    const other = run(openCast(FLAT_3B, 43, MORNING), HOUR * 3);
    expect(other.views).not.toEqual(a.views);
  });

  it('changes only when a leg begins, a thing is taken up or put down: not on every step', () => {
    let cast = openCast(FLAT_3B, 7, MORNING);
    let changes = 0;
    const steps = HOUR * 6;
    for (let i = 0; i < steps; i += 1) {
      const next = step(cast);
      changes += next.changed.length;
      for (const id of Object.keys(next.cast.views)) {
        if (!next.changed.includes(id)) expect(next.cast.views[id]).toBe(cast.views[id]);
      }
      cast = next.cast;
    }
    expect(changes).toBeGreaterThan(0);
    // A view per flatmate per step would be steps x cast; legs and rests are a small part of that.
    expect(changes).toBeLessThan((steps * cast.agents.agents.length) / 10);
  });

  it('says where a walk leads and what a rest is on, never a position mid-stride', () => {
    let cast = openCast(FLAT_3B, 7, MORNING);
    let sawWalk = false;
    let sawUse = false;
    for (let i = 0; i < HOUR * 6; i += 1) {
      const next = step(cast);
      for (const id of next.changed) {
        const view = next.cast.views[id];
        if (view === undefined) continue;
        if (view.activity === 'walking') {
          sawWalk = true;
          expect(view.walking).toBe(true);
          expect(Math.hypot(view.toX - view.atX, view.toZ - view.atZ)).toBeGreaterThan(0);
        }
        if (view.activity === 'using') {
          sawUse = true;
          expect(view.walking).toBe(false);
          expect(view.objectId).not.toBe('');
          expect(view.verb).not.toBe('');
          expect(FLAT_3B.objects.some((object) => object.id === view.objectId)).toBe(true);
        }
      }
      cast = next.cast;
    }
    expect(sawWalk).toBe(true);
    expect(sawUse).toBe(true);
  });
});

describe('one list of who has what', () => {
  it('never lets a flatmate take a seat a player holds, all day', () => {
    // A player on every seat of every sofa and chair, from the start.
    const held: Record<string, string> = {};
    for (const object of FLAT_3B.objects) {
      if (object.kind === 'sofa') {
        held[seatSlot(object.id, 0, 2)] = 'player-one';
        held[seatSlot(object.id, 1, 2)] = 'player-one';
      } else if (object.kind === 'chair' || object.kind === 'armchair') {
        held[object.id] = 'player-one';
      }
    }
    expect(Object.keys(held).length).toBeGreaterThan(2);
    let cast = openCast(FLAT_3B, 7, MORNING);
    for (let i = 0; i < HOUR * 18; i += 1) {
      cast = step(cast, { held }).cast;
      for (const seat of flatmateSeats(cast)) expect(held[seat.slot]).toBeUndefined();
    }
    // The players' holds are the room's to keep: none is left in the cast's own list.
    expect(Object.values(cast.agents.reservations)).not.toContain('player-one');
  });

  it('names each flatmate’s seat by slot, object and seat, and puts a using body on its thing', () => {
    let cast = openCast(FLAT_3B, 7, MORNING);
    for (let i = 0; i < HOUR * 6 && flatmateSeats(cast).length === 0; i += 1)
      cast = step(cast).cast;
    const seats = flatmateSeats(cast);
    expect(seats.length).toBeGreaterThan(0);
    for (const seat of seats) {
      expect(FLAT_3B.objects.some((object) => object.id === seat.objectId)).toBe(true);
      expect(cast.agents.agents.some((agent) => agent.id === seat.by)).toBe(true);
    }
    expect(flatmateBodies(cast, FLAT_3B)).toHaveLength(cast.agents.agents.length);
  });
});

describe('a second player in the flat', () => {
  it('does not break the flatmates: their needs stay real and they go on living, all day', () => {
    // The agents are shown one player. A second is there all the same: holding a chair, standing about.
    const held = { 'chair-1': 'second-player' };
    const first = { id: 'first-player', x: 4.2, z: 3.1 };
    let cast = openCast(FLAT_3B, 7, MORNING);
    let moves = 0;
    for (let i = 0; i < HOUR * 24; i += 1) {
      const next = step(cast, { held, player: first });
      moves += next.changed.length;
      cast = next.cast;
      if (i % 50 !== 0) continue;
      for (const agent of cast.agents.agents) {
        for (const value of Object.values(agent.needs)) {
          expect(Number.isFinite(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(100);
        }
        expect(Number.isFinite(agent.mover.x) && Number.isFinite(agent.mover.z)).toBe(true);
      }
    }
    expect(moves).toBeGreaterThan(50);
    // Nobody took the second player's chair.
    expect(flatmateSeats(cast).some((seat) => seat.slot === 'chair-1')).toBe(false);
    // And the day went no worse for anybody than the same day with the first player alone.
    const alone = run(openCast(FLAT_3B, 7, MORNING), HOUR * 24, { player: first });
    const lowest = (of: FlatCast): number =>
      Math.min(...of.agents.agents.flatMap((agent) => Object.values(agent.needs)));
    const spent = (of: FlatCast): number =>
      of.agents.agents.reduce(
        (sum, agent) => sum + Object.values(agent.needs).filter((value) => value <= 0).length,
        0,
      );
    expect(spent(cast)).toBeLessThanOrEqual(spent(alone));
    expect(lowest(cast)).toBeGreaterThanOrEqual(Math.min(lowest(alone), 1) - 1);
  });
});

describe('a flatmate a bit is directing', () => {
  it('is not stepped, keeps what it holds, and carries on when let go', () => {
    const before = run(openCast(FLAT_3B, 7, MORNING), HOUR);
    const staged = before.agents.agents[0];
    if (staged === undefined) throw new Error('no flatmates');
    const during = run(before, HOUR, { staged: [staged.id] });
    expect(during.agents.agents.find((agent) => agent.id === staged.id)).toBe(staged);
    // The view says so once, and then does not change while the bit has them.
    const was = before.views[staged.id];
    expect(during.views[staged.id]).toMatchObject({
      id: staged.id,
      activity: was?.activity,
      objectId: was?.objectId,
      seat: was?.seat,
      staged: true,
    });
    expect(run(during, 5, { staged: [staged.id] }).views[staged.id]).toBe(during.views[staged.id]);
    expect(during.agents.agents.map((agent) => agent.id)).toEqual(
      before.agents.agents.map((agent) => agent.id),
    );
    const after = run(during, HOUR * 4);
    expect(after.views[staged.id]?.staged).toBe(false);
    expect(after.agents.agents.find((agent) => agent.id === staged.id)).not.toBe(staged);
  });
});

describe('the flat the flatmates live in', () => {
  it('is the room’s household when the room keeps one, and their own when it does not', () => {
    const own = run(openCast(FLAT_3B, 7, MORNING), HOUR * 12);
    expect(own.household).not.toBe(openCast(FLAT_3B, 7, MORNING).household);
    const given = { ...own.household, balance: 123_456 };
    const kept = step(own, { household: given });
    expect(kept.household.balance).toBe(123_456);
    // The cast's own copy is left alone while the room's is in use.
    expect(kept.cast.household).toBe(own.household);
  });
});

describe('what a step costs', () => {
  it('stays well inside one tick of the room, every step of a simulated day, once warm', () => {
    warmFlatmates(FLAT_3B);
    let cast = openCast(FLAT_3B, 7, MORNING);
    let worstMs = 0;
    let totalMs = 0;
    const steps = HOUR * 24;
    for (let i = 0; i < steps; i += 1) {
      // Processor time, not wall time: another lane's job on this machine is not this code's cost.
      const began = process.cpuUsage();
      cast = step(cast).cast;
      const used = process.cpuUsage(began);
      const ms = (used.user + used.system) / 1000;
      worstMs = Math.max(worstMs, ms);
      totalMs += ms;
    }
    // Measured on the build machine: mean 0.04 ms, worst 3 to 10 ms. The bound is a third of a tick.
    expect(worstMs).toBeLessThan(1000 / NET.tickHz / 3);
    expect(totalMs / steps).toBeLessThan(1);
  }, 60_000);
});
