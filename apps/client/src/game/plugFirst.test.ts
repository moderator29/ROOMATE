import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { buildObstacles, stepMovement, type MoverState } from '@roomate/sim';

/* The flat with no page: its animation frame is stepped by hand, on our clock. */
let nowMs = 1000;
let frame: ((at: number) => void) | null = null;

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (run: (at: number) => void) => {
    frame = run;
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

it('plugs the television in when he asks for it dark, and then watches it', async () => {
  const { createLocalGame } = await import('./localGame.ts');
  const { useGameStore } = await import('./store.ts');
  const { useProfile } = await import('../state/profile.ts');
  const { worldReady } = await import('../perf/worldLoad.ts');
  worldReady();
  useProfile.setState({ welcome: { done: ['move'], skipped: false } });
  const spawn = { x: 4.8, z: 1.8 };
  const game = createLocalGame({ spawn, playerId: 'boss', seed: 'dark-telly' });
  game.start();
  game.interact('tv', 'watch');
  const obstacles = buildObstacles(FLAT_3B);
  const step = 1 / 20;
  let mover: MoverState = { ...spawn, facing: 0, speed: 0 };
  const did: string[] = [];
  for (let t = 0; t < 60 && !did.includes('tv-watch'); t += step) {
    nowMs += step * 1000;
    frame?.(nowMs);
    mover = stepMovement(mover, game.autoWalk() ?? { x: 0, z: 0, run: false }, step, obstacles);
    game.onMove(mover, step);
    const doing = useGameStore.getState().action?.interactionId;
    if (doing !== undefined && did.at(-1) !== doing) did.push(doing);
  }
  expect(did).toEqual(['tv-plug-in', 'tv-watch']);
  expect(useProfile.getState().welcome.done).toContain('interact');
  game.stop();
});

it('lets it go when he is called off on the way to the plug', async () => {
  const { createLocalGame } = await import('./localGame.ts');
  const { useGameStore } = await import('./store.ts');
  const spawn = { x: 4.8, z: 1.8 };
  const game = createLocalGame({ spawn, playerId: 'boss', seed: 'dark-telly' });
  game.start();
  game.interact('tv', 'watch');
  game.cancelApproach();
  game.interact('socket-tv', 'switch-on');
  const obstacles = buildObstacles(FLAT_3B);
  const step = 1 / 20;
  let mover: MoverState = { ...spawn, facing: 0, speed: 0 };
  const did = new Set<string>();
  for (let t = 0; t < 20; t += step) {
    nowMs += step * 1000;
    frame?.(nowMs);
    mover = stepMovement(mover, game.autoWalk() ?? { x: 0, z: 0, run: false }, step, obstacles);
    game.onMove(mover, step);
    const doing = useGameStore.getState().action?.interactionId;
    if (doing !== undefined) did.add(doing);
  }
  expect([...did]).toEqual(['tv-plug-in']);
  game.stop();
});
