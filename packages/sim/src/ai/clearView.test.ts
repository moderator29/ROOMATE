import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createAgents, type AgentsState } from './agents.js';
import { clearTheView, firstLens, inTheWayOfTheLens, keepTheView } from './clearView.js';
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
      expect(keepTheView(calm, next, PLAYER, LENS, inTheSeat).agents).toEqual(calm.agents);
      expect(keepTheView(next, calm, PLAYER, LENS, inTheSeat).agents).toEqual(calm.agents);
    }
  });
});
