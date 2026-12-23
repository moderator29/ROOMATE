import { BoxGeometry, type BufferGeometry, Matrix4, PlaneGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import type { Piece, PieceShape } from './heroPieces.ts';
import type { LevelTile } from '../../render/levelTiles.ts';
import { snowCap } from './snowCap.ts';
import { heroSurfaces, surfaceOf } from './heroSurfaces.ts';

const shapeOf = (shape: PieceShape): BufferGeometry =>
  shape === 'plane' ? new PlaneGeometry(1, 1) : new BoxGeometry(1, 1, 1);
const piece = (shape: PieceShape, material: string, x: number): Piece => ({
  shape,
  material,
  matrix: new Matrix4().makeTranslation(x, 0, 5),
});
const triangles = (tiles: readonly LevelTile[], level: 'near' | 'far' = 'near'): number =>
  tiles.reduce((sum, tile) => sum + (tile[level].index?.count ?? 0) / 3, 0);

describe('the hero corner by surface', () => {
  it('draws stonework of every colour as one surface, each piece in its own', () => {
    const [matte, ...others] = heroSurfaces(
      [piece('box', 'stone', 1), piece('box', 'cornice', 3), piece('box', 'plinth', 5)],
      shapeOf,
    );
    expect(others).toEqual([]);
    expect(matte?.key).toBe('matte');
    expect(triangles(matte?.tiles ?? [])).toBe(36);
    const colour = matte?.tiles[0]?.near.getAttribute('color');
    expect(colour?.count).toBe(72);
    expect(colour?.getX(0)).not.toBe(colour?.getX(24));
  });

  it('puts pieces far apart in tiles of their own', () => {
    const [snow] = heroSurfaces([piece('snow', 'snow', 1), piece('snow', 'snow', 200)], shapeOf);
    expect(snow?.tiles).toHaveLength(2);
  });

  it('keeps lit rooms from dark ones, and their pictures', () => {
    expect(surfaceOf('room:3').key).toBe('rooms:lit');
    expect(surfaceOf('room:4').key).toBe('rooms:dark');
    const [rooms] = heroSurfaces([piece('plane', 'room:1', 0)], shapeOf);
    expect(rooms?.tiles[0]?.near.getAttribute('uv')).toBeDefined();
    expect(rooms?.casts).toBe(false);
  });

  it('lays plain caps of snow a few strides off, and leaves everything else as it is', () => {
    const real = (shape: PieceShape): BufferGeometry =>
      shape === 'snow' ? snowCap() : shapeOf(shape);
    const [snow, matte] = heroSurfaces(
      [piece('snow', 'snow', 1), piece('snow', 'snow', 2), piece('box', 'stone', 1)],
      real,
    );
    expect(triangles(snow?.tiles ?? [], 'near')).toBe(88);
    expect(triangles(snow?.tiles ?? [], 'far')).toBe(24);
    expect(matte?.tiles[0]?.far).toBe(matte?.tiles[0]?.near);
  });
});
