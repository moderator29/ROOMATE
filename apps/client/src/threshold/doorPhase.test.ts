import { expect, it } from 'vitest';
import { THRESHOLD_WAIT } from '@roomate/content';
import { doorPhase } from './doorPhase.ts';

it('never opens onto a place that is not drawn, however long the wait', () => {
  for (const ms of [0, 14_999, 25_000, 45_000, 140_000, 3_600_000])
    expect(doorPhase(false, ms)).not.toBe('open');
});

it('says it is slow, then offers a way out', () => {
  expect(doorPhase(false, 0)).toBe('waiting');
  expect(doorPhase(false, THRESHOLD_WAIT.slowMs)).toBe('slow');
  expect(doorPhase(false, THRESHOLD_WAIT.stuckMs)).toBe('stuck');
});

it('opens by itself if the place turns up after all', () => {
  expect(doorPhase(true, 140_000)).toBe('open');
});
