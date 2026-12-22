import { describe, expect, it } from 'vitest';
import { CAMERA, FLAT_3B } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createAgents, type AgentsState } from './agents.js';
import { clearTheView, inTheWayOfTheLens } from './clearView.js';
import type { Agent } from './types.js';

const SPOTS = FLAT_3B.spawnPoints;
const [PLAYER = { x: 0, z: 0 }] = SPOTS;
const YAW = (CAMERA.yaw * Math.PI) / 180;
/** A point between the player and the lens. */
const between = (metres: number) => ({
  x: PLAYER.x + Math.sin(YAW) * metres,
  z: PLAYER.z + Math.cos(YAW) * metres,
});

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
    expect(inTheWayOfTheLens(PLAYER, between(1.5))).toBe(true);
    expect(inTheWayOfTheLens(PLAYER, between(-1.5))).toBe(false);
    expect(inTheWayOfTheLens(PLAYER, between(7))).toBe(false);
    for (const spot of SPOTS.slice(1)) expect(inTheWayOfTheLens(PLAYER, spot)).toBe(false);
  });

  it('puts every one of them somewhere else, apart, with nothing still booked', () => {
    const crowded = household((agent, i) => at(agent, 1 + i * 0.7));
    const cleared = clearTheView(crowded, PLAYER, SPOTS);
    for (const agent of cleared.agents) {
      expect(inTheWayOfTheLens(PLAYER, agent.mover), agent.id).toBe(false);
      expect(agent).toMatchObject({ activity: 'idle', targetObjectId: null, path: [] });
    }
    const places = cleared.agents.map(({ mover }) => `${String(mover.x)},${String(mover.z)}`);
    expect(new Set(places).size).toBe(places.length);
    expect(cleared.reservations).toEqual({});
  });

  it('leaves alone whoever is not in the way, and whoever is busy with something', () => {
    const calm = household(() => ({}));
    expect(clearTheView(calm, PLAYER, SPOTS)).toBe(calm);
    const seated = household((agent, i) => (i === 0 ? { ...at(agent, 1), activity: 'using' } : {}));
    expect(clearTheView(seated, PLAYER, SPOTS)).toBe(seated);
  });
});
