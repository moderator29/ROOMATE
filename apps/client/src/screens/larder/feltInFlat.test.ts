import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { createNeeds } from '@roomate/sim';
import { createLocalGame } from '../../game/localGame.ts';
import { useGameStore } from '../../game/store.ts';
import { useThings } from '../../state/things.ts';
import { useLarder } from './larderStore.ts';
import { feltInFlat } from './feltInFlat.ts';

/* The flat's loop, stepped by hand. */
let frame: ((at: number) => void) | null = null;
let nowMs = 1000;

beforeEach(() => {
  frame = null;
  vi.stubGlobal('requestAnimationFrame', (run: (at: number) => void) => {
    frame = run;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('window', { location: { search: '' } });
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

function run(seconds: number): void {
  for (let t = 0; t < seconds; t += 0.05) {
    nowMs += 50;
    frame?.(nowMs);
  }
}

describe('a meal eaten at the cooker', () => {
  it('still feeds him once the flat runs on', () => {
    useLarder.getState().reset();
    const meal = 'meal-pot-of-plenty-good';
    useLarder.setState((s) => ({
      ...s,
      meals: [
        {
          id: -1,
          itemId: meal,
          count: 2,
          place: 'stored',
          acquiredDay: 2,
          paidMinor: 0,
          stacks: false,
        },
      ],
      places: { '-1': 'chiller' },
    }));
    /* The kitchen is rebuilt from the bag whenever the bag moves. */
    useThings.setState((s) => ({ ...s }));
    useGameStore.setState({
      clock: { day: 2, minuteOfDay: 600 },
      needs: { ...createNeeds(), hunger: 30 },
    });
    const game = createLocalGame({ spawn: { x: 2, z: 2.6 }, interior: FLAT_3B, seed: 'fed' });
    game.start();
    run(1);
    const hungry = useGameStore.getState().needs.hunger;
    const ate = feltInFlat(game, () => useLarder.getState().eatLine(-1, 2));
    expect(ate).toMatchObject({ ok: true });
    const fed = useGameStore.getState().needs.hunger;
    expect(fed - hungry).toBeGreaterThan(25);
    run(2);
    expect(useGameStore.getState().needs.hunger).toBeGreaterThan(fed - 1);
    game.stop();
  });
});
