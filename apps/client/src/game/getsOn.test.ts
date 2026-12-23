import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FLAT_3B, FLAT_START } from '@roomate/content';
import { createClock, inTheWayOfTheLens } from '@roomate/sim';
import { useWorldLoad, worldReady } from '../perf/worldLoad.ts';
import { createLocalGame } from './localGame.ts';
import { lensBehind } from '../scene/camera/arriveBehind.ts';
import { useGameStore } from './store.ts';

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
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** Four seconds behind the door, then it opens: the household as he first sees it, and the clock. */
function opensOn(seed: string, getsOn: boolean) {
  useGameStore.setState(useGameStore.getInitialState(), true);
  useWorldLoad.setState({ stage: 'files', veilUp: true });
  const game = createLocalGame({ spawn: FLAT_START, playerId: 'boss', seed, getsOn });
  game.start();
  const pass = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i += 1) frame?.((nowMs += 1000 / 30));
  };
  pass(4);
  const { agents, clock } = useGameStore.getState();
  worldReady();
  useWorldLoad.setState({ veilUp: false });
  pass(0.5);
  const after = useGameStore.getState().agents;
  game.stop();
  return { agents, after, clock };
}

const SEEDS = Array.from({ length: 10 }, (_, i) => `gets-on-${String(i)}`);

it('finds the household at something as the door opens, and his own clock where it was', () => {
  const busy = SEEDS.filter((seed) => {
    const { agents, after, clock } = opensOn(seed, true);
    expect(clock).toEqual(createClock());
    const doing = agents.map(({ verb, objectId }) => `${String(verb)} ${String(objectId)}`);
    return (
      agents.every(({ verb }) => verb !== null) &&
      after.every(({ verb, objectId }, i) => `${String(verb)} ${String(objectId)}` === doing[i])
    );
  });
  expect(busy.length).toBeGreaterThanOrEqual(8);
}, 60_000);

it('has nobody on the line from the lens to him', () => {
  const lens = lensBehind(FLAT_START);
  for (const seed of SEEDS)
    for (const one of opensOn(seed, true).agents)
      expect(inTheWayOfTheLens(FLAT_START, one.rest?.origin ?? one, lens)).toBe(false);
}, 60_000);

it('used to find them standing where they were put', () => {
  const { agents } = opensOn('gets-on-0', false);
  expect(agents.every(({ verb }) => verb === null)).toBe(true);
  expect(FLAT_3B.spawnPoints).toContainEqual({ x: agents[0]?.x, z: agents[0]?.z });
});
