import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { buildObstacles, stepMovement, type MoverState } from '@roomate/sim';

/*
 * The flat as the page runs it, frame by frame, with no page: the loop's
 * animation frame is stepped by hand and the clock on the wall is ours.
 */
let nowMs = 0;
let frame: ((at: number) => void) | null = null;

beforeEach(() => {
  vi.resetModules();
  nowMs = 1000;
  frame = null;
  vi.stubGlobal('requestAnimationFrame', (run: (at: number) => void) => {
    frame = run;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frame = null;
  });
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

const OBSTACLES = buildObstacles(FLAT_3B);
const HALL = { x: 2, z: 2.6 };
const STEP = 1 / 20;

async function play(day: number, hour: number, seed: string) {
  const { createLocalGame } = await import('./localGame.ts');
  const { useGameStore } = await import('./store.ts');
  const { useProfile } = await import('../state/profile.ts');
  useProfile.setState({ welcome: { done: [], skipped: true } });
  const held = useGameStore.getState();
  useGameStore.setState({
    clock: { day, minuteOfDay: hour * 60 },
    needs: { ...held.needs, hunger: 40 },
    household: { ...held.household, cleanliness: 50 },
  });
  const game = createLocalGame({ spawn: HALL, playerId: 'boss', seed });
  game.start();
  let mover: MoverState = { ...HALL, facing: 0, speed: 0 };
  const run = (seconds: number, until: () => boolean = () => false): number => {
    for (let t = 0; t < seconds; t += STEP) {
      if (until()) return t;
      nowMs += STEP * 1000;
      frame?.(nowMs);
      mover = stepMovement(mover, game.autoWalk() ?? { x: 0, z: 0, run: false }, STEP, OBSTACLES);
      game.onMove(mover, STEP);
    }
    return seconds;
  };
  return {
    game,
    run,
    hud: () => useGameStore.getState(),
  };
}

describe('the 3am thief', () => {
  it('is fed by what he took: the meal is on his meter after the flat has gone on', async () => {
    /* Inside the night's window whatever minute the seed drew, before the dice start anything. */
    const flat = await play(2, 3 + 19 / 60, 'a');
    const { useThings } = await import('../state/things.ts');
    const { useLarder } = await import('../screens/larder/larderStore.ts');
    const { useComedy } = await import('../state/comedy.ts');
    const { useShowcase } = await import('../comedy/showcase/useShowcase.ts');
    useLarder.getState().reset();
    useLarder.setState((held) => ({
      ...held,
      meals: [
        {
          id: -1,
          itemId: 'meal-pot-of-plenty-good',
          count: 1,
          place: 'stored',
          acquiredDay: 2,
          paidMinor: 0,
          stacks: false,
        },
      ],
      places: { '-1': 'chiller' },
    }));
    /* The kitchen is rebuilt from the bag whenever the bag moves. */
    useThings.setState((held) => ({ ...held }));
    /* The staged night. */
    flat.run(60, () => useShowcase.getState().run !== null);
    const run = useShowcase.getState().run;
    if (run === null) throw new Error('no scene');
    const choice = run.options.find((option) => option.kind !== 'own-it');
    if (choice === undefined) throw new Error('no way to deny it');
    const before = flat.hud().needs.hunger;
    expect(useComedy.getState().answer(run.runId, choice.kind)).toBe(true);
    flat.run(1);
    expect(useLarder.getState().meals).toHaveLength(0);
    expect(flat.hud().needs.hunger).toBeGreaterThan(before + 15);
  });
});
