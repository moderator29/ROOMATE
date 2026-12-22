import { describe, expect, it } from 'vitest';
import { FLAT_3B, FLAT_START } from '@roomate/content';
import { createAgents, createRng, type AgentsState } from '@roomate/sim';
import { clearFirstView, inFirstView, keepFirstView } from './firstView.ts';

/** The three of them stood in a row between him and the lens. */
function inTheWay(): AgentsState {
  const state = createAgents(FLAT_3B, createRng(1), 'boss');
  return {
    ...state,
    agents: state.agents.map((agent, i) => ({
      ...agent,
      mover: { ...agent.mover, x: FLAT_START.x + 0.7 * (i + 1), z: FLAT_START.z + 0.7 * (i + 1) },
    })),
  };
}

describe('the first view of him', () => {
  it('is clear with the flat as it is laid out', () => {
    for (const spot of FLAT_3B.spawnPoints.slice(1)) {
      expect(inFirstView(FLAT_START, spot)).toBe(false);
    }
  });

  it('moves everybody who stands in it, each to a spot of their own', () => {
    const before = inTheWay();
    expect(before.agents.every((one) => inFirstView(FLAT_START, one.mover))).toBe(true);
    const { agents } = clearFirstView(before, FLAT_START, FLAT_3B.spawnPoints);
    expect(agents.some((one) => inFirstView(FLAT_START, one.mover))).toBe(false);
    const spots = new Set(agents.map((one) => `${String(one.mover.x)},${String(one.mover.z)}`));
    expect(spots.size).toBe(agents.length);
  });

  it('stops a walker at its edge, and lets one who is in it walk out', () => {
    const blocked = inTheWay();
    const clear = clearFirstView(blocked, FLAT_START, FLAT_3B.spawnPoints);
    const held = keepFirstView(clear, blocked, FLAT_START);
    held.agents.forEach((agent, i) => {
      expect(agent.mover).toEqual({ ...clear.agents[i]?.mover, speed: 0 });
    });
    expect(keepFirstView(blocked, clear, FLAT_START)).toEqual(clear);
  });
});
