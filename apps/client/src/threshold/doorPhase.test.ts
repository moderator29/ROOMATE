import { expect, it } from 'vitest';
import { THRESHOLD_WAIT } from '@roomate/content';
import { doorPhase, stillAllowed } from './doorPhase.ts';

it('never opens onto a place that is not drawn, however long the wait', () => {
  for (const late of [false, true])
    for (const still of [false, true]) expect(doorPhase(false, late, still)).not.toBe('open');
});

it('is only slow, never stuck, while the place is still arriving', () => {
  expect(doorPhase(false, false, false)).toBe('waiting');
  expect(doorPhase(false, true, false)).toBe('slow');
});

it('offers a way out once nothing has arrived for too long, sooner if a file failed', () => {
  expect(doorPhase(false, true, true)).toBe('stuck');
  expect(stillAllowed(false)).toBe(90_000);
  expect(stillAllowed(true)).toBe(THRESHOLD_WAIT.failedMs);
  expect(stillAllowed(true)).toBeLessThan(stillAllowed(false));
});

it('opens by itself if the place turns up after all', () => {
  expect(doorPhase(true, true, true)).toBe('open');
});
