/**
 * The roommates never walk through furniture or walls.
 *
 * Lane 7 asked whether the raccoon "inside the wardrobe" in the founder's
 * photo (docs/refs/founder-bugs/2026-12-14/inside-wardrobe.png) could be an
 * AI roommate walking through it. This lives the whole household through
 * two days, every roommate, at a frame-sized step and at the coarse
 * one-minute step a server tick takes, and checks every one of them at
 * every step: no roommate's circle may sit inside a solid box or leave the
 * flat's outline.
 */
import { describe, expect, it } from 'vitest';
import { CLOCK, FLAT_3B, MOVEMENT } from '@roomate/content';
import { createClock, tickClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import { createRng } from '../core/rng.js';
import { circleHitsBounds } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { createAgents, stepAgents } from './agents.js';

const OBSTACLES = buildObstacles(FLAT_3B);
/** A hair under the collision radius: resting against a face is touching, not inside. */
const INSIDE = MOVEMENT.radius - 0.02;

function liveThrough(stepSeconds: number, simHours: number, seed: number): string[] {
  let state = createAgents(FLAT_3B, createRng(seed));
  let household = createHousehold();
  let clock = createClock(1, 6);
  const faults: string[] = [];
  const steps = Math.round((simHours * CLOCK.secondsPerSimHour) / stepSeconds);
  const dtMinutes = (stepSeconds / CLOCK.secondsPerSimHour) * 60;
  for (let i = 0; i < steps; i += 1) {
    const previous = clock;
    clock = tickClock(clock, stepSeconds);
    const out = stepAgents(state, {
      clock,
      previousClock: previous,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: { id: 'local', x: 2, z: 2.6 },
      dtSeconds: stepSeconds,
      dtMinutes,
    });
    state = out.state;
    household = out.household;
    for (const agent of state.agents) {
      const { x, z } = agent.mover;
      const a = OBSTACLES.arena;
      if (x < a.minX || x > a.maxX || z < a.minZ || z > a.maxZ) {
        faults.push(`${agent.id} left the flat at (${x.toFixed(2)}, ${z.toFixed(2)})`);
      }
      const box = OBSTACLES.boxes.find((b) => circleHitsBounds(x, z, INSIDE, b));
      if (box !== undefined) {
        faults.push(
          `${agent.id} inside a solid box at (${x.toFixed(2)}, ${z.toFixed(2)}) ` +
            `[${box.minX.toFixed(2)}..${box.maxX.toFixed(2)}, ${box.minZ.toFixed(2)}..${box.maxZ.toFixed(2)}]`,
        );
      }
    }
    if (faults.length > 5) break;
  }
  return faults;
}

describe('the roommates and the furniture', () => {
  /* Two sim days at a quarter-minute step is a long walk: about 5 s on a
     loaded machine, so it gets its own time; what it checks is unchanged. */
  it('nobody walks through anything over two days, at a frame-sized step', () => {
    expect(liveThrough(0.25, 48, 7)).toEqual([]);
  }, 30_000);

  it('nor at the one-minute step a server tick takes, with another seed', () => {
    expect(liveThrough(CLOCK.secondsPerSimHour / 60, 48, 31)).toEqual([]);
  });
});
