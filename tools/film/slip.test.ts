import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { builds, readSlip, slipOf, writeSlip } from './slip.ts';

describe('the slip beside a take', () => {
  it('comes back as it was written, and is missing where there is none', () => {
    const dir = mkdtempSync(join(tmpdir(), 'roomate-slip-'));
    try {
      const slip = slipOf('map-ride', 'abc', 'def');
      writeSlip(join(dir, 'map-ride.mp4'), slip);
      expect(readSlip(join(dir, 'map-ride.mp4'))).toEqual(slip);
      expect(readSlip(join(dir, 'taken.mp4'))).toBeNull();
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
  it('names each build once, with the shots it drew', () => {
    const old = '1'.repeat(40);
    const now = '2'.repeat(40);
    expect(
      builds([slipOf('a', old, ''), null, slipOf('b', now, ''), slipOf('a', old, '')]),
    ).toEqual(['111111111: a', '222222222: b']);
  });
});
