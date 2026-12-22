import { describe, expect, it } from 'vitest';
import { CLOCK, FLAT_3B, HOME_UNIT, OUTINGS, ROOMMATES, portalsAt } from '@roomate/content';
import { createClock, tickClock } from '../clock/clock.js';
import { createHousehold } from '../economy/household.js';
import { createRng } from '../core/rng.js';
import { interactSpot } from '../interact/interact.js';
import { buildObstacles } from '../world/obstacles.js';
import { absoluteMinute, createAgents, stepAgents, type AgentsState } from './agents.js';
import { enterFlat, isThroughDoor, sendToDoor, leaveFlat } from './comeAndGo.js';

const DOOR =
  portalsAt(HOME_UNIT).find(({ kind, to }) => kind === 'door' && to !== null)?.objectId ?? '';
const OBSTACLES = buildObstacles(FLAT_3B);

/** Lives a while, a tenth of a sim minute a step, as the flat's own frames roughly do. */
function live(
  from: { state: AgentsState; clock: ReturnType<typeof createClock> },
  minutes: number,
  each: (state: AgentsState) => AgentsState | null = (state) => state,
) {
  let { state, clock } = from;
  let household = createHousehold();
  for (let k = 0; k < minutes * 10; k += 1) {
    const previousClock = clock;
    clock = tickClock(clock, CLOCK.secondsPerSimHour / 600);
    const next = each(state);
    if (next === null) return { state, clock, minutes: k / 10 };
    const out = stepAgents(next, {
      clock,
      previousClock,
      household,
      obstacles: OBSTACLES,
      apartment: FLAT_3B,
      player: null,
      dtSeconds: CLOCK.secondsPerSimHour / 600,
      dtMinutes: 0.1,
    });
    state = out.state;
    household = out.household;
  }
  return { state, clock, minutes };
}

describe('going out by the front door and coming back in', () => {
  it('has a door to go by', () => {
    expect(FLAT_3B.objects.some(({ id }) => id === DOOR)).toBe(true);
  });

  it('gets him through the door from whatever he was at, any hour, in the time allowed', () => {
    for (const hour of [8, 13, 17, 21])
      for (const { id } of ROOMMATES) {
        const start = {
          state: createAgents(FLAT_3B, createRng(hour * 7)),
          clock: createClock(1, hour),
        };
        const busy = live(start, 45);
        const gone = live(busy, 30, (state) => {
          const agent = state.agents.find((one) => one.id === id);
          if (agent !== undefined && isThroughDoor(agent, DOOR, FLAT_3B)) return null;
          return sendToDoor(state, id, DOOR, FLAT_3B);
        });
        expect(gone.minutes, `${id} at ${String(hour)}`).toBeLessThan(OUTINGS.toTheDoor);
      }
  });

  it('takes what he remembers with him and holds no chair while he is out', () => {
    const start = { state: createAgents(FLAT_3B, createRng(3)), clock: createClock(1, 13) };
    const busy = live(start, 60);
    const [first] = busy.state.agents;
    if (first === undefined) throw new Error('nobody lives here');
    const fond = { ...first, relationships: [{ withId: 'local', warmth: 12, trust: 4 }] };
    const known = {
      ...busy.state,
      agents: busy.state.agents.map((one) => (one.id === fond.id ? fond : one)),
    };
    const out = leaveFlat(known, fond.id);
    expect(out.state.agents.map(({ id }) => id)).not.toContain(fond.id);
    expect(Object.values(out.state.reservations)).not.toContain(fond.id);
    if (out.agent === null) throw new Error('he did not go');
    const back = enterFlat(out.state, out.agent, DOOR, FLAT_3B, absoluteMinute(busy.clock));
    const him = back.agents.find(({ id }) => id === fond.id);
    const door = FLAT_3B.objects.find(({ id }) => id === DOOR);
    if (door === undefined) throw new Error('no door');
    expect(him?.relationships).toEqual(fond.relationships);
    expect(him?.mover).toMatchObject({ x: interactSpot(door).x, z: interactSpot(door).z });
    expect(enterFlat(back, out.agent, DOOR, FLAT_3B, 0)).toBe(back);
    /* And he gets on with his day. */
    const later = live({ state: back, clock: busy.clock }, 60);
    const spot = interactSpot(door);
    const moved = later.state.agents.find(({ id }) => id === fond.id)?.mover;
    expect(Math.hypot((moved?.x ?? 0) - spot.x, (moved?.z ?? 0) - spot.z)).toBeGreaterThan(0.5);
  });
});
