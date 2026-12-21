import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChunkLoadError, loadChunk } from './loadChunk.ts';

describe('loading a piece of the game', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks again after a dropped connection', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('dropped')).mockResolvedValue('here');
    const got = loadChunk(load);
    await vi.runAllTimersAsync();
    await expect(got).resolves.toBe('here');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('gives up after three tries, and says it was the connection', async () => {
    const load = vi.fn().mockRejectedValue(new Error('gone'));
    const got = expect(loadChunk(load)).rejects.toBeInstanceOf(ChunkLoadError);
    await vi.runAllTimersAsync();
    await got;
    expect(load).toHaveBeenCalledTimes(3);
  });
});
