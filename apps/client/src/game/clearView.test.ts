import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAT_3B, FLAT_START } from '@roomate/content';
import { inTheWayOfTheLens } from '@roomate/sim';
import { worldReady } from '../perf/worldLoad.ts';
import { useProfile } from '../state/profile.ts';
import { createLocalGame } from './localGame.ts';
import { useGameStore } from './store.ts';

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
    worldReady();
    game.start();
    let count = 0;
    for (let i = 0; i < 50 * 15; i += 1) {
      nowMs += 1000 / 15;
      frame?.(nowMs);
      game.onMove(still, 1 / 15);
      const { agents } = useGameStore.getState();
      if (agents.some((one) => inTheWayOfTheLens(FLAT_START, one.rest?.origin ?? one))) count += 1;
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
