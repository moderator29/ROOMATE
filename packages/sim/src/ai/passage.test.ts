import { describe, expect, it } from 'vitest';
import {
  CLOCK,
  FLAT_3B,
  ROOMMATES,
  STAGE_ROOM,
  headRoom,
  type CharacterId,
} from '@roomate/content';
import { createClock, tickClock } from '../clock/clock.js';
import { createRng } from '../core/rng.js';
import { createHousehold } from '../economy/household.js';
import { buildObstacles } from '../world/obstacles.js';
import { createAgents, stepAgents, type AgentsState } from './agents.js';
import { routeBetween } from './navigate.js';
import type { Agent } from './types.js';

const OBSTACLES = buildObstacles(FLAT_3B);
const DT = 1 / 30;
/** The corridor between its two walls' faces, metres. */
const CORRIDOR = { from: 5.06, to: 5.94, middle: 5.5 } as const;

/** Where its walls are open. */
const DOORS = [2.3, 6, 8.25, 9, 10.5, 12.9];

const VERB: Readonly<Record<string, Agent['verb']>> = { fridge: 'raid', shower: 'wash' };

/** A roommate already in the corridor on his way to something at the other end. */
function walking(id: CharacterId, x: number, objectId: string, since: number): Agent {
  const [agent] = createAgents(
    FLAT_3B,
    createRng(1),
    undefined,
    ROOMMATES.filter((r) => r.id === id),
  ).agents;
  const object = FLAT_3B.objects.find((o) => o.id === objectId);
  if (agent === undefined || object?.interactAt === undefined)
    throw new Error(`no ${id} or ${objectId}`);
  const at = { x, z: CORRIDOR.middle };
  return {
    ...agent,
    mover: { ...at, facing: 0, speed: 0 },
    activity: 'walking',
    targetObjectId: objectId,
    verb: VERB[object.kind] ?? 'sleep',
    path: routeBetween(FLAT_3B, at, object.interactAt),
    passageMinutes: since,
  };
}

interface Seen {
  /** The two heads' or trunks' deepest overlap, metres. */
  readonly deepest: number;
  /** The furthest a trunk or a head was through a corridor wall, while he walked along it. */
  readonly inWall: number;
  readonly waited: readonly string[];
}

function circles(id: CharacterId, at: { x: number; z: number; facing: number }) {
  const { aheadM, besideM, radiusM } = headRoom(id, 'walk', false);
  const [s, c] = [Math.sin(at.facing), Math.cos(at.facing)];
  return [
    { x: at.x, z: at.z, r: STAGE_ROOM.trunkM },
    { x: at.x + s * aheadM + c * besideM, z: at.z + c * aheadM - s * besideM, r: radiusM },
  ];
}

function play(
  agents: readonly Agent[],
  seconds: number,
  player: (t: number) => { x: number; z: number; facing: number } | null = () => null,
): Seen {
  let state: AgentsState = { ...createAgents(FLAT_3B, createRng(3)), agents };
  let household = createHousehold();
  let clock = createClock(1, 12);
  let [deepest, inWall] = [0, 0];
  const waited = new Set<string>();
  for (let t = 0; t < seconds; t += DT) {
    const previousClock = clock;
    clock = tickClock(clock, DT);
    const me = player(t);
    const out = stepAgents(state, {
      clock,
      previousClock,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: me === null ? null : { id: 'player', x: me.x, z: me.z },
      dtSeconds: DT,
      dtMinutes: (DT / CLOCK.secondsPerSimHour) * 60,
    });
    ({ state, household } = out);
    const bodies = state.agents.map(({ id, mover }) => circles(id, mover));
    if (me !== null) bodies.push(circles('gymbro', me));
    bodies.forEach((a, i) => {
      for (const b of bodies.slice(i + 1))
        for (const p of a)
          for (const q of b)
            deepest = Math.max(deepest, p.r + q.r - Math.hypot(p.x - q.x, p.z - q.z));
    });
    for (const { id, mover, givingWay } of state.agents) {
      if (givingWay !== null) waited.add(id);
      const goesAlong = Math.abs(Math.sin(mover.facing)) > 0.97;
      if (mover.z < CORRIDOR.from || mover.z > CORRIDOR.to || !goesAlong) continue;
      for (const { z, r } of circles(id, mover).filter(
        (c) => !DOORS.some((d) => Math.abs(d - c.x) < 0.5),
      ))
        inWall = Math.max(inWall, CORRIDOR.from - (z - r), z + r - CORRIDOR.to);
    }
  }
  return { deepest, inWall, waited: [...waited] };
}

const EAST = Math.PI / 2;

describe('where two do not fit', () => {
  it('the one who came in second steps out, and nobody is in anybody or a wall', () => {
    const seen = play(
      [walking('freeloader', 3.4, 'fridge', 2), walking('boss', 8.4, 'bed-a', 0)],
      5,
    );
    expect(seen.waited).toEqual(['boss']);
    expect(seen.deepest).toBeLessThan(0.01);
    expect(seen.inWall).toBeLessThan(0.02);
  });

  it('nobody waits in the doorway the other one wants', () => {
    const seen = play([walking('freeloader', 6, 'shower', 2), walking('boss', 10, 'bed-a', 0)], 8);
    expect(seen.waited).toEqual(['boss']);
    expect(seen.deepest).toBeLessThan(0.01);
  });

  it('the household gives way to the player, however long it has been there', () => {
    const seen = play([walking('boss', 8.4, 'bed-a', 9)], 5, (t) => ({
      x: Math.min(11.5, 3 + 2.2 * t),
      z: CORRIDOR.middle,
      facing: EAST,
    }));
    expect(seen.waited).toEqual(['boss']);
    expect(seen.deepest).toBeLessThan(0.01);
  });

  it('nobody is held up all evening by somebody standing there', () => {
    const agent = walking('boss', 8.4, 'bed-a', 0);
    let state: AgentsState = { ...createAgents(FLAT_3B, createRng(3)), agents: [agent] };
    let household = createHousehold();
    let clock = createClock(1, 12);
    let arrived = Infinity;
    for (let t = 0; t < 20 && arrived === Infinity; t += DT) {
      const previousClock = clock;
      clock = tickClock(clock, DT);
      const out = stepAgents(state, {
        clock,
        previousClock,
        household,
        obstacles: OBSTACLES,
        apartment: FLAT_3B,
        player: { id: 'player', x: 7.2, z: CORRIDOR.middle },
        dtSeconds: DT,
        dtMinutes: (DT / CLOCK.secondsPerSimHour) * 60,
      });
      ({ state, household } = out);
      if (state.agents[0]?.activity === 'using') arrived = t;
    }
    expect(arrived).toBeGreaterThan(5);
    expect(arrived).toBeLessThan(15);
  });
});
