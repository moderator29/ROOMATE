/**
 * What a player is told when the server will not open a flat.
 *
 * Each status reaches a different person with a different problem, and the
 * only thing any of them sees is this sentence. The one that made this file
 * necessary is 403: it fell through to the generic "check your connection",
 * so a server deployed with the wrong allowed addresses blamed every
 * player's wifi and offered them a Retry that could never work.
 */

import { describe, expect, it } from 'vitest';
import { HouseRefused, houseRefused } from './connection.ts';

describe('what a refused flat says', () => {
  it('blames nobody for a 403, and does not offer a retry that cannot work', () => {
    const failure = houseRefused(new HouseRefused(403));
    expect(failure.canRetry).toBe(false);
    expect(failure.message).not.toMatch(/your connection/i);
    expect(failure.title.toLowerCase()).toContain('cannot open');
  });

  it('calls a full building full, and says to come back', () => {
    const failure = houseRefused(new HouseRefused(503));
    expect(failure.title.toLowerCase()).toContain('full');
    expect(failure.canRetry).toBe(true);
  });

  it('tells a rate-limited network to wait, rather than that it is broken', () => {
    const failure = houseRefused(new HouseRefused(429));
    expect(failure.message).not.toMatch(/your connection/i);
    expect(failure.canRetry).toBe(true);
  });

  it('falls back to the connection message only when it really is unknown', () => {
    const failure = houseRefused(new HouseRefused(0));
    expect(failure.message).toMatch(/connection/i);
    expect(failure.canRetry).toBe(true);
  });

  it('says something useful even when the error is not ours', () => {
    const failure = houseRefused(new Error('boom'));
    expect(failure.title.length).toBeGreaterThan(0);
    expect(failure.message.length).toBeGreaterThan(0);
  });
});
