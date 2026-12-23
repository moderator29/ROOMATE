import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHARACTERS, FLAT_3B, FLAT_START } from '@roomate/content';
import { inTheWayOfTheLens } from '@roomate/sim';
import { useWorldLoad, worldReady } from '../perf/worldLoad.ts';
import { useProfile } from '../state/profile.ts';
import { lensBehind } from '../scene/camera/arriveBehind.ts';
import { createLocalGame } from './localGame.ts';
import { useGameStore } from './store.ts';

describe('a new player who has not walked yet', () => {
  /* The flat with its flatmates' own spots on the line, and the clear ones after them. */
  const blocked = {
    ...FLAT_3B,
    spawnPoints: [
      FLAT_START,
      ...[1, 2, 3].map((i) => ({ x: FLAT_START.x - 0.7 * i, z: FLAT_START.z })),
      ...FLAT_3B.spawnPoints.slice(1),
    ],
  };
  const PER_SECOND = 10;
  const LENS = lensBehind(FLAT_START);
  const still = { ...FLAT_START, speed: 0 };

  /** How many frames had somebody in the way of him: up to twelve seconds behind the door, then half a minute. */
  function inTheWayFor(start: number): number {
    /* A new life each time: a flat goes on from the clock the last one stopped at. */
    useGameStore.setState(useGameStore.getInitialState(), true);
    const game = createLocalGame({
      spawn: FLAT_START,
      playerId: CHARACTERS[start % CHARACTERS.length]?.id ?? 'freeloader',
      seed: `start-${String(start)}`,
      interior: start % 2 === 0 ? blocked : FLAT_3B,
    });
    useWorldLoad.setState({ stage: 'files' });
    game.start();
    const door = start % 13;
    let count = 0;
    for (let i = 0; i < (door + 30) * PER_SECOND; i += 1) {
      if (i === door * PER_SECOND) worldReady();
      nowMs += 1000 / PER_SECOND;
      frame?.(nowMs);
      game.onMove(still, 1 / PER_SECOND);
      const { agents } = useGameStore.getState();
      if (agents.some((one) => inTheWayOfTheLens(FLAT_START, one.rest?.origin ?? one, LENS)))
        count += 1;
    }
    game.stop();
    const { agents } = useGameStore.getState();
    places.add(agents.map(whereabouts).join(' '));
    everybody.push(...agents.map(({ verb }) => verb !== null));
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

  /** Where the flat had got to at the end of each start. */
  const places = new Set<string>();
  /** And whether each of them was at something by then. */
  const everybody: boolean[] = [];
  const whereabouts = ({ x, z }: { x: number; z: number }): string =>
    `${x.toFixed(1)},${z.toFixed(1)}`;
  const starts = Array.from({ length: 200 }, (_, i) => i);

  /* Two hours of the flat's life in all: twenty starts at a time, so that no one check is a long one. */
  const AT_A_TIME = 20;
  const batches = starts.filter((start) => start % AT_A_TIME === 0);

  it.each(batches)(
    'is never hidden by a flatmate, in the twenty starts from %i',
    (first) => {
      useProfile.setState({ welcome: { done: [], skipped: false } });
      const these = starts.slice(first, first + AT_A_TIME);
      expect(these.filter((start) => inTheWayFor(start) > 0)).toEqual([]);
    },
    30_000,
  );

  it('was in a flat that lived meanwhile, not one standing still', () => {
    /*
     * They are at their jobs before the door opens, each on the spot the job is
     * done at, so they make few patterns: that nearly all are at one is the life.
     */
    expect(everybody.filter(Boolean).length / everybody.length).toBeGreaterThan(0.85);
    expect(places.size).toBeGreaterThan(8);
  });

  it('has the flat to walk about in as before once he can walk', () => {
    useProfile.setState({ welcome: { done: ['move'], skipped: false } });
    expect(starts.slice(0, 20).some((start) => inTheWayFor(start) > 0)).toBe(true);
  }, 30_000);
});
