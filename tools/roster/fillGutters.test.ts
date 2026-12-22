import { describe, expect, it } from 'vitest';
import { Document } from '@gltf-transform/core';
import { coveredPixels, fillGutters } from './fillGutters.ts';

const PX = 16;

/** One patch, the left half of the texture. */
function leftHalf(): Document {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const uv = doc
    .createAccessor()
    .setType('VEC2')
    .setArray(new Float32Array([0, 0, 0.5, 0, 0.5, 1, 0, 1]))
    .setBuffer(buffer);
  const indices = doc
    .createAccessor()
    .setType('SCALAR')
    .setArray(new Uint16Array([0, 1, 2, 0, 2, 3]))
    .setBuffer(buffer);
  doc
    .createMesh()
    .addPrimitive(doc.createPrimitive().setAttribute('TEXCOORD_0', uv).setIndices(indices));
  return doc;
}

describe('fillGutters', () => {
  const covered = coveredPixels(leftHalf(), PX, PX);

  it('knows a patch from the gap beside it by the triangles, not by the colour', () => {
    expect(covered.reduce((sum, on) => sum + on, 0)).toBe((PX * PX) / 2);
    expect(covered[0]).toBe(1);
    expect(covered[PX - 1]).toBe(0);
  });

  it('gives the gap the colour of the patch, and leaves a black shoe black', () => {
    const rgb = new Uint8Array(PX * PX * 3);
    /* Orange above, black below: both are the patch. The gap is black all the way. */
    for (let y = 0; y < PX / 2; y += 1)
      for (let x = 0; x < PX / 2; x += 1) rgb.set([240, 140, 20], (y * PX + x) * 3);
    const out = fillGutters(rgb, covered, PX, PX);
    const at = (x: number, y: number): number[] => [
      ...out.subarray((y * PX + x) * 3).subarray(0, 3),
    ];
    expect(at(PX - 1, 2)).toEqual([240, 140, 20]);
    expect(at(3, PX - 4)).toEqual([0, 0, 0]);
    expect(at(PX - 1, PX - 3)).toEqual([0, 0, 0]);
  });

  it('gives the same picture every time and does not touch what it was handed', () => {
    const rgb = Uint8Array.from({ length: PX * PX * 3 }, (_, i) => (i * 37) % 251);
    const before = Uint8Array.from(rgb);
    const once = fillGutters(rgb, covered, PX, PX);
    expect(fillGutters(rgb, covered, PX, PX)).toEqual(once);
    expect(rgb).toEqual(before);
  });
});
