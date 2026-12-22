import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAT_3B, FLAT_START } from '@roomate/content';
import { createAgents, createRng, type AgentsState } from '@roomate/sim';
import { useProfile } from '../state/profile.ts';
import { createLocalGame } from './localGame.ts';
import { useGameStore } from './store.ts';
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

describe('a new player who has not walked yet', () => {
  /* The flat with its flatmates' own spots on the line, and the clear ones after them. */
  const blocked = {
    ...FLAT_3B,
    spawnPoints: [
      FLAT_START,
      ...[1, 2, 3].map((i) => ({ x: FLAT_START.x + 0.7 * i, z: FLAT_START.z + 0.7 * i })),
      ...FLAT_3B.spawnPoints.slice(1),
    ],
  };
  const still = { ...FLAT_START, speed: 0 };

  /** How many reads of the flat in fifty seconds had somebody in the way of him. */
  function inTheWayFor(seed: string): number {
    const game = createLocalGame({
      spawn: FLAT_START,
      playerId: 'freeloader',
      seed,
      interior: blocked,
    });
    game.start();
    let count = 0;
    for (let i = 0; i < 50 * 15; i += 1) {
      nowMs += 1000 / 15;
      frame?.(nowMs);
      game.onMove(still, 1 / 15);
      const { agents } = useGameStore.getState();
      if (agents.some((one) => inFirstView(FLAT_START, one))) count += 1;
    }
    game.stop();
    return count;
  }
  /* The flat runs on the page's own frames: each is handed on by hand. */
  let frame: FrameRequestCallback | null = null;
  let nowMs = 0;
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    vi.stubGlobal('window', {
      location: { search: '' },
      setTimeout: () => 0,
      clearTimeout: () => undefined,
    });
    vi.stubGlobal('document', {
      hidden: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const seeds = ['one', 'two', 'three', 'four', 'five', 'six'];

  it('is never hidden by a flatmate', () => {
    useProfile.setState({ welcome: { done: [], skipped: false } });
    expect(seeds.map(inTheWayFor)).toEqual(seeds.map(() => 0));
  });

  it('has the flat to walk about in as before once he can walk', () => {
    useProfile.setState({ welcome: { done: ['move'], skipped: false } });
    expect(seeds.map(inTheWayFor).some((count) => count > 0)).toBe(true);
  });
});
