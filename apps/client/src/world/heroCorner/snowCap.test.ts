import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { snowCap } from './snowCap.ts';

describe('a lump of lying snow', () => {
  const cap = snowCap();
  const position = cap.getAttribute('position');
  const index = [...(cap.getIndex()?.array ?? [])];
  const point = (i: number): Vector3 => new Vector3().fromBufferAttribute(position, i);

  it('fills the unit box it stands in for', () => {
    cap.computeBoundingBox();
    expect(cap.boundingBox?.min.toArray()).toEqual([-0.5, -0.5, -0.5]);
    expect(cap.boundingBox?.max.toArray()).toEqual([0.5, 0.5, 0.5]);
  });

  it('costs 44 triangles, not 300', () => {
    expect(index.length / 3).toBe(44);
  });

  it('is closed: every edge is shared by two triangles, run in opposite ways', () => {
    const edges = new Set<string>();
    for (let i = 0; i < index.length; i += 3)
      for (let k = 0; k < 3; k += 1) {
        const edge = `${index[i + k]}>${index[i + ((k + 1) % 3)]}`;
        expect(edges.has(edge)).toBe(false);
        edges.add(edge);
      }
    for (const edge of edges) expect(edges.has(edge.split('>').reverse().join('>'))).toBe(true);
  });

  it('faces outwards all the way round', () => {
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => point(index[i + k] ?? 0));
      if (a === undefined || b === undefined || c === undefined) throw new Error('no corner');
      const out = b.clone().sub(a).cross(c.clone().sub(a));
      expect(out.length()).toBeGreaterThan(0);
      expect(out.dot(a)).toBeGreaterThan(0);
    }
  });
});
