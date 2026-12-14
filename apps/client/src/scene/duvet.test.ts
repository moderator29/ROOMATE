import { describe, expect, it } from 'vitest';
import { REST } from '@roomate/content';
import { drapeHeights, drapeMesh, joinReads, startDrape } from './duvet.ts';

const HEIGHT = 1;

/** A lying body: a soft hump from feet to head, with two paws up on his chest. */
function body(pawLift = 0): Float32Array {
  const out: number[] = [];
  for (let z = 0; z >= -HEIGHT; z -= 0.02) {
    for (let x = -0.2; x <= 0.2; x += 0.02) {
      const across = 1 - (x / 0.2) ** 2;
      const along = Math.sin((-z / HEIGHT) * Math.PI) * 0.6 + 0.4;
      out.push(x, 0.02 + 0.22 * Math.sqrt(Math.max(0, across)) * along, z);
    }
  }
  for (const x of [-0.09, 0.09]) out.push(x, 0.34 + pawLift, -0.5);
  return Float32Array.from(out);
}

function heightAt(points: Float32Array): { under: number; worst: number } {
  const grid = startDrape(points, HEIGHT, REST.cover);
  const h = drapeHeights(grid, REST.cover);
  const dx = (grid.half * 2) / (grid.nx - 1);
  const dz = (grid.zFoot - grid.zTop) / (grid.nz - 1);
  let under = 0;
  let worst = Infinity;
  for (let p = 0; p < points.length; p += 3) {
    const x = points[p] ?? 0;
    const y = (points[p + 1] ?? 0) - grid.mattressY;
    const z = points[p + 2] ?? 0;
    if (z > grid.zFoot || z < grid.zTop) continue;
    /* Every corner of the cell the point is in, so the whole quad is over it. */
    const i0 = Math.floor((x + grid.half) / dx);
    const r0 = Math.floor((grid.zFoot - z) / dz);
    for (const [r, i] of [
      [r0, i0],
      [r0 + 1, i0],
      [r0, i0 + 1],
      [r0 + 1, i0 + 1],
    ] as const) {
      const top = h[r * grid.nx + i] ?? 0;
      worst = Math.min(worst, top - y);
      if (top < y) under++;
    }
  }
  return { under, worst };
}

describe('the draped duvet', () => {
  it('lies over every part of him it covers, paws included', () => {
    const { under, worst } = heightAt(body());
    expect(under).toBe(0);
    expect(worst).toBeGreaterThan(0);
  });

  it('keeps a paw under that rose on a later read', () => {
    const grid = startDrape(joinReads([body(), body(0.05)]), HEIGHT, REST.cover);
    const h = drapeHeights(grid, REST.cover);
    expect(Math.max(...h) + grid.mattressY).toBeGreaterThan(0.39);
  });

  it('tucks into the mattress at the sides and the foot, not at the chest', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover);
    const h = drapeHeights(grid, REST.cover);
    const { nx, nz } = grid;
    for (let r = 0; r < nz; r++) {
      expect(h[r * nx]).toBeLessThan(0);
      expect(h[r * nx + nx - 1]).toBeLessThan(0);
    }
    for (let i = 0; i < nx; i++) expect(h[i]).toBeLessThan(0);
    expect(h[(nz - 1) * nx + Math.floor(nx / 2)]).toBeGreaterThan(0.05);
  });

  it('stays on the bed, and hangs over its edges', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover, { mattressY: 0, across: 0.5 });
    expect(grid.half).toBeLessThanOrEqual(0.25 + 0.03 + 1e-6);
    const mesh = drapeMesh(grid, REST.cover);
    expect(Math.min(...mesh.positions.filter((_, i) => i % 3 === 1))).toBeLessThan(-0.1);
  });

  it('stops below his chin, past his toes', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover);
    expect(grid.zTop).toBeCloseTo(-HEIGHT * REST.cover.reachShare);
    expect(grid.zFoot).toBeGreaterThan(0);
  });

  it('turns the sheet back over the top edge', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover);
    const mesh = drapeMesh(grid, REST.cover);
    const cols = grid.nx + 2;
    const rows = mesh.positions.length / 3 / cols;
    expect(rows).toBe(grid.nz + 2);
    const first = 0;
    const last = (rows - 1) * cols * 3;
    expect(mesh.colours[first]).not.toBeCloseTo(mesh.colours[last] ?? 0, 3);
    expect(mesh.index.length).toBe((rows - 1) * (cols - 1) * 6);
  });
});
