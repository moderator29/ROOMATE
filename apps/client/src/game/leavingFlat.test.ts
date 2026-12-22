import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { createHousehold, createNeeds } from '@roomate/sim';
import { createLocalGame } from './localGame.ts';
import { useGameStore } from './store.ts';
import type { GameApi } from './types.ts';

/* The flat's loop, stepped by hand: every game that is running gets each frame. */
const FRAME_MS = 16;
const waiting = new Map<number, (at: number) => void>();
let nowMs = 1000;
let nextFrame = 1;

function run(frames: number): void {
  for (let i = 0; i < frames; i += 1) {
    nowMs += FRAME_MS;
    const due = [...waiting.values()];
    waiting.clear();
    for (const step of due) step(nowMs);
  }
}

beforeEach(() => {
  waiting.clear();
  vi.stubGlobal('requestAnimationFrame', (step: (at: number) => void) => {
    nextFrame += 1;
    waiting.set(nextFrame, step);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (frame: number) => {
    waiting.delete(frame);
  });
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

const AT_FRIDGE = { x: 8.55, z: 1.35 };
const flat = (): GameApi =>
  createLocalGame({ spawn: AT_FRIDGE, interior: FLAT_3B, seed: 'leaving' });
const hunger = (): number => useGameStore.getState().needs.hunger;

/** Fuller than this and he has eaten, even on a day he drops half of it: he starts at 40. */
const EATEN = 42;

/** Hungry, at the fridge, with a snack just begun. */
function eating(): GameApi {
  useGameStore.setState({
    clock: { day: 2, minuteOfDay: 600 },
    needs: { ...createNeeds(), hunger: 40 },
    household: createHousehold(),
  });
  const game = flat();
  game.start();
  run(3);
  /* A roommate's opening bit holds the clock while it is read: sit it out. */
  nowMs += 60_000;
  run(8);
  game.interact('fridge', 'eat');
  return game;
}

/** Leaves so many frames into the snack and comes back: how fed he looked, and is. */
function leaveAfter(frames: number): { readonly shown: number; readonly back: number } {
  const game = eating();
  run(frames);
  const shown = hunger();
  game.stop();
  const again = flat();
  again.start();
  run(20);
  const back = hunger();
  again.stop();
  return { shown, back };
}

describe('leaving the flat', () => {
  it('keeps what was finished in the last moment before he left', () => {
    /* The frame the store first shows the snack eaten; the game knew up to a push before. */
    const watched = eating();
    let first = 0;
    while (hunger() < EATEN && first < 2000) {
      run(1);
      first += 1;
    }
    watched.stop();
    expect(first).toBeLessThan(2000);

    const left = Array.from({ length: 12 }, (_, i) => leaveAfter(first - i));
    const justEaten = left.filter(({ shown, back }) => shown < EATEN && back > EATEN);
    expect(justEaten.length, 'eaten, and then it had never happened').toBeGreaterThan(0);
  });
});

describe('another screen over the flat', () => {
  it('comes back to the hour and the hunger that screen left', () => {
    const game = eating();
    run(2);
    game.stop();
    const { needs } = useGameStore.getState();
    useGameStore.setState({
      clock: { day: 2, minuteOfDay: 700 },
      needs: { ...needs, hunger: 21 },
    });
    game.catchUp();
    game.start();
    expect(useGameStore.getState().clock.minuteOfDay).toBeCloseTo(700, 0);
    expect(hunger()).toBeCloseTo(21, 0);
    game.stop();
  });

  it('does not live the day while the screen is up', () => {
    const game = eating();
    game.stop();
    const { minuteOfDay } = useGameStore.getState().clock;
    run(200);
    expect(useGameStore.getState().clock.minuteOfDay).toBe(minuteOfDay);
  });
});
