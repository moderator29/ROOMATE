import { describe, expect, it } from 'vitest';
import { trafficHeadPieces, walkHeadPieces } from './signalHead.ts';

const triangles = (pieces: ReturnType<typeof trafficHeadPieces>, level: 'geometry' | 'plain') =>
  pieces.reduce((sum, piece) => {
    const g = piece[level];
    return sum + (g.index?.count ?? g.getAttribute('position').count) / 3;
  }, 0);

describe('a signal head down the street', () => {
  it('keeps its outline for a quarter of the triangles', () => {
    for (const pieces of [trafficHeadPieces(), walkHeadPieces()]) {
      expect(triangles(pieces, 'plain')).toBeLessThan(triangles(pieces, 'geometry') / 4 + 24);
      for (const { geometry, plain } of pieces) {
        geometry.computeBoundingBox();
        plain.computeBoundingBox();
        const [a, b] = [geometry.boundingBox, plain.boundingBox];
        if (a === null || b === null) throw new Error('no shape');
        expect(a.min.distanceTo(b.min)).toBeLessThan(0.03);
        expect(a.max.distanceTo(b.max)).toBeLessThan(0.03);
      }
    }
  });
});
