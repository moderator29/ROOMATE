import { describe, expect, it } from 'vitest';
import { SURFACE_DETAIL } from '@roomate/content';
import { detailShaderPatch, surfaceDetailMap } from './detailMap.ts';

const texture = surfaceDetailMap();
/* `Texture.image` is `unknown` on the base class; a `DataTexture`'s is
   always this, which is why the map can be checked without a GPU. */
const pixels = (texture as { readonly image: { readonly data: Uint8Array } }).image.data;
const size = SURFACE_DETAIL.size;

const at = (x: number, y: number): number => pixels[(y * size + x) * 4] ?? 0;

describe('the shared surface detail map', () => {
  it('is the same grain on every device', () => {
    /* Generated from a hash, never from `Math.random`: a second call is
       the same texture object, and a regenerated one would be identical. */
    expect(surfaceDetailMap()).toBe(texture);
    expect(pixels).toHaveLength(size * size * 4);
  });

  it('only ever darkens, and only by the strength it is allowed', () => {
    const floor = Math.round((1 - SURFACE_DETAIL.strength) * 255) - 1;
    let darkest = 255;
    let lightest = 0;
    let total = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const value = pixels[i] ?? 0;
      darkest = Math.min(darkest, value);
      lightest = Math.max(lightest, value);
      total += value;
    }
    expect(darkest).toBeGreaterThanOrEqual(floor);
    expect(lightest).toBeLessThanOrEqual(255);
    /* The palette the founder approved stays the palette: on average the
       grain moves a colour by a few percent, not by a tint. */
    expect(total / (pixels.length / 4) / 255).toBeGreaterThan(1 - SURFACE_DETAIL.strength);
  });

  it('tiles without a seam', () => {
    /* The lattice wraps, so the last column is the step before the first
       rather than a jump: a facade repeats without a line down it. */
    for (let y = 0; y < size; y += 37) {
      expect(Math.abs(at(size - 1, y) - at(0, y))).toBeLessThan(12);
      expect(Math.abs(at(y, size - 1) - at(y, 0))).toBeLessThan(12);
    }
  });

  it('scales the grain by the part it is on, not by its UVs', () => {
    const shader = { vertexShader: 'void main() {\n#include <uv_vertex>\n}' };
    detailShaderPatch(shader);
    expect(shader.vertexShader).toContain('instanceMatrix');
    expect(shader.vertexShader).toContain('vMapUv *=');
  });
});
