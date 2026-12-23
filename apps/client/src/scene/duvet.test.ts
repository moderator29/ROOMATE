import { describe, expect, it } from 'vitest';
import { REST } from '@roomate/content';
import {
  clipLine,
  drapeHeights,
  drapeMesh,
  joinReads,
  layFold,
  squashAt,
  startDrape,
  startFold,
} from './duvet.ts';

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
    const z = points[p + 2] ?? 0;
    if (z > grid.zFoot || z < grid.zTop) continue;
    /* Every corner of the cell the point is in, so the whole quad is over it. */
    const i0 = Math.floor((x + grid.half) / dx);
    const r0 = Math.floor((grid.zFoot - z) / dz);
    /* The shape of him the cloth keeps: all of him under the edge, less below it. */
    const share = Math.min(squashAt(grid, REST.cover, r0), squashAt(grid, REST.cover, r0 + 1));
    const y = ((points[p + 1] ?? 0) - grid.mattressY) * share;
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
  it('lies over the shape of him it keeps, paws included', () => {
    const { under, worst } = heightAt(body());
    expect(under).toBe(0);
    expect(worst).toBeGreaterThan(0);
  });

  it('keeps a paw under that rose on a later read', () => {
    const grid = startDrape(joinReads([body(), body(0.05)]), HEIGHT, REST.cover);
    const h = drapeHeights(grid, REST.cover);
    const paw = Math.round((grid.zFoot + 0.5) / ((grid.zFoot - grid.zTop) / (grid.nz - 1)));
    const kept = (0.39 - grid.mattressY) * squashAt(grid, REST.cover, paw);
    expect(Math.max(...h)).toBeGreaterThan(kept);
  });

  it('comes down to a thin rim at the sides and the foot, not at the chest', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover);
    const h = drapeHeights(grid, REST.cover);
    const { nx, nz } = grid;
    /* Low, but never under the made bed it lies on. */
    const rim = (value: number | undefined): void => {
      expect(value ?? 0).toBeGreaterThan(0);
      expect(value ?? 0).toBeLessThan(REST.cover.thick);
    };
    for (let r = 0; r < nz; r++) {
      rim(h[r * nx]);
      rim(h[r * nx + nx - 1]);
    }
    for (let i = 0; i < nx; i++) rim(h[i]);
    expect(h[(nz - 1) * nx + Math.floor(nx / 2)]).toBeGreaterThan(0.05);
  });

  it('drapes over the humps of him, never higher than he is, and lies flat beside him', () => {
    /* Two humps, a hip and a chest, with a low hollow at his waist between them. */
    const out: number[] = [];
    for (let z = 0; z >= -HEIGHT; z -= 0.02) {
      for (let x = -0.15; x <= 0.15; x += 0.02) {
        const hump = Math.max(
          Math.exp(-(((z + 0.25) / 0.06) ** 2)),
          Math.exp(-(((z + 0.55) / 0.06) ** 2)),
        );
        out.push(x, 0.02 + 0.2 * hump * (1 - (x / 0.15) ** 2), z);
      }
    }
    const grid = startDrape(Float32Array.from(out), HEIGHT, REST.cover);
    const h = drapeHeights(grid, REST.cover);
    const dz = (grid.zFoot - grid.zTop) / (grid.nz - 1);
    const mid = Math.floor(grid.nx / 2);
    const at = (z: number): number => h[Math.round((grid.zFoot - z) / dz) * grid.nx + mid] ?? 0;
    /* He is 0.22 high at his humps: nothing of the cloth stands over that and its own clearance. */
    expect(Math.max(...h)).toBeLessThanOrEqual(0.2 + REST.cover.clearance + 1e-6);
    /* Along his line it rises and falls without a cliff: eight centimetres a cell at most. */
    for (let z = -0.1; z > -0.5; z -= dz) {
      expect(Math.abs(at(z) - at(z - dz))).toBeLessThan(0.08);
    }
    /* It follows him: up over each hump and down between them, not one board from end to end. */
    expect(at(-0.25)).toBeGreaterThan(REST.cover.thick * 1.5);
    expect(at(-0.25) - at(-0.4)).toBeGreaterThan(0.02);
    expect(at(-0.55) - at(-0.4)).toBeGreaterThan(0.02);
    /* And beside him it lies on the mattress: no tent side from him to the bed's edge. */
    const dx = (grid.half * 2) / (grid.nx - 1);
    const beside = Math.round((0.3 + grid.half) / dx);
    for (let z = -0.1; z > -0.5; z -= dz) {
      const r = Math.round((grid.zFoot - z) / dz);
      expect(h[r * grid.nx + beside] ?? 0).toBeLessThanOrEqual(REST.cover.thick + 0.01);
    }
  });

  it('stays on the bed, inside its edges', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover, { mattressY: 0, across: 0.5 });
    expect(grid.half).toBeLessThan(0.25);
    const mesh = drapeMesh(grid, REST.cover);
    expect(Math.min(...mesh.positions.filter((_, i) => i % 3 === 1))).toBeGreaterThan(-0.05);
  });

  it('clears all of him where he stops being drawn, and keeps less of him below', () => {
    const points = body();
    const grid = startDrape(points, HEIGHT, REST.cover);
    const h = drapeHeights(grid, REST.cover);
    const cut = clipLine(grid, REST.cover);
    expect(cut).toBeGreaterThan(grid.zTop);
    const dz = (grid.zFoot - grid.zTop) / (grid.nz - 1);
    const row = Math.floor((grid.zFoot - cut) / dz);
    expect(squashAt(grid, REST.cover, row)).toBe(1);
    expect(squashAt(grid, REST.cover, 0)).toBeCloseTo(REST.cover.squash);
    /* Every point of him across the cut is under the cloth at full height. */
    const dx = (grid.half * 2) / (grid.nx - 1);
    for (let p = 0; p < points.length; p += 3) {
      const z = points[p + 2] ?? 0;
      if (Math.abs(z - cut) > dz) continue;
      const i = Math.round(((points[p] ?? 0) + grid.half) / dx);
      const r = Math.round((grid.zFoot - z) / dz);
      expect(h[r * grid.nx + i] ?? 0).toBeGreaterThan((points[p + 1] ?? 0) - grid.mattressY);
    }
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

  it('folds what is turned back onto the rest, and nothing once it is up', () => {
    const grid = startDrape(body(), HEIGHT, REST.cover);
    const mesh = drapeMesh(grid, REST.cover);
    const strip = startFold(grid);
    /* Up at his chest nothing is turned back: no fold. */
    expect(layFold(strip, mesh, grid, REST.cover, grid.nz, 0)).toBe(false);
    /* Turned back to his knees: a doubled layer on the cover, footwards of the edge. */
    const edge = Math.round(grid.nz * 0.4);
    expect(layFold(strip, mesh, grid, REST.cover, edge, 0.6)).toBe(true);
    const cols = grid.nx + 2;
    const dz = (grid.zFoot - grid.zTop) / (grid.nz - 1);
    const edgeZ = -((edge - 1) * dz);
    const mid = Math.floor(strip.cols / 2);
    const pile = REST.cover.thick * REST.cover.turned.layers;
    /* Past the rounded turn at the edge (the first rows), and short of the lip at the far end. */
    for (let s = 3; s < strip.rows - 1; s++) {
      const v = (s * strip.cols + mid) * 3;
      const z = strip.positions[v + 2] ?? 0;
      const wander = REST.cover.turned.creaseM * 2;
      expect(z).toBeGreaterThanOrEqual(edgeZ - wander - 1e-6);
      expect(z).toBeLessThanOrEqual(edgeZ + REST.cover.turned.depthM + wander + 1e-6);
      /* On top of the cover under it, by no more than the doubled cloth. */
      const row = Math.min(grid.nz, Math.max(1, Math.round(edge - (z - edgeZ) / dz)));
      const under = mesh.positions[(row * cols + mid) * 3 + 1] ?? 0;
      const over = (strip.positions[v + 1] ?? 0) - under;
      /* Fullest near the turn, thinning to the far end, never down to nothing. */
      expect(over).toBeGreaterThan(pile * 0.4);
      expect(over).toBeLessThan(pile + 0.02);
    }
  });
});
