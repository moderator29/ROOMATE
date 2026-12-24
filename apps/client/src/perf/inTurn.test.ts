import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { inTurn } from './inTurn.ts';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('lets a frame in after a few milliseconds, and takes a longer turn where frames are slow', () => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  let did = 0;
  void inTurn(
    (function* () {
      for (;;) {
        did += 1;
        now += 1;
        yield undefined;
      }
    })(),
  );
  expect(did).toBe(4);
  now += 100;
  vi.runOnlyPendingTimers();
  expect(did).toBe(4 + 25);
  now += 1_000;
  vi.runOnlyPendingTimers();
  expect(did).toBe(4 + 25 + 40);
});

it('says when it is done, and when it failed', async () => {
  const good = inTurn(
    (function* () {
      yield undefined;
    })(),
  );
  await vi.runAllTimersAsync();
  await expect(good).resolves.toBeUndefined();
  const bad = inTurn(
    (function* () {
      yield undefined;
      throw new Error('no such pose');
    })(),
  );
  const said = expect(bad).rejects.toThrow('no such pose');
  await vi.runAllTimersAsync();
  await said;
});
