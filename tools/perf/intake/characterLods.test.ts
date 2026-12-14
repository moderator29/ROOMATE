import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARACTER_LOD_BANDS, lodLevelFor } from '../../../packages/content/src/perf/lodBands.ts';
import { characterModels } from './character-lods.ts';

describe('character far levels', () => {
  it('exist for every character model, so no raccoon loads a file that is not there', () => {
    const missing = characterModels().flatMap((model) => {
      const at = model.lastIndexOf('/');
      const stem = model.slice(at + 1).replace(/\.glb$/, '');
      return [1, 2]
        .map((level) => `${model.slice(0, at)}/lod/${stem}.lod${level}.glb`)
        .filter((file) => !existsSync(file));
    });
    expect(missing, 'run pnpm asset:character-lods').toEqual([]);
  });
});

describe('choosing a level by distance', () => {
  const bands = CHARACTER_LOD_BANDS.mid;

  it('keeps full detail near and drops a level at each band', () => {
    expect(lodLevelFor(5, 0, bands)).toBe(0);
    expect(lodLevelFor(bands.lod1M + bands.hysteresisM + 0.1, 0, bands)).toBe(1);
    expect(lodLevelFor(bands.lod2M + bands.hysteresisM + 0.1, 1, bands)).toBe(2);
  });

  it('does not flick between two levels on a boundary', () => {
    expect(lodLevelFor(bands.lod1M, 0, bands)).toBe(0);
    expect(lodLevelFor(bands.lod1M, 1, bands)).toBe(1);
    expect(lodLevelFor(bands.lod2M, 2, bands)).toBe(2);
    expect(lodLevelFor(bands.lod2M, 1, bands)).toBe(1);
  });
});
