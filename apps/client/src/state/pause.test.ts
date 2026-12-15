import { afterEach, describe, expect, it } from 'vitest';
import { holdsSim, usePause } from './pause.ts';

describe('pause', () => {
  afterEach(() => {
    usePause.getState().setPaused(false);
  });

  it('holds the solo sim while paused alone', () => {
    expect(holdsSim(true, 'idle')).toBe(true);
    expect(holdsSim(true, 'failed')).toBe(true);
    expect(holdsSim(true, 'connecting')).toBe(true);
  });

  it('keeps a shared room going: only the local view pauses', () => {
    expect(holdsSim(true, 'connected')).toBe(false);
  });

  it('never holds a sim nobody paused', () => {
    expect(holdsSim(false, 'idle')).toBe(false);
    expect(holdsSim(false, 'connected')).toBe(false);
  });

  it('remembers the flag for the loop to read', () => {
    usePause.getState().setPaused(true);
    expect(usePause.getState().paused).toBe(true);
  });
});
