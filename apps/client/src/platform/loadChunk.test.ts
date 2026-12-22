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
    const load = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Importing a module script failed.'))
      .mockResolvedValue('here');
    const got = loadChunk(load);
    await vi.runAllTimersAsync();
    await expect(got).resolves.toBe('here');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('gives up after three tries, and says it was the connection', async () => {
    const load = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch dynamically imported module: /a.js'));
    const got = expect(loadChunk(load)).rejects.toBeInstanceOf(ChunkLoadError);
    await vi.runAllTimersAsync();
    await got;
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('does not blame the connection for a file that arrived broken', async () => {
    const broken = new TypeError("Cannot read properties of undefined (reading 'find')");
    const load = vi.fn().mockRejectedValue(broken);
    await expect(loadChunk(load)).rejects.toBe(broken);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
