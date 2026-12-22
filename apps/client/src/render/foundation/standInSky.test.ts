import { describe, expect, it } from 'vitest';
import { HDRI_BANDS } from '@roomate/content';
import { paintBands } from './standInSky.ts';

describe('the stand-in sky', () => {
  it('is the real one in three bands, straight up first', () => {
    const data = paintBands('vignaioli-night');
    const at = (row: number): number => data[row * 256 * 4] ?? -1;
    const bands = HDRI_BANDS['vignaioli-night'];
    expect(data.length).toBe(256 * 128 * 4);
    expect(at(0)).toBeCloseTo(bands.top[0]);
    expect(at(64)).toBeCloseTo(bands.horizon[0]);
    expect(at(127)).toBeCloseTo(bands.bottom[0]);
  });
});
