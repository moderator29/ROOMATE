import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THRESHOLD_WAIT } from '@roomate/content';
import { beginWorld, worldFailed, worldProgress } from '../perf/worldLoad.ts';
import { watchWait } from './doorPhase.ts';

const { slowMs, stuckMs, failedMs } = THRESHOLD_WAIT;

describe('the clock behind a door', () => {
  let phase = '';
  let stop = (): void => undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    beginWorld('files');
    stop = watchWait((now) => {
      phase = now;
    });
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it('says it is slow, then stuck once nothing has arrived for 90 seconds', () => {
    expect(phase).toBe('waiting');
    vi.advanceTimersByTime(slowMs);
    expect(phase).toBe('slow');
    vi.advanceTimersByTime(stuckMs - slowMs - 1);
    expect(phase).toBe('slow');
    vi.advanceTimersByTime(1);
    expect(phase).toBe('stuck');
  });

  it('is never stuck while files keep coming, however long it takes', () => {
    for (let file = 1; file <= 20; file += 1) {
      vi.advanceTimersByTime(stuckMs - 1);
      expect(phase).toBe('slow');
      worldProgress('files', file, 20);
    }
  });

  it('takes the offer back when something arrives after all', () => {
    vi.advanceTimersByTime(stuckMs);
    expect(phase).toBe('stuck');
    worldProgress('files', 1, 9);
    expect(phase).toBe('slow');
  });

  it('offers a way out sooner after a file has failed', () => {
    vi.advanceTimersByTime(slowMs);
    worldFailed();
    vi.advanceTimersByTime(failedMs - 1);
    expect(phase).toBe('slow');
    vi.advanceTimersByTime(1);
    expect(phase).toBe('stuck');
  });

  it('says nothing more once the wait is over', () => {
    stop();
    phase = 'gone';
    vi.advanceTimersByTime(stuckMs * 2);
    worldProgress('files', 1, 9);
    expect(phase).toBe('gone');
  });
});
