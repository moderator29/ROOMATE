import { describe, expect, it } from 'vitest';
import { asphaltPixels, normalPixels, pavingPixels } from './roadTextures.ts';

const mean = (data: Uint8Array, channel: number): number => {
  let sum = 0;
  for (let i = channel; i < data.length; i += 4) sum += data[i] ?? 0;
  return sum / (data.length / 4);
};

describe('generated road textures', () => {
  it('makes asphalt dark, as real asphalt is, but never black', () => {
    const px = asphaltPixels(64);
    const luma = mean(px.albedo, 0);
    expect(luma).toBeGreaterThan(40);
    expect(luma).toBeLessThan(110);
  });

  it('is the same on every run', () => {
    expect(asphaltPixels(32).albedo).toEqual(asphaltPixels(32).albedo);
  });

  it('cuts joints into the paving darker than the slabs', () => {
    const px = pavingPixels(128);
    const corner = px.albedo[0] ?? 0;
    const middle = px.albedo[(16 * 128 + 16) * 4] ?? 0;
    expect(corner).toBeLessThan(middle);
  });

  it('makes a flat height into a straight-up normal', () => {
    const n = normalPixels(new Float32Array(16), 4, 1);
    expect(n[2]).toBe(255);
    expect(Math.abs((n[0] ?? 0) - 128)).toBeLessThanOrEqual(1);
  });
});
