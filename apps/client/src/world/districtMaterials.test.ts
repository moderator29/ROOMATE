import { describe, expect, it } from 'vitest';
import { batchOf, geometryForBatch } from './districtMaterials.ts';

describe('the shapes a district is made of', () => {
  it('chamfers everything with a body and leaves the road flat', () => {
    expect(batchOf('base')).toBe('chunk');
    expect(batchOf('bench')).toBe('chunk');
    expect(batchOf('roof')).toBe('roof');
    /* A carriageway, a kerb and a painted line are flat in life, and each
       is its own surface with its own maps. */
    expect(batchOf('road')).toBe('asphalt');
    expect(batchOf('pavement')).toBe('paving');
    expect(batchOf('marking')).toBe('paint');
  });

  it('keeps the chamfered box inside the unit it replaces', () => {
    const chunk = geometryForBatch('chunk');
    const position = chunk.getAttribute('position');
    for (let i = 0; i < position.count; i += 1) {
      expect(Math.abs(position.getX(i))).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(Math.abs(position.getY(i))).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(Math.abs(position.getZ(i))).toBeLessThanOrEqual(0.5 + 1e-6);
    }
    /* Six flats, twelve chamfers and eight corners: 44 triangles. */
    expect((chunk.getIndex()?.count ?? 0) / 3).toBe(44);
  });

  it('gives every shape the texture coordinates the grain needs', () => {
    /*
     * Without these the shared detail map sampled one texel, so every
     * chamfered part in the district — facades, benches, awnings, signs —
     * came out a flat colour while the road, a plain box, was grained.
     */
    for (const batch of ['box', 'chunk', 'roof', 'blob'] as const) {
      const geometry = geometryForBatch(batch);
      const uv = geometry.getAttribute('uv');
      expect(uv, `${batch} has no uv`).toBeDefined();
      expect(uv.count).toBe(geometry.getAttribute('position').count);
      /* Three's own sphere mapping runs a little past the seam on the
         blob, which a repeating map does not mind; our two shapes are
         projected by hand and stay inside the tile. */
      if (batch === 'blob') continue;
      for (let i = 0; i < uv.count; i += 1) {
        expect(uv.getX(i)).toBeGreaterThanOrEqual(-1e-6);
        expect(uv.getX(i)).toBeLessThanOrEqual(1 + 1e-6);
        expect(uv.getY(i)).toBeGreaterThanOrEqual(-1e-6);
        expect(uv.getY(i)).toBeLessThanOrEqual(1 + 1e-6);
      }
    }
  });

  it('winds every face outwards, so nothing is inside out', () => {
    for (const batch of ['chunk', 'roof'] as const) {
      const geometry = geometryForBatch(batch);
      const position = geometry.getAttribute('position');
      const index = geometry.getIndex();
      if (index === null) throw new Error('no index');
      for (let tri = 0; tri < index.count; tri += 3) {
        const a = index.getX(tri);
        const b = index.getX(tri + 1);
        const c = index.getX(tri + 2);
        const ax = position.getX(a);
        const ay = position.getY(a);
        const az = position.getZ(a);
        const ux = position.getX(b) - ax;
        const uy = position.getY(b) - ay;
        const uz = position.getZ(b) - az;
        const vx = position.getX(c) - ax;
        const vy = position.getY(c) - ay;
        const vz = position.getZ(c) - az;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const mx = (ax + position.getX(b) + position.getX(c)) / 3;
        const my = (ay + position.getY(b) + position.getY(c)) / 3;
        const mz = (az + position.getZ(b) + position.getZ(c)) / 3;
        /* The roof's underside points down at the building, which is the
           one face whose outside is not away from the centre. */
        if (batch === 'roof' && my < -0.49) continue;
        expect(nx * mx + ny * my + nz * mz).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
