import { describe, expect, it } from 'vitest';
import { CLOCK, FLAT_3B } from '@roomate/content';
import { buildObstacles } from '../world/obstacles.js';
import { createClock, tickClock } from '../clock/clock.js';
import { createRng } from '../core/rng.js';
import { createHousehold } from '../economy/household.js';
import { createAgents, stepAgents } from './agents.js';
import { bodyOfAgent, placeIsFree } from './elbowRoom.js';

const TICKS_AN_HOUR = 600;

describe('two bodies, one place', () => {
  it.each([7, 8, 9])('no two roommates use things from inside each other, seed %i', (seed) => {
    const obstacles = buildObstacles(FLAT_3B);
    const dtSeconds = CLOCK.secondsPerSimHour / TICKS_AN_HOUR;
    let state = createAgents(FLAT_3B, createRng(seed));
    let household = createHousehold();
    let clock = createClock(1, 6);
    const inside = new Set<string>();
    for (let i = 0; i < 24 * TICKS_AN_HOUR; i += 1) {
      const previousClock = clock;
      clock = tickClock(clock, dtSeconds);
      const out = stepAgents(state, {
        clock,
        previousClock,
        household,
        obstacles,
        apartment: FLAT_3B,
        player: { id: 'local', x: 6, z: 2 },
        dtSeconds,
        dtMinutes: 60 / TICKS_AN_HOUR,
      });
      state = out.state;
      household = out.household;
      const using = state.agents.filter((agent) => agent.activity === 'using');
      for (const a of using) {
        for (const b of using) {
          if (a.id >= b.id) continue;
          const [p, q] = [bodyOfAgent(a, FLAT_3B), bodyOfAgent(b, FLAT_3B)];
          if (Math.hypot(p.x - q.x, p.z - q.z) < 0.4) {
            inside.add(`${a.id} ${a.targetObjectId ?? ''} / ${b.id} ${b.targetObjectId ?? ''}`);
          }
        }
      }
    }
    expect([...inside]).toEqual([]);
  });

  it('asks for anybody with a body, whatever his id: a player on the server is a session', () => {
    const counter = FLAT_3B.objects.find((o) => o.kind === 'counter');
    if (counter === undefined) throw new Error('no counter in the flat');
    const player = { id: 'session-7f3a', seat: 0, mover: { x: 6, z: 2, facing: 0, speed: 0 } };
    const beside = { id: 'boss', x: 6.1, z: 2 };
    expect(placeIsFree(player, counter, 'stand-use', [beside])).toBe(false);
    /* His own body is never in his way. */
    expect(placeIsFree(player, counter, 'stand-use', [{ ...beside, id: player.id }])).toBe(true);
    expect(placeIsFree(player, counter, 'stand-use', [{ ...beside, x: 7.5 }])).toBe(true);
  });
});
