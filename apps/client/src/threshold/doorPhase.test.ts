import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THRESHOLD_WAIT } from '@roomate/content';
import {
  beginWorld,
  worldFailed,
  worldLost,
  worldMoved,
  worldProgress,
} from '../perf/worldLoad.ts';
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

  it('is never stuck while shaders are built, textures sent or batches drawn', () => {
    worldProgress('files', 9, 9);
    for (const what of ['shaders', 'textures', 'first use'] as const)
      for (let done = 1; done <= 10; done += 1) {
        vi.advanceTimersByTime(stuckMs - 1);
        expect(phase).toBe('slow');
        if (what === 'shaders') worldProgress(what, done, 254);
        else worldMoved(what, done);
      }
  });

  it('is stuck when the building itself stops, though the same counts are said over and over', () => {
    worldProgress('shaders', 40, 254);
    for (let ms = 0; ms <= stuckMs; ms += 100) {
      vi.advanceTimersByTime(100);
      worldProgress('shaders', 40, 254);
      worldMoved('first use', 3);
    }
    expect(phase).toBe('stuck');
  });

  it('takes a page the driver held still for two minutes as one tick', () => {
    vi.advanceTimersByTime(slowMs);
    vi.setSystemTime(Date.now() + 120_000);
    vi.advanceTimersToNextTimer();
    expect(phase).toBe('slow');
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

  it('offers a way out at once when the place itself is lost, and goes on offering it', () => {
    worldLost();
    expect(phase).toBe('stuck');
    vi.advanceTimersByTime(slowMs);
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
