/**
 * Every kind the furniture catalogue maps to a model has that model on disk.
 *
 * A missing file is not a quiet fallback: the loader throws and the whole
 * room goes black. So a catalogue entry may only name an asset whose intake
 * passed and whose files were written to the served gallery.
 */

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FURNITURE_ASSETS, furnitureModelUrl } from '@roomate/content';

const publicDir = fileURLToPath(new URL('../../../public', import.meta.url));

describe('furniture catalogue', () => {
  it('maps at least the living-room pieces', () => {
    expect(FURNITURE_ASSETS.length).toBeGreaterThan(5);
  });

  it.each(FURNITURE_ASSETS)('%s is on disk', (asset) => {
    expect(existsSync(`${publicDir}${furnitureModelUrl(asset)}`)).toBe(true);
  });
});
