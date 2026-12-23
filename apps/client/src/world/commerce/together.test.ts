/** Pieces gathered into one draw keep their place and their colour. */

import { describe, expect, it } from 'vitest';
import { BoxGeometry, Color, Matrix4 } from 'three';
import { painted } from './Together.tsx';
import { boxAt, mergeTinted } from './tinted.ts';

describe('a piece gathered with others', () => {
  it('stands where it stood, in its own colour', () => {
    const piece = painted(
      new BoxGeometry(1, 1, 1),
      new Matrix4().makeTranslation(3, 0, -2),
      new Color(0.2, 0.4, 0.6),
    );
    piece.computeBoundingBox();
    expect(piece.boundingBox?.min.x).toBeCloseTo(2.5);
    expect(piece.boundingBox?.max.z).toBeCloseTo(-1.5);
    const colour = piece.getAttribute('color');
    expect([colour.getX(7), colour.getY(7), colour.getZ(7)].map((c) => c.toFixed(2))).toEqual([
      '0.20',
      '0.40',
      '0.60',
    ]);
    expect(piece.index).toBeNull();
  });

  it('keeps the colours it already had, under its material', () => {
    const two = mergeTinted([
      [boxAt([1, 1, 1], [0, 0, 0]), '#ffffff'],
      [boxAt([1, 1, 1], [2, 0, 0]), '#000000'],
    ]);
    const piece = painted(two, new Matrix4(), new Color(0.5, 0.5, 0.5));
    const colour = piece.getAttribute('color');
    expect(colour.getX(0)).toBeCloseTo(0.5);
    expect(colour.getX(colour.count - 1)).toBe(0);
  });
});
