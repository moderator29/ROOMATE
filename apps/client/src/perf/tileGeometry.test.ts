import { describe, expect, it } from 'vitest';
import { BufferAttribute, BufferGeometry, PlaneGeometry } from 'three';
import { tileGeometry } from './tileGeometry.ts';

/** Two unit squares, `apart` metres from each other, as six loose corners each. */
function squares(apart: number): BufferGeometry {
  const corners = [0, apart].flatMap((x) =>
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 1],
      [1, 0],
    ].flatMap(([u = 0, v = 0]) => [x + u, 0, v]),
  );
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  const up = new Float32Array(corners.length).map((_, i) => (i % 3 === 1 ? 1 : 0));
  g.setAttribute('normal', new BufferAttribute(up, 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array((corners.length / 3) * 2), 2));
  return g;
}

describe('tileGeometry', () => {
  it('puts what is far apart in tiles of its own, each with its own small sphere', () => {
    const tiles = tileGeometry(squares(100), 60);
    expect(tiles).toHaveLength(2);
    for (const tile of tiles) expect(tile.boundingSphere?.radius).toBeLessThan(1);
  });

  it('keeps every triangle, in its own winding', () => {
    const source = new PlaneGeometry(200, 200, 10, 10).rotateX(-Math.PI / 2);
    const triangles = (source.index?.count ?? 0) / 3;
    const tiles = tileGeometry(source, 60);
    expect(tiles.reduce((sum, t) => sum + (t.index?.count ?? 0) / 3, 0)).toBe(triangles);
    for (const t of tiles) {
      const p = t.getAttribute('position');
      const at = (i: number) => [p.getX(t.index?.getX(i) ?? 0), p.getZ(t.index?.getX(i) ?? 0)];
      const [a = [], b = [], c = []] = [at(0), at(1), at(2)];
      const [ax = 0, az = 0] = a;
      const [bx = 0, bz = 0] = b;
      const [cx = 0, cz = 0] = c;
      /* Facing up: the y of (b - a) x (c - a). */
      expect((bz - az) * (cx - ax) - (bx - ax) * (cz - az)).toBeGreaterThan(0);
    }
  });

  it('folds repeated corners into one and keeps corners that differ', () => {
    const [tile] = tileGeometry(squares(0.5), 60);
    expect(tile?.getAttribute('position').count).toBe(8);
    expect(tile?.index?.count).toBe(12);
  });

  it('packs normals without turning them, and leaves out a UV that says nothing', () => {
    const [tile] = tileGeometry(squares(0.5), 60);
    const normal = tile?.getAttribute('normal');
    expect(normal?.array).toBeInstanceOf(Int8Array);
    expect([normal?.getX(0), normal?.getY(0), normal?.getZ(0)]).toEqual([0, 1, 0]);
    expect(tile?.getAttribute('uv')).toBeUndefined();
  });

  it('leaves a small part whole, still welded and packed', () => {
    const tiles = tileGeometry(squares(100), 60, 100);
    expect(tiles).toHaveLength(1);
    expect(tiles[0]?.getAttribute('position').count).toBe(8);
  });
});
