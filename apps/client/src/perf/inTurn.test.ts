import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { inTurn } from './inTurn.ts';
import { useWorldLoad } from './worldLoad.ts';

let timers = 0;
beforeEach(() => {
  timers = 0;
  const real = globalThis.setTimeout;
  vi.stubGlobal('setTimeout', (work: () => void, ms: number) => {
    timers += 1;
    return real(work, ms);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function* steps(done: number[]): Generator<undefined, void> {
  for (let i = 0; i < 5; i += 1) {
    done.push(i);
    yield;
  }
}

it.each([
  ['files', 0],
  ['ready', 5],
] as const)(
  'does a step to a task, and with the world at "%s" waits on %i timers',
  async (stage, waits) => {
    useWorldLoad.setState({ stage });
    const done: number[] = [];
    const all = inTurn(steps(done));
    expect(done).toEqual([0]);
    await all;
    expect(done).toEqual([0, 1, 2, 3, 4]);
    expect(timers).toBe(waits);
  },
);

it('hands on what goes wrong in a step', async () => {
  function* breaks(): Generator<undefined, void> {
    yield;
    throw new Error('no hips');
  }
  await expect(inTurn(breaks())).rejects.toThrow('no hips');
});
