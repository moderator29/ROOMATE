/** Two rooms share a doorway: what lines it must never be drawn twice in one place. */

import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { LOFT_3B, wallFaces } from '@roomate/content';
import { faceParts, heightsOf } from './roomParts.ts';

const { shell } = LOFT_3B;
if (shell === undefined) throw new Error('the loft has lost its shell');

describe('a doorway between two rooms', () => {
  it('is lined from each side as far as the middle of the wall and no further', () => {
    const wall = LOFT_3B.walls.find((w) => w.id === 'loft-living-kitchen');
    if (wall === undefined) throw new Error('no wall between the living room and the kitchen');
    const line = wall.from[0];
    const faces = wallFaces(LOFT_3B).filter(
      (f) => f.wall.id.startsWith(`${wall.id}+`) || f.wall.id.startsWith(`${wall.id}-`),
    );
    expect(faces.length).toBeGreaterThanOrEqual(2);
    for (const face of faces) {
      const bare = { ...face, wall: { ...face.wall, openings: [] } };
      const own = faceParts(face, LOFT_3B.objects, heightsOf(shell));
      expect(own.length).toBeGreaterThan(faceParts(bare, LOFT_3B.objects, heightsOf(shell)).length);
      const jambs = own.slice(-3);
      for (const { part, matrix } of jambs) {
        if (part.shape.form !== 'box') throw new Error('a lining is a board');
        const half = part.shape.size[2] / 2;
        for (const s of [-1, 1]) {
          const at = new Vector3(part.at[0], part.at[1], part.at[2] + s * half).applyMatrix4(
            matrix,
          );
          expect((at.x - line) * face.side).toBeGreaterThan(-1e-6);
        }
      }
    }
  });
});
